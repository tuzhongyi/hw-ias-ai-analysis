import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { GeoTool } from '../../../../../../common/tools/geo-tool/geo.tool';
import { PGMPixels, PGMTool } from '../../pgm.tool';

/** 代价地图图片的经纬度范围：[西, 南, 东, 北] */
export type Costmap2DImageBounds = [number, number, number, number];

/**
 * 上色结果缓存：同一份 PGM + 黑白含义 + 灰度比例只画一次。
 * 拖动 / 缩放 / 旋转都靠 canvas 变换，不再重新编码图片
 */
const sourceCache = new WeakMap<
  ArrayBuffer,
  Map<string, HTMLCanvasElement>
>();

/**
 * 代价地图图片图层：用 CustomLayer 直接把 PGM 画到地图画布上。
 * 图片只按「旋转角 + 宽高 + 原点」做仿射变换，所以拖动、旋转、缩放都可以实时。
 * 点位是另一层，见 CostmapMapAMapPointController。
 */
export class CostmapMapAMapImageController {
  constructor(private map: AMap.Map) {}

  private layer?: AMap.CustomLayer;
  private element?: HTMLCanvasElement;
  private context?: CanvasRenderingContext2D;

  /** 上色后的 PGM 画布（未旋转） */
  private source?: HTMLCanvasElement;

  /** 当前要绘制的代价地图 */
  private data?: Costmap2D;

  /** 图片整体不透明度。太透看不清代价地图，太实又完全挡住底图 */
  private opacity = 0.8;

  /** 最近一次加载的 PGM，寻址（路径规划）要用 */
  pgm?: PGMPixels;

  /**
   * 加载代价地图图片，返回图片的经纬度范围。
   * 数据不全或画不出来时返回 undefined，调用方不要动视野
   */
  load(
    data?: Costmap2D,
    binary?: ArrayBuffer,
    gray = 0,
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
    this.source = this.canvas(binary, pgm, data.Negate, gray);
    this.data = data;
    this.pgm = pgm;
    if (!this.layer) {
      this.create();
    }
    let bounds = this.bounds(data, pgm);
    this.draw();
    let render = performance.now() - start;
    console.debug(
      `[costmap] 解析 PGM ${parse.toFixed(0)}ms，绘制图片 ${render.toFixed(
        0,
      )}ms`,
    );

    return bounds;
  }

  /** 地图 ready 后重画一次（图层挂得早时兜底） */
  refresh() {
    this.draw();
  }

  clear() {
    if (this.layer) {
      this.map.remove(this.layer);
      this.layer = undefined;
    }
    // AMap 移除 CustomLayer 后画布可能还留在容器里，手动摘掉
    this.element?.remove();
    this.element = undefined;
    this.context = undefined;
    this.source = undefined;
    this.data = undefined;
    this.pgm = undefined;
  }

  private create() {
    let canvas = document.createElement('canvas');
    canvas.style.pointerEvents = 'none';

    let layer = new AMap.CustomLayer(canvas, {
      zooms: [3, 26],
      zIndex: 10,
      render: () => this.draw(),
    });
    this.map.add(layer);
    this.element = canvas;
    this.context = canvas.getContext('2d') ?? undefined;
    this.layer = layer;
  }

