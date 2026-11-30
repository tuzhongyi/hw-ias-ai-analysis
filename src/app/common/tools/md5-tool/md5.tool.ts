/**
 * MD5 摘要。
 *
 * Web Crypto（crypto.subtle）不提供 MD5，这里按 RFC 1321 实现一份，
 * 用于计算上传文件（如代价地图的 PGM）的 MD5。
 */
export class Md5Tool {
  private static shift = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4,
    11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6,
    10, 15, 21,
  ];

  private static table = (() => {
    let table = new Uint32Array(64);
    for (let i = 0; i < 64; i++) {
      table[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
    }
    return table;
  })();

  private static rotate(value: number, count: number) {
    return (value << count) | (value >>> (32 - count));
  }

  static hash(buffer: ArrayBuffer): string {
    let bytes = new Uint8Array(buffer);
    let length = bytes.length;
    let bitLength = length * 8;

    // 补位：0x80 + 若干 0，最后 8 字节存原始比特长度（小端）
    let padded = new Uint8Array((((length + 8) >> 6) + 1) << 6);
    padded.set(bytes);
    padded[length] = 0x80;
    let view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, bitLength >>> 0, true);
    view.setUint32(padded.length - 4, Math.floor(bitLength / 0x100000000), true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let offset = 0; offset < padded.length; offset += 64) {
      let m = new Uint32Array(16);
      for (let i = 0; i < 16; i++) {
        m[i] = view.getUint32(offset + i * 4, true);
      }

      let a = a0;
      let b = b0;
      let c = c0;
      let d = d0;

      for (let i = 0; i < 64; i++) {
        let f: number;
        let g: number;
        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
        } else if (i < 32) {
          f = (d & b) | (~d & c);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = (7 * i) % 16;
        }
        f = (f + a + Md5Tool.table[i] + m[g]) >>> 0;
        a = d;
        d = c;
        c = b;
        b = (b + Md5Tool.rotate(f, Md5Tool.shift[i])) >>> 0;
      }

      a0 = (a0 + a) >>> 0;
      b0 = (b0 + b) >>> 0;
      c0 = (c0 + c) >>> 0;
      d0 = (d0 + d) >>> 0;
    }

    let result = new Uint8Array(16);
    let resultView = new DataView(result.buffer);
    resultView.setUint32(0, a0, true);
    resultView.setUint32(4, b0, true);
    resultView.setUint32(8, c0, true);
    resultView.setUint32(12, d0, true);

    return Array.from(result)
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
  }
}
