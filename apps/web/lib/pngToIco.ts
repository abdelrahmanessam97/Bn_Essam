import sharp from "sharp";

function rgbaToBmpDib(rgba: Buffer, width: number, height: number): Buffer {
  const xorStride = width * 4;
  const andStride = Math.ceil(width / 32) * 4;
  const xorSize = xorStride * height;
  const andSize = andStride * height;
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(width, 4);
  header.writeInt32LE(height * 2, 8);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  header.writeUInt32LE(0, 16);
  header.writeUInt32LE(xorSize + andSize, 20);

  const xor = Buffer.alloc(xorSize);
  for (let y = 0; y < height; y += 1) {
    const srcY = height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      const src = (srcY * width + x) * 4;
      const dest = (y * width + x) * 4;
      xor[dest] = rgba[src + 2] ?? 0;
      xor[dest + 1] = rgba[src + 1] ?? 0;
      xor[dest + 2] = rgba[src] ?? 0;
      xor[dest + 3] = rgba[src + 3] ?? 0;
    }
  }

  return Buffer.concat([header, xor, Buffer.alloc(andSize)]);
}

export async function pngBuffersToIco(
  images: Array<{ size: number; png: Uint8Array }>,
): Promise<Uint8Array> {
  const frames = await Promise.all(
    images.map(async (image) => {
      const { data, info } = await sharp(Buffer.from(image.png))
        .resize(image.size, image.size)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return {
        size: image.size,
        dib: rgbaToBmpDib(data, info.width, info.height),
      };
    }),
  );

  const count = frames.length;
  const headerSize = 6 + 16 * count;
  let offset = headerSize;
  const total =
    headerSize + frames.reduce((sum, frame) => sum + frame.dib.byteLength, 0);
  const out = Buffer.alloc(total);

  out.writeUInt16LE(0, 0);
  out.writeUInt16LE(1, 2);
  out.writeUInt16LE(count, 4);

  frames.forEach((frame, index) => {
    const entry = 6 + index * 16;
    const sizeByte = frame.size >= 256 ? 0 : frame.size;
    out[entry] = sizeByte;
    out[entry + 1] = sizeByte;
    out[entry + 2] = 0;
    out[entry + 3] = 0;
    out.writeUInt16LE(1, entry + 4);
    out.writeUInt16LE(32, entry + 6);
    out.writeUInt32LE(frame.dib.byteLength, entry + 8);
    out.writeUInt32LE(offset, entry + 12);
    frame.dib.copy(out, offset);
    offset += frame.dib.byteLength;
  });

  return new Uint8Array(out);
}
