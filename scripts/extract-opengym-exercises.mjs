import fs from "node:fs";
import path from "node:path";

const refDir = path.resolve(process.cwd(), "../opengym-ref/catalogue");
const exercisesDir = path.join(refDir, "exercises");
const mediaClipDir = path.join(refDir, "media", "clip");
const mediaStillDir = path.join(refDir, "media", "still");
const outPath = path.join(process.cwd(), "src", "data", "exercises.seed.json");

function titleCase(str) {
  return String(str || "")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const files = fs.readdirSync(exercisesDir).filter((f) => f.endsWith(".json")).sort();
let variantStubs = 0;
const bodyParts = new Set();
const equipments = new Set();
const extracted = [];

for (const file of files) {
  const raw = JSON.parse(fs.readFileSync(path.join(exercisesDir, file), "utf-8"));
  if (raw.variantOf && !raw.name) {
    variantStubs++;
    continue;
  }
  if (!raw.name || !raw.bodyPart) continue;

  const id = String(raw.id || path.basename(file, ".json"));
  const hasClip = fs.existsSync(path.join(mediaClipDir, `${id}.mp4`));
  const hasStill = fs.existsSync(path.join(mediaStillDir, `${id}.webp`));
  const mediaUrl = hasClip
    ? `media/clip/${id}.mp4`
    : hasStill
      ? `media/still/${id}.webp`
      : undefined;

  bodyParts.add(raw.bodyPart);
  equipments.add(raw.equipment || "body weight");

  extracted.push({
    code: id,
    name: titleCase(raw.name),
    bodyPart: String(raw.bodyPart).toLowerCase(),
    target: String(raw.target || raw.bodyPart).toLowerCase(),
    secondaryMuscles: Array.isArray(raw.secondaryMuscles)
      ? raw.secondaryMuscles.map((s) => String(s).toLowerCase())
      : [],
    equipment: String(raw.equipment || "body weight").toLowerCase(),
    category: String(raw.category || "strength").toLowerCase(),
    instructions: Array.isArray(raw.instructions) ? raw.instructions : [],
    tips: raw.description || "",
    ...(mediaUrl ? { mediaUrl } : {}),
  });
}

fs.writeFileSync(outPath, JSON.stringify(extracted, null, 2), "utf-8");

console.log(`Total JSON files scanned: ${files.length}`);
console.log(`Skipped variantOf alias stubs: ${variantStubs}`);
console.log(`Extracted full exercises: ${extracted.length}`);
console.log(`Body parts (${bodyParts.size}):`, Array.from(bodyParts).sort().join(", "));
console.log(`Equipments (${equipments.size}):`, Array.from(equipments).sort().join(", "));
console.log("Sample 3 exercises:");
console.log(JSON.stringify(extracted.slice(0, 3), null, 2));
