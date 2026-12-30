// Reverse the lines of a file, byte for byte.
//
// Only LF (0x0A) ends a line. Every other byte -- CR, BOM, NUL, blanks,
// combining marks, characters outside the BMP -- belongs to its line and
// is copied back exactly where it was. Working on the raw Buffer (never
// decoding to text) is what keeps those bytes intact: a TextDecoder
// would drop a leading BOM and could repair sequences, and string
// splitting would invite other characters to act as line ends.
//
// A trailing LF ends the last line; no empty line follows it. A final
// line with no LF is still a line and gains one in the answer. An empty
// file produces an empty answer file, which must still be written.

const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName = fs.readdirSync(inputDir).find((name) => name.endsWith(".in"));
const data = fs.readFileSync(path.join(inputDir, inputName));

// Record where each line starts. starts[i] is the offset of line i, and
// a line runs up to (not including) the LF that ends it, or to the end
// of the file for a final unterminated line. indexOf scans in native
// code, so even 1,000,000 lines are found quickly.
const starts = [0];
let at = data.indexOf(10);
while (at !== -1) {
  starts.push(at + 1);
  at = data.indexOf(10, at + 1);
}
// If the file ends with LF, the last recorded start is the file length:
// that is the piece after the final newline, which is not a line.
if (starts[starts.length - 1] === data.length) starts.pop();

if (data.length === 0) {
  fs.writeFileSync(path.join(outputDir, inputName.slice(0, -3) + ".out"), Buffer.alloc(0));
} else {
  // The answer is the same length as the input, plus one byte when the
  // last line had no newline of its own.
  const extra = data[data.length - 1] === 10 ? 0 : 1;
  const out = Buffer.alloc(data.length + extra);
  let pos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i];
    // The line ends just before its LF: for a line followed by another,
    // that LF sits one byte before the next start; for the last line it
    // is the file's final byte when present (extra === 0), and absent
    // when the line runs to EOF unterminated (extra === 1).
    const end = i + 1 < starts.length ? starts[i + 1] - 1 : data.length - 1 + extra;
    data.copy(out, pos, start, end);
    pos += end - start;
    out[pos++] = 10;
  }
  fs.writeFileSync(path.join(outputDir, inputName.slice(0, -3) + ".out"), out);
}
