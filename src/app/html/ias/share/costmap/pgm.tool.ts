/** PGM 解析结果，pixels 已归一到 0-255 灰度（0 黑，255 白） */
export interface PGMPixels {
  width: number;
  height: number;
  max: number;
  pixels: Uint8Array;
}

/**
 * PGM（Portable GrayMap）解析。
 *
 * 代价地图的二进制数据是 P5（二进制）格式，这里同时兼容 P2（ASCII），
 * 方便用文本编辑器改过的文件也能加载。
 */
export class PGMTool {
  /**
   * 解析结果缓存：页面地图和详情地图拿的是同一份 ArrayBuffer，
   * 没必要把几千万像素再解析一遍。只留最近一份，避免攒下几十 MB 像素
   */
  private static cache?: { buffer: ArrayBuffer; pixels: PGMPixels };

  static parse(buffer: ArrayBuffer): PGMPixels {
    let cached = this.cache;
    if (cached && cached.buffer === buffer) {
      return cached.pixels;
    }

    let bytes = new Uint8Array(buffer);
    let index = 0;

    // 跳过空白与 # 注释
    let skip = () => {
      while (index < bytes.length) {
        let value = bytes[index];
        if (value === 0x23) {
          while (
            index < bytes.length &&
            bytes[index] !== 0x0a &&
            bytes[index] !== 0x0d
          ) {
            index++;
          }
        } else if (
          value === 0x20 ||
          value === 0x09 ||
          value === 0x0a ||
          value === 0x0d
        ) {
          index++;
        } else {
          break;
        }
      }
    };

    // 读一个以空白分隔的头部字段
    let token = () => {
      skip();
      let start = index;
      while (index < bytes.length) {
        let value = bytes[index];
        if (
          value === 0x20 ||
          value === 0x09 ||
          value === 0x0a ||
          value === 0x0d
        ) {
          break;
        }
        index++;
      }
      let text = '';
      for (let i = start; i < index; i++) {
        text += String.fromCharCode(bytes[i]);
      }
      return text;
    };

    let magic = token();
    let width = parseInt(token(), 10);
    let height = parseInt(token(), 10);
    let max = parseInt(token(), 10);

    if (
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0 ||
      !Number.isFinite(max) ||
      max <= 0
    ) {
      throw new Error('PGM 文件头无效');
    }

    let count = width * height;
    let pixels = new Uint8Array(count);

    if (magic === 'P5') {
      // 头部与栅格之间只隔一个空白字符。不能整体 skip：
      // 灰度值本身就可能等于空格 / 换行，会被当成空白吃掉
      if (bytes[index] === 0x0d && bytes[index + 1] === 0x0a) {
        index += 2;
      } else {
        index += 1;
      }

      if (max < 256) {
        if (index + count > bytes.length) {
          throw new Error('PGM 数据长度不足');
        }
        for (let i = 0; i < count; i++) {
          pixels[i] = Math.round((bytes[index + i] * 255) / max);
        }
      } else {
        if (index + count * 2 > bytes.length) {
          throw new Error('PGM 数据长度不足');
        }
        for (let i = 0; i < count; i++) {
          let value = (bytes[index + i * 2] << 8) | bytes[index + i * 2 + 1];
          pixels[i] = Math.round((value * 255) / max);
        }
      }
    } else if (magic === 'P2') {
      for (let i = 0; i < count; i++) {
        let value = parseInt(token(), 10);
        if (!Number.isFinite(value)) {
          throw new Error(`PGM 数据第 ${i + 1} 个像素无效`);
        }
        pixels[i] = Math.round((value * 255) / max);
      }
    } else {
      throw new Error(`不支持的 PGM 格式：${magic}`);
    }

    let result = { width, height, max, pixels };
    this.cache = { buffer, pixels: result };
    return result;
  }
}
