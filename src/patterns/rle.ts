import type { Cell } from "../engine/engine";

const HEADER =
  /^\s*x\s*=\s*(\d+)\s*,\s*y\s*=\s*(\d+)(?:\s*,\s*rule\s*=\s*([^,\s]+))?/i;

function positiveInteger(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`RLE ${name} must be a positive safe integer.`);
  }
  return value;
}

export function parseRle(source: string) {
  const lines = source.split("\n");
  let header;
  let i = 0;
  while (!header && i < lines.length) {
    header = HEADER.exec(lines[i++]!);
  }
  if (!header) throw new Error("RLE header is missing.");

  const width = positiveInteger(Number(header[1]), "width");
  const height = positiveInteger(Number(header[2]), "height");
  const rule = header[3]?.toUpperCase();
  if (rule && rule !== "B3/S23" && rule !== "S23/B3") {
    throw new Error(`Unsupported rule "${rule}". Expected B3/S23.`);
  }

  const body = lines
    .slice(i)
    .filter((line) => !line.trimStart().startsWith("#"))
    .join("")
    .replace(/\s/g, "")
    .toLowerCase();
  const cells: Cell[] = [];
  let x = 0;
  let y = 0;

  for (const [, digits, token] of body.matchAll(/(\d*)(\D)/gy)) {
    const count = digits ? positiveInteger(Number(digits), "run length") : 1;
    if (token === "!") return { cells, width, height };
    if (token === "$") {
      y += count;
      x = 0;
    } else if (token === "o" || token === "b") {
      x += count;
    } else {
      throw new Error(`Unexpected RLE token "${token}".`);
    }

    if (x > width || y >= height) {
      throw new Error("RLE data exceeds its declared bounds.");
    }
    if (token === "o") {
      for (let col = x - count; col < x; col++) cells.push({ x: col, y });
    }
  }
  throw new Error("RLE terminator is missing.");
}
