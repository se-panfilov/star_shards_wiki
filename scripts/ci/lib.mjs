import { appendFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readRegularFile } from './files.mjs';

export const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));

// Remove control and format characters before untrusted text reaches the log.
export const safe = (value) => String(value).replace(/[\p{Cc}\p{Cf}]/gu, (character) => (character === '\n' ? character : '?'));

export function readJson(path) {
  // One descriptor opened without following links prevents a change between the check and the read.
  const text = readRegularFile(path);
  if (text === undefined) throw new Error(`File not found: ${safe(path)}`);
  return JSON.parse(text);
}

export function summary(text) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

export async function main(action) {
  try {
    await action();
  } catch (error) {
    console.error(`::error::${safe(error.message).replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
    process.exitCode = 1;
  }
}
