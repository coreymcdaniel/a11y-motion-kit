import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = [
  "src/a11y-motion-kit.css",
  "src/a11y-motion-kit.js",
  "src/a11y-motion-kit.global.js",
];

for (const file of files) {
  const buf = readFileSync(join(root, file));
  const gz = gzipSync(buf);
  console.log(
    file.padEnd(32),
    String(buf.length).padStart(6) + " B",
    String(gz.length).padStart(6) + " B gzip"
  );
}
