import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { GeoTool } from '../../../../../../common/tools/geo-tool/geo.tool';
import { PGMPixels, PGMTool } from '../../pgm.tool';

/** 代价地图图片的经纬度范围：[西, 南, 东, 北] */
export type Costmap2DImageBounds = [number, number, number, number];

/**
 * 已渲染好的图片：页面地图和详情地图拿到的是同一份 PGM，
 * 第二张地图直接复用第一次上色 / 旋转 / PNG 编码的结果
 */
const overlayCache = new WeakMap<
  ArrayBuffer,
  Map<string, Costmap2DOverlay>
>();

interface Costmap2DOverlay {
  url: string;
  bounds: Costmap2DImageBounds;
}

/**
 * 代价地图图片图层：把 PGM 转成可以直接贴到 AMap 上的图片，
 * 按 Costmap2D 里的分辨率、起始像素、旋转角、经纬度位姿摆好。
 * 点位是另一层，见 CostmapMapAMapPointController。
 */
export class CostmapMapAMapImageController {
  constructor(private map: AMap.Map) {}

  private image?: AMap.ImageLayer;
  /** 当前挂在地图上的图片，重挂时直接复用 */
  private current?: Costmap2DOverlay;
  /** 当前图层的图片地址，用来判断是不是同一张图，是就不用重建图层 */
  private url?: string;

  /** 图片整体不透明度。太透看不清代价地图，太实又完全挡住底图 */
  private opacity = 0.8;

  /** 最近一次加载的 PGM，寻址（路径规划）要用 */
  pgm?: PGMPixels;

  /**
   * 加载代价地图图片，返回图片的经纬度范围。
   * 图片二进制直接传进来（不再走 base64）。
   * 数据不全或画不出来时返回 undefined，调用方不要动视野
   */
  load(
    data?: Costmap2D,
    binary?: ArrayBuffer,
  ): Costmap2DImageBounds | undefined {
    if (!data || !binary) {
      if (data && !binary) {
        console.warn('[costmap] 没有 PGM 二进制数据');
      }
      this.clear();
      return undefined;
    }

    let start = performance.now();
    let pgm: PGMPixels;
    try {
      pgm = PGMTool.parse(binary);
    } catch (e) {
      console.error('[costmap] PGM 解析失败', e);
      this.clear();
      return undefined;
    }
    let parse = performance.now() - start;

    start = performance.now();
    let overlay = this.overlay(data, pgm, binary);
    let render = performance.now() - start;
    console.debug(
      `[costmap] 解析 PGM ${parse.toFixed(0)}ms，生成图片 ${render.toFixed(
        0,
      )}ms`,
    );
    if (!overlay) {
      this.clear();
      return undefined;
    }
    this.pgm = pgm;

    // 同一张图已经贴在地图上了（比如又选中同一条），图层不用重建，
    // 省掉一次 PNG 解码和纹理上传
    if (this.image && this.url === overlay.url) {
      return overlay.bounds;
    }
    this.remove_image();
    this.add(overlay);

    return overlay.bounds;
  }

  /** 重挂一次图层：地图没 ready 时挂上的图层可能不渲染 */
  refresh() {
    let overlay = this.current;
    if (!overlay) {
      return;
    }
    this.remove_image();
    this.add(overlay);
  }

  private add(overlay: Costmap2DOverlay) {
    let image = new AMap.ImageLayer({
      url: overlay.url,
      bounds: overlay.bounds,
      zooms: [3, 26],
      zIndex: 10,
    });
    this.map.add(image);
    this.image = image;
    this.current = overlay;
    this.url = overlay.url;
  }

  clear() {
    this.remove_image();
    this.current = undefined;
    this.pgm = undefined;
  }

  private remove_image() {
    if (this.image) {
      this.map.remove(this.image);
      this.image = undefined;
    }
    this.url = undefined;
  }

  /**
   * 把 PGM 转成可以直接贴到 AMap 上的图片图层。
   * 图片的锚点、旋转、尺寸都摆在 BirthPoint 里（转换阶段算好），这里直接用：
   * BirthPoint.X / Y = 图片原点（左上角像素）的经度 / 纬度，Course = 旋转角
   */
  private overlay(
    data: Costmap2D,
    pgm: PGMPixels,
    binary: ArrayBuffer,
  ): Costmap2DOverlay | undefined {
    let birth = data.BirthPoint;
    if (!birth) {
      console.warn('[costmap] 缺少 BirthPoint，无法把代价地图摆到地图上');
      return undefined;
    }

    // 同一份二进制 + 同样的摆放参数：图片直接复用，不再画一遍
    let signature = `${birth.X},${birth.Y},${birth.Course},${data.Negate},${data.Width},${data.Height},${data.Resolution}`;
    let overlays = overlayCache.get(binary);
    let cached = overlays?.get(signature);
    if (cached) {
      return cached;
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

    // 旋转后的包围盒（原图像素），按原图尺寸出图
    let boundsWidth = Math.max(1, maxU - minU);
    let boundsHeight = Math.max(1, maxV - minV);

    let start = performance.now();
    let source = this.grayscale(pgm, data.Negate);
    let grayscale = performance.now() - start;

    let canvas = document.createElement('canvas');
    canvas.width = Math.ceil(boundsWidth);
    canvas.height = Math.ceil(boundsHeight);
    let context = canvas.getContext('2d');
    if (!context) {
      throw new Error('无法创建代价地图画布');
    }
    context.translate(-minU, -minV);
    context.rotate(rad);
    context.drawImage(source, 0, 0);
    // 中间画布和旋转画布同时存在很吃内存，画完就放掉
    source.width = 0;
    source.height = 0;
    let draw = performance.now() - start - grayscale;

    start = performance.now();
    let url = canvas.toDataURL('image/png');
    let encode = performance.now() - start;

    console.debug(
      `[costmap] 画布 ${canvas.width}x${canvas.height}：上色 ${grayscale.toFixed(
        0,
      )}ms，旋转 ${draw.toFixed(0)}ms，编码 PNG ${encode.toFixed(0)}ms`,
    );

    // 2. 四个角的经纬度包围盒，锚点就是图片原点（BirthPoint 的经纬度 + Course）
    let anchor = GeoTool.costmap.anchor(birth);
    if (!anchor) {
      return undefined;
    }
    let corners: [number, number][] = [
      [0, 0],
      [width, 0],
      [0, -height],
      [width, -height],
    ];
    let locations = corners.map(([x, y]) => {
      return GeoTool.costmap.toGeo(anchor, x, y);
    });

    let longitudes = locations.map((x) => x[0]);
    let latitudes = locations.map((x) => x[1]);

    let result: Costmap2DOverlay = {
      url: url,
      bounds: [
        Math.min(...longitudes),
        Math.min(...latitudes),
        Math.max(...longitudes),
        Math.max(...latitudes),
      ],
    };
    if (!overlays) {
      overlays = new Map();
      overlayCache.set(binary, overlays);
    }
    overlays.set(signature, result);
    return result;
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
