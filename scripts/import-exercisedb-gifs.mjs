import fs from "fs";
import path from "path";
import mongoose from "mongoose";

const ENV_PATH = path.resolve(process.cwd(), ".env.local");
const SEED_PATH = path.resolve(process.cwd(), "src/data/exercises.seed.json");
const API_BASE = "https://oss.exercisedb.dev/api/v1/exercises";

function loadMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  if (fs.existsSync(ENV_PATH)) {
    const content = fs.readFileSync(ENV_PATH, "utf8");
    const m = content.match(/^MONGODB_URI=(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return "mongodb://127.0.0.1:27017/panesar_gym";
}

function normalizeExactName(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

async function fetchPage(afterCursor) {
  const url = afterCursor
    ? `${API_BASE}?limit=25&after=${encodeURIComponent(afterCursor)}`
    : `${API_BASE}?limit=25`;

  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url);
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 1200 * attempt;
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    if (!res.ok) {
      throw new Error(`ExerciseDB API HTTP ${res.status} on ${url}`);
    }
    return await res.json();
  }
  throw new Error(`Exceeded retries fetching ${url}`);
}

async function fetchAllExerciseDb() {
  const all = [];
  let cursor = null;
  let pageNum = 0;

  while (true) {
    pageNum++;
    const json = await fetchPage(cursor);
    const batch = Array.isArray(json.data) ? json.data : [];
    all.push(...batch);

    if (pageNum % 15 === 0 || !json.meta?.hasNextPage) {
      console.log(
        `Fetched page ${pageNum} — collected ${all.length}/${json.meta?.total ?? "?"}`
      );
    }

    if (!json.meta?.hasNextPage || !json.meta?.nextCursor) {
      break;
    }
    cursor = json.meta.nextCursor;
    // Gentle spacing to avoid rate limits
    await new Promise((r) => setTimeout(r, 120));
  }

  return all;
}

async function main() {
  console.log("1) Fetching ExerciseDB V1 catalogue from oss.exercisedb.dev...");
  const apiExercises = await fetchAllExerciseDb();

  const byId = new Map();
  const byExactName = new Map();

  for (const item of apiExercises) {
    if (!item?.gifUrl) continue;
    if (item.exerciseId) {
      byId.set(String(item.exerciseId).trim(), item.gifUrl);
    }
    const norm = normalizeExactName(item.name);
    if (norm && !byExactName.has(norm)) {
      byExactName.set(norm, item.gifUrl);
    }
  }

  console.log(
    `Indexed ${apiExercises.length} ExerciseDB records (${byId.size} IDs, ${byExactName.size} unique exact names).`
  );

  // 2) Connect to MongoDB Exercises collection
  const uri = loadMongoUri();
  await mongoose.connect(uri);
  const col = mongoose.connection.collection("exercises");

  const mongoExercises = await col
    .find({}, { projection: { _id: 1, code: 1, name: 1, bodyPart: 1, equipment: 1 } })
    .sort({ code: 1 })
    .toArray();

  let matchedById = 0;
  let matchedByName = 0;
  const unmatched = [];
  const codeToGif = new Map();
  const bulkOps = [];

  for (const doc of mongoExercises) {
    const code = String(doc.code || "").trim();
    const norm = normalizeExactName(doc.name);
    let gifUrl = "";

    if (code && byId.has(code)) {
      gifUrl = byId.get(code);
      matchedById++;
    } else if (norm && byExactName.has(norm)) {
      gifUrl = byExactName.get(norm);
      matchedByName++;
    } else {
      unmatched.push({ code, name: doc.name, bodyPart: doc.bodyPart, equipment: doc.equipment });
    }

    codeToGif.set(code, gifUrl);
    bulkOps.push({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: { mediaUrl: gifUrl } },
      },
    });
  }

  if (bulkOps.length > 0) {
    await col.bulkWrite(bulkOps, { ordered: false });
  }

  // 3) Sync exercises.seed.json mediaUrl fields so fresh seeds include real GIF URLs cleanly
  if (fs.existsSync(SEED_PATH)) {
    const seedArr = JSON.parse(fs.readFileSync(SEED_PATH, "utf8"));
    const updatedSeed = seedArr.map((item) => ({
      ...item,
      mediaUrl: codeToGif.get(String(item.code || "").trim()) || "",
    }));
    fs.writeFileSync(SEED_PATH, JSON.stringify(updatedSeed, null, 2));
  }

  // Write unmatched list to scratch file for complete audit trail
  const reportDir = path.resolve(
    "/Users/chandankushwaha/.gemini/antigravity/brain/ddee84c2-c1d6-4adb-8e6d-d5cc5b403594/scratch"
  );
  if (fs.existsSync(reportDir)) {
    fs.writeFileSync(
      path.join(reportDir, "unmatched_exercises.json"),
      JSON.stringify(unmatched, null, 2)
    );
  }

  const samples = await col
    .find({ mediaUrl: { $regex: "^https://" } }, { projection: { _id: 0, code: 1, name: 1, bodyPart: 1, target: 1, mediaUrl: 1 } })
    .limit(5)
    .toArray();

  console.log("=== IMPORT SUMMARY ===");
  console.log("Total exercises in MongoDB:", mongoExercises.length);
  console.log("Matched by ID:", matchedById);
  console.log("Matched by exact name:", matchedByName);
  console.log("Total with GIF:", matchedById + matchedByName);
  console.log("Unmatched (fallback card):", unmatched.length);
  console.log("Sample unmatched (first 15):", unmatched.slice(0, 15).map((u) => `${u.code}: ${u.name}`));
  console.log("Sample matched exercises:", JSON.stringify(samples.slice(0, 3), null, 2));

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