  /** 把上色后的图片按当前的位置 / 大小 / 旋转画到地图画布上 */
  private draw() {
    let canvas = this.element;
    let context = this.context;
    if (!canvas || !context) {
      return;
    }

    // 和高德官方示例一致：画布尺寸就是地图容器的 CSS 尺寸，
    // lngLatToContainer 给的也是容器像素，不再自己乘 dpr（乘了会整体偏移）
    let mapsize = this.map.getSize();
    let width = mapsize.getWidth();
    let height = mapsize.getHeight();
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    let data = this.data;
    let source = this.source;
    if (!data || !source || !source.width || !source.height) {
      return;
    }

    let size = GeoTool.costmap.size(data);
    if (!size) {
      return;
    }

    // 图片左上角、右上角、左下角的地图坐标 → 经纬度 → 容器像素
    let A = this.corner(data, 0, 0);
    let B = this.corner(data, size.width, 0);
    let C = this.corner(data, 0, size.height);
    if (!A || !B || !C) {
      return;
    }

    // 画布像素 → 容器像素的仿射变换
    let e1x = (B.getX() - A.getX()) / source.width;
    let e1y = (B.getY() - A.getY()) / source.width;
    let e2x = (C.getX() - A.getX()) / source.height;
    let e2y = (C.getY() - A.getY()) / source.height;

    // 透明度已经在上色时写进像素，这里不再叠 globalAlpha
    context.imageSmoothingEnabled = true;
    context.setTransform(e1x, e1y, e2x, e2y, A.getX(), A.getY());
    context.drawImage(source, 0, 0);
    context.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** PGM 像素角点 → 地图容器像素 */
  private corner(
    data: Costmap2D,
    col: number,
    row: number,
  ): AMap.Pixel | undefined {
    let world = GeoTool.costmap.world(data, col, row);
    if (!world) {
      return undefined;
    }
    let position = GeoTool.costmap.toGeo(data, world.x, world.y);
    if (!position) {
      return undefined;
    }
    try {
      return this.map.lngLatToContainer(new AMap.LngLat(position[0], position[1]));
    } catch (e) {
      return undefined;
    }
  }

  /** 图片四角的经纬度包围盒，给 setBounds / fit 用 */
  private bounds(
    data: Costmap2D,
    pgm: PGMPixels,
  ): Costmap2DImageBounds | undefined {
    let size = GeoTool.costmap.size(data);
    if (!size) {
      return undefined;
    }
    let width = size.width > 0 ? size.width : pgm.width;
    let height = size.height > 0 ? size.height : pgm.height;

    let corners: [number, number][] = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ];
    let locations: [number, number][] = [];
    for (let [col, row] of corners) {
      let world = GeoTool.costmap.world(data, col, row);
      let position = world
        ? GeoTool.costmap.toGeo(data, world.x, world.y)
        : undefined;
      if (!position) {
        return undefined;
      }
      locations.push(position);
    }
    let longitudes = locations.map((x) => x[0]);
    let latitudes = locations.map((x) => x[1]);

    return [
      Math.min(...longitudes),
      Math.min(...latitudes),
      Math.max(...longitudes),
      Math.max(...latitudes),
    ];
  }

  /** 上色画布：按「黑白含义 + 灰度比例」缓存 */
  private canvas(
    binary: ArrayBuffer,
    pgm: PGMPixels,
    negate: number,
    gray: number,
  ): HTMLCanvasElement {
    let signature = `${negate},${gray}`;
    let sources = sourceCache.get(binary);
    let canvas = sources?.get(signature);
    if (canvas) {
      return canvas;
    }

    canvas = this.grayscale(pgm, negate, gray);
    if (!sources) {
      sources = new Map();
      sourceCache.set(binary, sources);
    }
    sources.set(signature, canvas);
    if (sources.size > 4) {
      let first = sources.keys().next().value;
      if (first !== undefined) {
        sources.delete(first);
      }
    }
    return canvas;
  }

  /**
   * PGM → 画布，只画黑白：
   * - 障碍（0 那一档）：黑
   * - 空地（254 那一档）：白
   * - 未知（205 那一档）：默认全透明；灰度比例 > 0 时按灰度显示
   * Negate=1 时黑白含义反过来（白的才是障碍）
   */
  private grayscale(
    pgm: PGMPixels,
    negate: number,
    gray = 0,
  ): HTMLCanvasElement {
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

      let level = 0;
      let a = 0;
      if (value < 128) {
        // 障碍
        level = 0;
        a = alpha;
      } else if (value > 245) {
        // 空地
        level = 255;
        a = alpha;
      } else if (gray > 0) {
        // 未知区域：按灰度显示，透明度由「灰度」滑块控制
        level = value;
        a = Math.round(alpha * Math.min(1, Math.max(0, gray)));
      }

      let offset = i * 4;
      image.data[offset] = level;
      image.data[offset + 1] = level;
      image.data[offset + 2] = level;
      image.data[offset + 3] = a;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }
}
