import { createTree, add } from "./model/pattern-tree";
import { fromHex, toHex } from "./model/toHex";
import { GuessedFile, Node, Tree, Info } from "./model/tree";

export const filetypeinfo = (
  bytes: number[] | Uint8Array | Uint8ClampedArray
): GuessedFile[] => {
  const tree: Tree = createTree();
  const found: GuessedFile[] = [];
  // Every offset is checked, and the offset-less patterns on top of them. A file
  // matching at one offset may well match at another one too - reporting only the
  // first hit would hide the remaining types from callers validating uploads.
  for (const k of Object.keys(tree.offset)) {
    const offset = fromHex(k);
    const offsetExceedsFile = offset >= bytes.length;
    if (offsetExceedsFile) {
      continue;
    }
    const node: Node = tree.offset[k];
    found.push(...walkTree(offset, bytes, node));
  }
  if (tree.noOffset !== null) {
    found.push(...walkTree(0, bytes, tree.noOffset));
  }
  if (isSvg(bytes)) {
    found.unshift({ typename: "SVG", mime: "image/svg+xml", extension: "svg" });
  }
  if (found.length === 0 && isMpegTs(bytes)) {
    found.push({ typename: "mpeg", mime: "video/mpeg", extension: "mpeg" });
  }
  return unique(found);
};

// The nodes hold the only copy of their matches, so they are cloned on the way out.
// Handing out the originals lets a caller mutating a result corrupt every later
// detection in the process.
const unique = (found: GuessedFile[]): GuessedFile[] => {
  const seen = new Set<string>();
  const result: GuessedFile[] = [];
  for (const guess of found) {
    const key = JSON.stringify([guess.typename, guess.mime, guess.extension]);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push({ ...guess });
  }
  return result;
};

type Walk = { depth: number; matches: GuessedFile[] };

// Follows both the exact-byte edge and the "?" wildcard edge, because a
// signature registered with a wildcard may share a prefix with one that has a
// concrete byte at that position. The deepest match wins, as before; matches
// of equal depth are combined.
const walkNode = (
  index: number,
  bytes: number[] | Uint8Array | Uint8ClampedArray,
  node: Node,
  depth: number
): Walk => {
  let best: Walk = { depth: -1, matches: [] };
  if (index >= bytes.length) {
    return best;
  }
  const exact = node.bytes[toHex(bytes[index])];
  const wildcard = node.bytes["?"];
  for (const next of [exact, wildcard]) {
    if (!next) {
      continue;
    }
    let result: Walk = walkNode(index + 1, bytes, next, depth + 1);
    if (result.depth === -1 && next.matches) {
      result = { depth: depth + 1, matches: next.matches.slice(0) };
    }
    if (result.depth > best.depth) {
      best = result;
    } else if (result.depth === best.depth && result.depth !== -1) {
      best = {
        depth: best.depth,
        matches: [...best.matches, ...result.matches],
      };
    }
  }
  return best;
};

const walkTree = (
  index: number,
  bytes: number[] | Uint8Array | Uint8ClampedArray,
  node: Node
): GuessedFile[] => walkNode(index, bytes, node, 0).matches;

const isSvg = (bytes: number[] | Uint8Array | Uint8ClampedArray): boolean => {
  let i = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
  const limit = Math.min(bytes.length, i + 1024);
  while (
    i < limit &&
    (bytes[i] === 0x20 ||
      bytes[i] === 0x09 ||
      bytes[i] === 0x0a ||
      bytes[i] === 0x0d)
  ) {
    i += 1;
  }
  if (i >= limit || bytes[i] !== 0x3c) {
    return false;
  }
  let head = "";
  for (let j = i; j < limit; j += 1) {
    head += String.fromCharCode(bytes[j]);
  }
  let pos = 0;
  while (pos < head.length) {
    while (pos < head.length && /[ \t\r\n]/.test(head[pos])) {
      pos += 1;
    }
    const rest = head.slice(pos);
    if (rest.startsWith("<?")) {
      const end = head.indexOf("?>", pos + 2);
      if (end === -1) return false;
      pos = end + 2;
    } else if (rest.startsWith("<!--")) {
      const end = head.indexOf("-->", pos + 4);
      if (end === -1) return false;
      pos = end + 3;
    } else if (/^<!DOCTYPE[ \t\r\n]+/.test(rest)) {
      return /^<!DOCTYPE[ \t\r\n]+svg(?=[ \t\r\n>\[])/.test(rest);
    } else {
      return /^<svg(?=[ \t\r\n/>])/.test(rest);
    }
  }
  return false;
};

const isMpegTs = (bytes: number[] | Uint8Array | Uint8ClampedArray): boolean =>
  bytes.length > 376 &&
  bytes[0] === 0x47 &&
  bytes[188] === 0x47 &&
  bytes[376] === 0x47;

export default filetypeinfo;

export const filetypename = (
  bytes: number[] | Uint8Array | Uint8ClampedArray
): string[] => filetypeinfo(bytes).map((e) => e.typename);

export const filetypemime = (
  bytes: number[] | Uint8Array | Uint8ClampedArray
): string[] =>
  filetypeinfo(bytes)
    .map((e) => (e.mime ? e.mime : null))
    .filter((x) => x !== null) as string[];

export const filetypeextension = (
  bytes: number[] | Uint8Array | Uint8ClampedArray
): string[] =>
  filetypeinfo(bytes)
    .map((e) => (e.extension ? e.extension : null))
    .filter((x) => x !== null) as string[];

export const register = (
  typename: string,
  signature: string[],
  additionalInfo?: Info | undefined,
  offset?: number
) => {
  add(typename, signature, additionalInfo, offset);
}
