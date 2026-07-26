const fs = require('fs');

function crc32(buf) {
  let crc = 0xffffffff;
  const table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type);
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function createPNG(width, height, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  
  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      rawData.push(pixels[idx], pixels[idx+1], pixels[idx+2], pixels[idx+3]);
    }
  }
  
  const { deflateSync } = require('zlib');
  const compressed = deflateSync(Buffer.from(rawData));
  
  const iend = Buffer.alloc(0);
  
  return Buffer.concat([
    signature,
    createChunk('IHDR', ihdr),
    createChunk('IDAT', compressed),
    createChunk('IEND', iend)
  ]);
}

function drawHomeIcon(color, active) {
  const w = 81, h = 81;
  const pixels = new Array(w * h * 4).fill(0);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - w/2);
      const dy = Math.abs(y - h/2);
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist > 15 && dist < 20) {
        const idx = (y * w + x) * 4;
        pixels[idx] = r;
        pixels[idx+1] = g;
        pixels[idx+2] = b;
        pixels[idx+3] = 255;
      }
    }
  }
  return createPNG(w, h, pixels);
}

function drawHoldingsIcon(color, active) {
  const w = 81, h = 81;
  const pixels = new Array(w * h * 4).fill(0);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  
  for (let y = 25; y <= 35; y++) {
    for (let x = 20; x <= 60; x++) {
      const idx = (y * w + x) * 4;
      pixels[idx] = r;
      pixels[idx+1] = g;
      pixels[idx+2] = b;
      pixels[idx+3] = 255;
    }
  }
  for (let y = 45; y <= 55; y++) {
    for (let x = 20; x <= 50; x++) {
      const idx = (y * w + x) * 4;
      pixels[idx] = r;
      pixels[idx+1] = g;
      pixels[idx+2] = b;
      pixels[idx+3] = 255;
    }
  }
  return createPNG(w, h, pixels);
}

function drawCalendarIcon(color, active) {
  const w = 81, h = 81;
  const pixels = new Array(w * h * 4).fill(0);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  
  for (let y = 20; y <= 60; y++) {
    for (let x = 20; x <= 60; x++) {
      if (y === 20 || y === 60 || x === 20 || x === 60) {
        const idx = (y * w + x) * 4;
        pixels[idx] = r;
        pixels[idx+1] = g;
        pixels[idx+2] = b;
        pixels[idx+3] = 255;
      }
    }
  }
  return createPNG(w, h, pixels);
}

function drawMineIcon(color, active) {
  const w = 81, h = 81;
  const pixels = new Array(w * h * 4).fill(0);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  
  for (let y = 20; y <= 50; y++) {
    for (let x = 25; x <= 55; x++) {
      const dx = x - w/2;
      const dy = y - 35;
      if (dx*dx + dy*dy <= 15*15) {
        const idx = (y * w + x) * 4;
        pixels[idx] = r;
        pixels[idx+1] = g;
        pixels[idx+2] = b;
        pixels[idx+3] = 255;
      }
    }
  }
  for (let y = 50; y <= 60; y++) {
    for (let x = 30; x <= 50; x++) {
      const idx = (y * w + x) * 4;
      pixels[idx] = r;
      pixels[idx+1] = g;
      pixels[idx+2] = b;
      pixels[idx+3] = 255;
    }
  }
  return createPNG(w, h, pixels);
}

fs.writeFileSync('tab-home.png', drawHomeIcon('#94A3B8'));
fs.writeFileSync('tab-home-active.png', drawHomeIcon('#2563EB'));
fs.writeFileSync('tab-holdings.png', drawHoldingsIcon('#94A3B8'));
fs.writeFileSync('tab-holdings-active.png', drawHoldingsIcon('#2563EB'));
fs.writeFileSync('tab-calendar.png', drawCalendarIcon('#94A3B8'));
fs.writeFileSync('tab-calendar-active.png', drawCalendarIcon('#2563EB'));
fs.writeFileSync('tab-mine.png', drawMineIcon('#94A3B8'));
fs.writeFileSync('tab-mine-active.png', drawMineIcon('#2563EB'));

console.log('Icons created successfully');