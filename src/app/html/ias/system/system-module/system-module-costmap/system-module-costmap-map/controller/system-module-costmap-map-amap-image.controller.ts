import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { PGMPixels, PGMTool } from '../../business/system-module-costmap.pgm';

/** 代价地图图片的经纬度范围：[西, 南, 东, 北] */
export type Costmap2DImageBounds = [number, number, number, number];

interface Costmap2DOverlay {
  url: string;
  bounds: Costmap2DImageBounds;
}

/**
 * 代价地图图片图层：把 PGM 转成可以直接贴到 AMap 上的图片，
 * 按 Costmap2D 里的分辨率、起始像素、旋转角、经纬度位姿摆好。
 * 点位是另一层，见 SystemModuleCostmapMapAMapPointController。
 */
export class SystemModuleCostmapMapAMapImageController {
  constructor(private map: AMap.Map) {}

  private image?: AMap.ImageLayer;

  /** 图片整体不透明度。太透看不清代价地图，太实又完全挡住底图 */
  private opacity = 0.8;

  /**
   * 加载代价地图图片，返回图片的经纬度范围。
   * 图片数据在 data.BinaryMD5 里（base64 字符串），这里还原成 PGM 字节。
   * 数据不全或画不出来时返回 undefined，调用方不要动视野
   */
  load(data?: Costmap2D): Costmap2DImageBounds | undefined {
    this.clear();
    if (!data) {
      return undefined;
    }

    let binary = this.decode(data.BinaryMD5);
    if (!binary) {
      console.warn('[costmap] BinaryMD5 里没有图片数据');
      return undefined;
    }

    let pgm: PGMPixels;
    try {
      pgm = PGMTool.parse(binary);
    } catch (e) {
      console.error('[costmap] PGM 解析失败', e);
      return undefined;
    }

    let overlay = this.overlay(data, pgm);
    if (!overlay) {
      return undefined;
    }

    let image = new AMap.ImageLayer({
      url: overlay.url,
      bounds: overlay.bounds,
      zooms: [3, 26],
      zIndex: 10,
    });
    this.map.add(image);
    this.image = image;

    return overlay.bounds;
  }

  clear() {
    if (this.image) {
      this.map.remove(this.image);
      this.image = undefined;
    }
  }

  /** base64 字符串（BinaryMD5）→ PGM 字节；解析失败返回 undefined */
  private decode(value?: string): ArrayBuffer | undefined {
    if (!value) {
      return undefined;
    }
    try {
      let binary = window.atob(value);
      let bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes.buffer;
    } catch (e) {
      console.error('[costmap] BinaryMD5 解析失败', e);
      return undefined;
    }
  }

  /**
   * 把 PGM 转成可以直接贴到 AMap 上的图片图层。
   * 图片的锚点、旋转、尺寸都摆在 BirthPoint 里（转换阶段算好），这里直接用：
   * BirthPoint.X / Y = 图片原点（左上角像素）的经度 / 纬度，Course = 旋转角
   */
  private overlay(
    data: Costmap2D,
    pgm: PGMPixels,
  ): Costmap2DOverlay | undefined {
    let birth = data.BirthPoint;
    if (!birth) {
      console.warn('[costmap] 缺少 BirthPoint，无法把代价地图摆到地图上');
      return undefined;
    }

    let resolution = data.Resolution > 0 ? data.Resolution : 0.05;
    let rad = ((birth.Course ?? 0) * Math.PI) / 180;
    let cos = Math.cos(rad);
    let sin = Math.sin(rad);

    // 图的实际尺寸（米）；数据里没给才算一遍
    let width =
      data.Width && data.Width > 0 ? data.Width : pgm.width * resolution;
    let height =
      data.Height && data.Height > 0 ? data.Height : pgm.height * resolution;

    // 1. 画布：按像素画，顺时针转 Course 后的包围盒（画布坐标 y 向下，正角即顺时针）
    let pixels: [number, number][] = [
      [0, 0],
      [pgm.width, 0],
      [0, pgm.height],
      [pgm.width, pgm.height],
    ];
    let rotated = pixels.map(([x, y]) => {
      return { u: x * cos - y * sin, v: x * sin + y * cos };
    });
    let minU = Math.min(...rotated.map((x) => x.u));
    let maxU = Math.max(...rotated.map((x) => x.u));
    let minV = Math.min(...rotated.map((x) => x.v));
    let maxV = Math.max(...rotated.map((x) => x.v));

    let canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(maxU - minU));
    canvas.height = Math.max(1, Math.ceil(maxV - minV));
    let context = canvas.getContext('2d');
    if (!context) {
      throw new Error('无法创建代价地图画布');
    }
    context.translate(-minU, -minV);
    context.rotate(rad);
    let source = this.grayscale(pgm, data.Negate);
    context.drawImage(source, 0, 0);
    // 大图（几千万像素）中间画布和旋转画布同时存在很吃内存，画完就放掉
    source.width = 0;
    source.height = 0;

    // 2. 四个角的经纬度包围盒，锚点就是图片原点（BirthPoint 的经纬度）
    let latitude = birth.Y;
    let longitude = birth.X;
    let metersPerLatitude = 111320;
    let metersPerLongitude =
      metersPerLatitude * Math.cos((latitude * Math.PI) / 180);

    let corners: [number, number][] = [
      [0, 0],
      [width, 0],
      [0, -height],
      [width, -height],
    ];
    let locations = corners.map(([x, y]) => {
      // 图片坐标（x 向右、y 向上）→ 东/北：Course 是图上方向相对正北的顺时针角
      let east = x * cos + y * sin;
      let north = -x * sin + y * cos;
      return [
        longitude + east / metersPerLongitude,
        latitude + north / metersPerLatitude,
      ];
    });

    let longitudes = locations.map((x) => x[0]);
    let latitudes = locations.map((x) => x[1]);

    return {
      url: canvas.toDataURL('image/png'),
      bounds: [
        Math.min(...longitudes),
        Math.min(...latitudes),
        Math.max(...longitudes),
        Math.max(...latitudes),
      ],
    };
  }

  /**
   * PGM → 画布，只画黑白：
   * - 障碍（0 那一档）：黑
   * - 空地（254 那一档）：白
   * - 未知（205 那一档）：全透明，不挡底图
   * Negate=1 时黑白含义反过来（白的才是障碍）
   */
  private grayscale(pgm: PGMPixels, negate: number): HTMLCanvasElement {
    let canvas = document.createElement('canvas');
    canvas.width = pgm.width;
    canvas.height = pgm.height;
    let context = canvas.getContext('2d');
    if (!context) {
      throw new Error('无法创建 PGM 画布');
    }

    let alpha = Math.round(this.opacity * 255);
    let image = context.createImageData(pgm.width, pgm.height);
    for (let i = 0; i < pgm.pixels.length; i++) {
      let value = negate ? 255 - pgm.pixels[i] : pgm.pixels[i];

      let gray = 0;
      let a = 0;
      if (value < 128) {
        // 障碍
        gray = 0;
        a = alpha;
      } else if (value > 245) {
        // 空地
        gray = 255;
        a = alpha;
      }

      let offset = i * 4;
      image.data[offset] = gray;
      image.data[offset + 1] = gray;
      image.data[offset + 2] = gray;
      image.data[offset + 3] = a;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }
}
