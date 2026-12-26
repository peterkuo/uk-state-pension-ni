// Original ascending NI-year step bars icon for UK State Pension NI Top-Up Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRect(nx, ny, x0, y0, x1, y1) {
  return nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      // Three ascending qualifying-year columns + top 35-year threshold line.
      const bar1 = inRect(nx, ny, 0.22, 0.56, 0.35, 0.78);
      const bar2 = inRect(nx, ny, 0.435, 0.42, 0.565, 0.78);
      const bar3 = inRect(nx, ny, 0.65, 0.27, 0.78, 0.78);
      const capLine = inRect(nx, ny, 0.20, 0.20, 0.80, 0.245);
      const baseLine = inRect(nx, ny, 0.20, 0.79, 0.80, 0.82);
      const ink = bar1 || bar2 || bar3 || capLine || baseLine;
      const accentGold = bar3 && ny < 0.42;
      const colour = accentGold ? 0xd9cbb0 : ink ? 0xf5f3ec : 0x345747;
      data.writeUIntBE(colour, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
