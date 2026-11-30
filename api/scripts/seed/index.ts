import mongoose from 'mongoose';
import { hashPassword } from '../../src/modules/auth/password.service.js';
import { USERS, seedFondations } from './01-fondations.js';
import { seedEvaluations } from './02-evaluations.js';
import { reset } from './reset.js';

function env() {
  const { NODE_ENV, ALLOW_SEED, MONGODB_URI, SEED_PASSWORD } = process.env;
  if (!['development', 'test'].includes(NODE_ENV ?? '')) throw new Error('NODE_ENV doit valoir development ou test.');
  if (ALLOW_SEED !== 'true') throw new Error('Ajoutez ALLOW_SEED=true pour autoriser le script.');
  if (!MONGODB_URI) throw new Error('MONGODB_URI est absent.');
  if (!SEED_PASSWORD || SEED_PASSWORD.length < 10) throw new Error('SEED_PASSWORD : 10 caractères minimum.');
  return { uri: MONGODB_URI, password: SEED_PASSWORD };
}

async function main() {
  const { uri, password } = env();
  await mongoose.connect(uri);
  console.log(`Base : ${mongoose.connection.name}`);
  await reset();
  await seedFondations(password, hashPassword);
  await seedEvaluations();
  console.log('Données créées. Comptes (mot de passe = SEED_PASSWORD) :');
  for (const u of USERS) console.log(`  ${u.role.padEnd(11)} ${u.email}`);
}

main()
  .catch((error: unknown) => {
    console.error(`Échec : ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
