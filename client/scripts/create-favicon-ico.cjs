const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const icoPath = path.join(publicDir, 'favicon.ico');

const size = 32;

function createIco(pixels) {
  const bmpHeaderSize = 40;
  const imageSize = size * size * 4;
  const maskRowBytes = Math.ceil(size / 32) * 4;
  const maskSize = maskRowBytes * size;
  const dataSize = bmpHeaderSize + imageSize + maskSize;
  const buf = Buffer.alloc(6 + 16 + dataSize);
  let o = 0;

  buf.writeUInt16LE(0, o); o += 2;
  buf.writeUInt16LE(1, o); o += 2;
  buf.writeUInt16LE(1, o); o += 2;
  buf[o++] = size;
  buf[o++] = size;
  buf[o++] = 0;
  buf[o++] = 0;
  buf.writeUInt16LE(1, o); o += 2;
  buf.writeUInt16LE(32, o); o += 2;
  buf.writeUInt32LE(dataSize, o); o += 4;
  buf.writeUInt32LE(22, o); o += 4;

  buf.writeUInt32LE(bmpHeaderSize, o); o += 4;
  buf.writeInt32LE(size, o); o += 4;
  buf.writeInt32LE(size * 2, o); o += 4;
  buf.writeUInt16LE(1, o); o += 2;
  buf.writeUInt16LE(32, o); o += 2;
  buf.writeUInt32LE(0, o); o += 4;
  buf.writeUInt32LE(imageSize + maskSize, o); o += 4;
  o += 12;

  for (let y = size - 1; y >= 0; y--) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      buf[o++] = pixels[i + 2];
      buf[o++] = pixels[i + 1];
      buf[o++] = pixels[i];
      buf[o++] = pixels[i + 3];
    }
  }

  o += maskSize;
  return buf;
}

const pixels = Buffer.alloc(size * size * 4);
const bg = [0x2d, 0x1b, 0x4e, 0xff];
const accent = [0x9d, 0x6f, 0xd9, 0xff];
const cx = 16;
const cy = 16;
const outerR = 11;
const innerR = 3;

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const dx = x - cx + 0.5;
    const dy = y - cy + 0.5;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const corner = 7;
    const inRect =
      x >= corner && x < size - corner && y >= corner && y < size - corner ||
      (x - corner) ** 2 + (y - corner) ** 2 <= corner ** 2 ||
      (x - (size - corner - 1)) ** 2 + (y - corner) ** 2 <= corner ** 2 ||
      (x - corner) ** 2 + (y - (size - corner - 1)) ** 2 <= corner ** 2 ||
      (x - (size - corner - 1)) ** 2 + (y - (size - corner - 1)) ** 2 <= corner ** 2;

    let color = [0, 0, 0, 0];
    if (inRect) {
      color = bg;
      if (dist <= outerR && dist >= outerR - 2) color = accent;
      if (dist <= innerR) color = accent;
      const angle = Math.atan2(dy, dx);
      const spoke = Math.abs(Math.sin(angle * 4));
      if (dist < outerR - 2 && dist > innerR + 1 && spoke > 0.92) color = accent;
    }

    pixels[i] = color[0];
    pixels[i + 1] = color[1];
    pixels[i + 2] = color[2];
    pixels[i + 3] = color[3];
  }
}

fs.writeFileSync(icoPath, createIco(pixels));
console.log('Created', icoPath, `(${fs.statSync(icoPath).size} bytes)`);
