import { Algorithm, hash, verify } from '@node-rs/argon2';

/**
 * Argon2id parameters. Defaults from @node-rs/argon2 are already the OWASP
 * recommendation (19 MiB, 2 passes, 1 thread); they are set explicitly so a
 * change in the library defaults cannot silently weaken stored hashes.
 */
const ARGON2_OPTIONS = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(storedHash: string, password: string): Promise<boolean> {
  if (!storedHash) return false;
  try {
    return await verify(storedHash, password, ARGON2_OPTIONS);
  } catch {
    // A malformed or legacy plaintext hash must behave like a wrong password,
    // never like a 500 that would reveal the storage format.
    return false;
  }
}
