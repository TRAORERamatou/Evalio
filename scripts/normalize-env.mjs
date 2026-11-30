#!/usr/bin/env node
/**
 * Normalise le fichier api/env (déposé par le Team Lead) en api/.env valide.
 *
 * Règles de sécurité :
 * - aucune valeur de secret n'est jamais affichée (ni dans la console, ni dans un fichier commité) ;
 * - le fichier source est laissé intact ;
 * - le résultat est écrit dans api/.env, déjà ignoré par Git.
 *
 * Usage : node scripts/normalize-env.mjs [--source api/env] [--output api/.env]
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const source = resolve(root, arg("--source", "api/env"));
const output = resolve(root, arg("--output", "api/.env"));

if (!existsSync(source)) {
  console.error(`SOURCE_INTROUVABLE: ${source}`);
  process.exit(1);
}

const raw = readFileSync(source, "utf8");
const lines = raw.split(/\r?\n/);

/** Extrait l'URI MongoDB complète, même si elle est coupée sur deux lignes.
 *  Priorité : mongodb+srv (Atlas) > mongodb (local/Docker).
 *  Les lignes de commentaire (#) sont ignorées. */
function extractMongoUri(text) {
  const meaningful = text
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith("#"))
    .join("");
  const atlas = meaningful.match(/mongodb\+srv:\/\/[^\s"'`]+/);
  if (atlas) return atlas[0].replace(/[>,;]+$/, "");
  const local = meaningful.match(/mongodb:\/\/[^\s"'`]+/);
  return local ? local[0].replace(/[>,;]+$/, "") : null;
}

/** Extrait un secret JWT d'au moins 32 caractères (le premier valide gagne). */
function extractJwtSecret(list) {
  const candidates = [];
  for (const line of list) {
    const m = line.match(/^\s*JWT_ACCESS_SECRET\s*=\s*(.+?)\s*$/);
    if (m) candidates.push(m[1].replace(/^["']|["']$/g, ""));
  }
  return candidates.find((v) => v.length >= 32) ?? null;
}

const mongoUri = extractMongoUri(raw);
const jwtSecret = extractJwtSecret(lines);

const problems = [];
if (!mongoUri) problems.push("MONGODB_URI introuvable ou incomplète");
if (!jwtSecret) problems.push("JWT_ACCESS_SECRET valide (>=32) introuvable");
if (problems.length) {
  console.error(`ECHEC_NORMALISATION: ${problems.join("; ")}`);
  process.exit(2);
}

const content = `# Généré par scripts/normalize-env.mjs — NE PAS COMMITTER
NODE_ENV=development
PORT=3000
MONGODB_URI=${mongoUri}
JWT_ACCESS_SECRET=${jwtSecret}
`;
writeFileSync(output, content, { mode: 0o600 });
console.log("OK: api/.env régénéré (valeurs masquées)");
