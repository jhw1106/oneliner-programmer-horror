// One-sentence programmer-horror entry for the "One Sentence of Programmer
// Horror" bounty.
//
// This is a small Node program using only the standard library. It keeps
// the entry — a single original sentence of horror for software engineers —
// as a string constant, checks it against the sealed gate (UTF-8 text of
// 1–280 characters, not only white space, exactly one sentence, no line
// breaks), writes it to entry.txt inside the directory named by
// MAKEFUN_OUTPUT_DIR (or /output when that variable is unset), and then
// reads the file back to make sure the bytes on disk are exactly the
// sentence, nothing added and nothing lost.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const horrorLine =
  "The midnight deploy went green, the error rate fell to zero, and the dashboard stayed calm all night — because the test file guarding the payment flow has been empty since March.";

const MIN_CHARS = 1;
const MAX_CHARS = 280;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkLine(line: string): { chars: number; bytes: number } {
  if (line.trim() === "") {
    abort("the horror line is blank or only white space");
  }
  if (line.includes("\n") || line.includes("\r")) {
    abort("the entry must be a single sentence on one line");
  }
  const chars = Array.from(line).length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    abort(`the entry is ${chars} characters; the gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  const bytes = Buffer.byteLength(line, "utf8");
  // Exactly one sentence: a single terminal period, at the very end.
  const periods = (line.match(/\./g) ?? []).length;
  if (periods !== 1 || !line.endsWith(".")) {
    abort("the entry must be exactly one sentence ending in a single period");
  }
  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkLine(horrorLine);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = join(targetDir, "entry.txt");

  // Write the sentence exactly as it stands — no trailing newline, no extra
  // whitespace, so the file content is the sentence and only the sentence.
  writeFileSync(targetPath, horrorLine, { encoding: "utf8" });

  // Read the file back and compare byte for byte against the sentence. Doing
  // the comparison on raw buffers catches encoding drift that a decoded
  // string comparison would silently smooth over.
  const onDisk = readFileSync(targetPath);
  const wanted = Buffer.from(horrorLine, "utf8");
  if (onDisk.length !== wanted.length || !onDisk.equals(wanted)) {
    abort("entry.txt on disk does not match the sentence byte-for-byte");
  }
  if (onDisk.includes(0x0a) || onDisk.includes(0x0d)) {
    abort("entry.txt contains a newline byte");
  }

  // A second, decoded check: the file must read back as exactly the same
  // sentence, with the same character count the gate measured. A file that
  // only matches as bytes but decodes differently (a stray BOM, say) would
  // still fail the sealed scorer's UTF-8 read, so catch it here.
  const decoded = onDisk.toString("utf8");
  if (decoded !== horrorLine) {
    abort("entry.txt does not decode back to the sentence");
  }
  const decodedChars = Array.from(decoded).length;
  if (decodedChars !== chars) {
    abort(`entry.txt decodes to ${decodedChars} characters, not ${chars}`);
  }

  console.log(
    `entry.txt written to ${targetDir} (${chars} characters, ${bytes} bytes, verified byte-for-byte)`,
  );
}

main();
