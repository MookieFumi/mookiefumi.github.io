// Files under public/ are published byte for byte (Astro only optimizes what lives
// in src/), so they must not carry the metadata that cameras and editors embed.
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const root = 'public';

function jpegHasMetadata(data) {
  let offset = 2;
  // Walk the header segments until the image data starts (SOS, 0xDA).
  while (offset + 4 <= data.length && data[offset] === 0xff && data[offset + 1] !== 0xda) {
    const marker = data[offset + 1];
    // APP1 holds EXIF and XMP, APP13 holds Photoshop/IPTC.
    if (marker === 0xe1 || marker === 0xed) {
      return true;
    }
    offset += 2 + data.readUInt16BE(offset + 2);
  }
  return false;
}

function pngHasMetadata(data) {
  let offset = 8;
  while (offset + 8 <= data.length) {
    const length = data.readUInt32BE(offset);
    const type = data.toString('latin1', offset + 4, offset + 8);
    if (type === 'eXIf') {
      return true;
    }
    if (type === 'iTXt' && data.toString('latin1', offset + 8, offset + 25) === 'XML:com.adobe.xmp') {
      return true;
    }
    offset += 12 + length;
  }
  return false;
}

function webpHasMetadata(data) {
  let offset = 12;
  while (offset + 8 <= data.length) {
    const type = data.toString('latin1', offset, offset + 4);
    const length = data.readUInt32LE(offset + 4);
    if (type === 'EXIF' || type === 'XMP ') {
      return true;
    }
    // Chunks are padded to an even size.
    offset += 8 + length + (length % 2);
  }
  return false;
}

const checks = {
  '.jpg': jpegHasMetadata,
  '.jpeg': jpegHasMetadata,
  '.png': pngHasMetadata,
  '.webp': webpHasMetadata,
};

let checked = 0;
const failures = [];

for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  const check = checks[extname(entry.name).toLowerCase()];
  if (!entry.isFile() || !check) {
    continue;
  }
  const path = join(entry.parentPath, entry.name);
  checked++;
  if (check(readFileSync(path))) {
    failures.push(path);
  }
}

if (failures.length > 0) {
  console.error(`Images with embedded metadata (strip it before committing):\n${failures.join('\n')}`);
  process.exit(1);
}

console.log(`${checked} images in ${root}/ carry no embedded metadata.`);
