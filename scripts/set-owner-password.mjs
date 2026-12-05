#!/usr/bin/env node
/**
 * Set / reset the OWNER (admin) login.
 *
 *   npm run owner:password -- <new-password> [owner-email]
 *   npm run owner:password   (reads OWNER_PASSWORD and OWNER_EMAIL from .env.local)
 *
 * Reads MONGODB_URI from .env.local (or the environment). If an owner account
 * exists it updates its password (and email, if given); otherwise it creates one.
 */
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

function loadEnvFile(file) {
  const full = path.resolve(process.cwd(), file);
  if (!fs.existsSync(full)) return;
  for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnvFile(".env.local");
loadEnvFile(".env");

const [, , passwordArg, emailArg] = process.argv;
const password = passwordArg || process.env.OWNER_PASSWORD || "";
if (!password || password.length < 8) {
  console.error("Usage: npm run owner:password -- <new-password (8+ chars)> [owner-email] (or set OWNER_PASSWORD in .env.local)");
  process.exit(1);
}
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set (add it to .env.local).");
  process.exit(1);
}

await mongoose.connect(uri);
const users = mongoose.connection.collection("users");
const passwordHash = await bcrypt.hash(password, 10);
const email = (emailArg || process.env.OWNER_EMAIL || "").trim().toLowerCase();

const owner = await users.findOne({ role: "owner" });
if (owner) {
  const $set = { passwordHash, updatedAt: new Date() };
  if (email) $set.email = email;
  await users.updateOne({ _id: owner._id }, { $set });
  console.log(`Owner password updated for ${email || owner.email}`);
} else {
  if (!email) {
    console.error("No owner exists yet — pass the owner email as the second argument.");
    process.exit(1);
  }
  await users.insertOne({
    name: "Avtar Singh (Owner & Head Coach)",
    email,
    passwordHash,
    role: "owner",
    whatsappNumber: "919855471618",
    profileCompleted: true,
    qrToken: `PANESAR-OWNR-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  console.log(`Owner account created for ${email}`);
}
await mongoose.disconnect();
