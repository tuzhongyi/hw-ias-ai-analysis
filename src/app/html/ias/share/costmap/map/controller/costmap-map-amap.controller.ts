import { Injectable } from '@angular/core';
import { Division } from '../../../../../../common/data-core/models/arm/division/division.model';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { AMapCityLocator } from '../../../../../../common/helper/map/amap.helper';
import { MapHelper } from '../../../../../../common/helper/map/map.helper';
import { GeoTool } from '../../../../../../common/tools/geo-tool/geo.tool';
import { LastResortTool } from '../../../../../../common/tools/last-resort-tool/last-resort.tool';
import { PromiseValue } from '../../../../../../common/view-models/value.promise';
import { Costmap2DMapPoint } from '../../costmap.model';
import { CostmapPathTool, CostmapPixelPoint } from '../../path.tool';
import { PGMPixels } from '../../pgm.tool';
import {
  Costmap2DImageBounds,
  CostmapMapAMapImageController,
} from './costmap-map-amap-image.controller';
import { CostmapMapAMapPointController } from './costmap-map-amap-point.controller';

@Injectable()
export class CostmapMapAMapController {
  constructor() {}

  /** 容器 id，由组件在 ngOnInit 里传进来：列表页和详情页各有一张地图 */
  private container?: string;

  private map = new PromiseValue<AMap.Map>();
  private image = new PromiseValue<CostmapMapAMapImageController>();
  private point = new PromiseValue<CostmapMapAMapPointController>();
  private last = new LastResortTool();

  /**
   * 最后一次由数据接管视野的动作。城市兜底是异步落地的，
   * 可能晚于图片的定位，落地后要把视野摆回图片上。
   */
  private takeover?: () => void;

  /** 地图资源是否已加载完成 */
  private completed = false;
  /** 地图还没加载完时，先存下「该怎么摆视野」，等 complete 再执行 */
  private pending?: () => void;
  /** complete 之前兜底试过一次的定位，complete 到了要再补一次 */
  private early?: () => void;
  /** 图片是在地图 complete 之前挂上的，complete 到了要重挂一次 */
  private earlyImage = false;

  /** 当前加载的数据，重建内部点位、寻址时要用 */
  private data?: Costmap2D;
  /** 当前图片的 PGM，判断点击是否落在空地上 */
  private pgm?: PGMPixels;
  /** 外部传进来的起点：寻址从这里开始 */
  private overlay?: Costmap2DMapPoint;
  /** 外部传进来的叠加点位（途径点 marker） */
  private overlays: Costmap2DMapPoint[] = [];
  /** 寻址画出来的路径 */
  private polyline?: AMap.Polyline;

  /**
   * 编辑态：开着时点地图会通知外面加途径点。
   * 关掉时把路径清掉
   */
  private _editable = false;
  get editable() {
    return this._editable;
  }
  set editable(value: boolean) {
    if (this._editable === value) {
      return;
    }
    this._editable = value;
    if (!value) {
      this.clear_polyline();
    }
  }

  /**
   * 寻址开关：开着时点击还会从起点画一条路径到点击位置。
   * 关掉只清路径，终点 marker 留着
   */
  private _routeable = false;
  get routeable() {
    return this._routeable;
  }
  set routeable(value: boolean) {
    if (this._routeable === value) {
      return;
    }
    this._routeable = value;
    if (!value) {
      this.clear_polyline();
    }
  }

  /** 地图点击回调，由组件注入，参数是 [经度, 纬度] */
  click?: (position: [number, number]) => void;
  /** 图钉被点击的回调，由组件注入 */
  pointclick?: (point: Costmap2DMapPoint) => void;

  init(container: string) {
    if (this.container) {
      return;
    }
    this.container = container;
    // 先等容器有尺寸再建地图：路由切换进来时容器可能先是 0×0，
    // 按 0×0 建出来的地图后面 resize 也补不回图片图层
    this.ready()
      .then(() => MapHelper.amap.get(container))
      .then((map) => {
        map.setZoom(17);
        this.map.set(map);
        this.image.set(new CostmapMapAMapImageController(map));
        let point = new CostmapMapAMapPointController(map);
        point.click = (x) => this.pointclick?.(x);
        this.point.set(point);
        // 地图资源（瓦片）加载完之前调 setBounds 会被静默丢掉
        map.on('complete', () => {
          this.completed = true;
          // 图层挂得太早（页面切换时地图还没 ready）会不渲染，这里重挂一次
          if (this.earlyImage) {
            this.earlyImage = false;
            this.image.get().then((x) => x.refresh());
          }
          let pending = this.pending;
          this.pending = undefined;
          if (pending) {
            pending();
            return;
          }
          // 兜底定时器比 complete 先到：那次定位可能被丢掉，这里再补一次
          let early = this.early;
          this.early = undefined;
          early?.();
        });
        map.on('click', (e: any) => {
          if (!e.lnglat) {
            return;
          }
          let position: [number, number] = [
            e.lnglat.getLng(),
            e.lnglat.getLat(),
          ];
          // 有效点击（编辑态 + 落在空地上）才在 on.click 里通知外面
          this.on.click(position);
        });
      })
      .catch((e) => {
        console.error('[costmap] 地图初始化失败', e);
      });
  }

  /** 有人接管视野 → 城市兜底作废 */
  claim(restore?: () => void) {
    this.last.claim();
    if (restore) {
      this.takeover = restore;
    }
  }

  private deferred(from: () => void) {
    // 新的定位请求作废之前「提前定位」的那次，避免 complete 时又跳回旧位置
    this.early = undefined;
    if (this.completed) {
      from();
      return;
    }
    this.pending = from;
    // complete 一直不来（瓦片被挡、离线）也不能永远不定位，兜一次底；
    // 这次可能被 AMap 丢掉，记下来等 complete 到了再补
    setTimeout(() => {
      if (this.pending === from) {
        this.pending = undefined;
        this.early = from;
        from();
      }
    }, 1.5 * 1000);
  }

  /** 等容器出现在 DOM 且量出尺寸：路由切换进入页面时可能先是 0×0 */
  private async ready() {
    for (let i = 0; i < 60; i++) {
      let container = this.container
        ? document.getElementById(this.container)
        : null;
      if (
        container &&
        container.clientWidth > 0 &&
        container.clientHeight > 0
      ) {
        return;
      }
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    }
  }

  /** 容器有尺寸了再定位：进入页面时地图可能先建成 0×0，这时 setBounds 没效果 */
  private fit(map: AMap.Map, bounds: Costmap2DImageBounds, attempt = 0) {
    let container = this.container
      ? document.getElementById(this.container)
      : null;
    if (
      container &&
      (container.clientWidth === 0 || container.clientHeight === 0) &&
      attempt < 60
    ) {
      window.requestAnimationFrame(() => this.fit(map, bounds, attempt + 1));
      return;
    }
    map.setBounds(bounds, true, [60, 60, 60, 60]);
  }

  /**
   * 加载代价地图：图片的生成和摆放交给 image 控制器，点位交给 point 控制器，
   * 这里只负责「有图了就把视野接管过来」，并把画出来的点位返回给界面
   */
  async load(
    data?: Costmap2D,
    binary?: ArrayBuffer,
    point?: Costmap2DMapPoint,
    overlays: Costmap2DMapPoint[] = [],
  ): Promise<Costmap2DMapPoint[]> {
    let map = await this.map.get();
    let image = await this.image.get();
    let points = await this.point.get();

    this.data = data;
    this.overlay = point;
    this.overlays = overlays;
    this.clear_polyline();

    try {
      // 路由切换进来时容器可能还是 0×0，等它量出尺寸再挂图层、定视野
      if (data && binary) {
        await this.ready();
      }
      let bounds = image.load(data, binary);
      if (bounds && !this.completed) {
        this.earlyImage = true;
      }
      this.pgm = image.pgm;
      points.load(this.points());
      let all = [...points.points];
      if (!bounds) {
        return all;
      }

      let from = () => this.fit(map, bounds);
      this.claim(from);
      this.deferred(from);
      return all;
    } catch (e) {
      console.error('[costmap] 代价地图加载失败', e);
      return [];
    }
  }

  /**
   * 只更新叠加点位，不动图片。
   * 起点位置没变时保留已画的路径
   */
  async update(
    point?: Costmap2DMapPoint,
    overlays: Costmap2DMapPoint[] = [],
  ) {
    let points = await this.point.get();
    let same =
      this.overlay != undefined &&
      point != undefined &&
      Math.abs(this.overlay.position[0] - point.position[0]) < 1e-9 &&
      Math.abs(this.overlay.position[1] - point.position[1]) < 1e-9;

    this.overlay = point;
    this.overlays = overlays;
    if (!same) {
      this.clear_polyline();
    }
    points.load(this.points());
  }

  private on = {
    /** 点击：编辑态下通知外面；寻址开着时再从起点找一条路径 */
    click: (position: [number, number]) => {
      if (!this.editable) {
        return;
      }
      // 只认落在 PGM 空地（白色）上的点击，点在障碍/未知上直接忽略
      if (!this.free(position)) {
        return;
      }
      this.click?.(position);
      if (this.routeable) {
        this.route(position);
      }
    },
  };

  /** 点击位置是否落在 PGM 的空地上；没有图片时不拦 */
  private free(position: [number, number]): boolean {
    let data = this.data;
    let anchor = GeoTool.costmap.anchor(data?.BirthPoint);
    let pgm = this.pgm;
    if (!data || !anchor || !pgm) {
      return true;
    }
    let resolution = data.Resolution > 0 ? data.Resolution : 0.05;
    let pixel = this.pixel(anchor, position, resolution);
    return CostmapPathTool.free(
      pgm,
      Math.round(pixel.col),
      Math.round(pixel.row),
      data.Negate,
    );
  }

  /** 内部对照点 + 起点 + 外部叠加点位 */
  private points(): Costmap2DMapPoint[] {
    return [
      ...this.markers(),
      ...(this.overlay ? [this.overlay] : []),
      ...this.overlays,
    ];
  }

  /** 代价地图原点（也是寻址默认起点）的经纬度 */
  private origin(): [number, number] | undefined {
    let originEnu = this.data?.OriginEnu;
    if (!originEnu) {
      return undefined;
    }
    return [originEnu.Longitude, originEnu.Latitude];
  }

  /** 图上只留 ENU(0,0) 一个对照点，位置就是 OriginEnu 的经纬度 */
  private markers(): Costmap2DMapPoint[] {
    let originEnu = this.data?.OriginEnu;
    if (!originEnu) {
      return [];
    }
    return [
      {
        name: '0,0',
        color: '#FF3300',
        position: [originEnu.Longitude, originEnu.Latitude],
        course: this.data?.Origin?.Course,
      },
    ];
  }

  /**
   * 在 PGM 上从起点找一条到点击位置的路径并画出来。
   * 起点默认是代价地图原点（OriginEnu），外部传了 point 就用 point
   */
  private async route(position: [number, number]) {
    let data = this.data;
    let anchor = GeoTool.costmap.anchor(data?.BirthPoint);
    let image = await this.image.get();
    let pgm = image.pgm;
    let start = this.overlay?.position ?? this.origin();
    if (!start || !data || !anchor || !pgm) {
      return;
    }

    let resolution = data.Resolution > 0 ? data.Resolution : 0.05;
    let from = this.pixel(anchor, start, resolution);
    let to = this.pixel(anchor, position, resolution);
    let path = CostmapPathTool.find(pgm, from, to, data.Negate);
    if (!path) {
      console.warn('[costmap] 没有找到可行路径');
      return;
    }

    let locations = path.map((x) => {
      // 像素 → 世界坐标（米）→ 经纬度
      return GeoTool.costmap.toGeo(
        anchor,
        x.col * resolution,
        -x.row * resolution,
      );
    });

    // 算的过程中详情面板可能已经关了，关掉就不画了
    if (!this.routeable) {
      return;
    }

    let map = await this.map.get();
    this.clear_polyline();
    let polyline = new AMap.Polyline({
      path: locations,
      strokeColor: '#00E5FF',
      strokeWeight: 5,
      strokeOpacity: 0.9,
      lineJoin: 'round',
      zIndex: 11,
      bubble: true,
    });
    map.add(polyline);
    this.polyline = polyline;
  }

  /** 经纬度 → PGM 像素 */
  private pixel(
    anchor: { longitude: number; latitude: number; course: number },
    position: [number, number],
    resolution: number,
  ): CostmapPixelPoint {
    let local = GeoTool.costmap.toLocal(anchor, position);
    return { col: local.x / resolution, row: -local.y / resolution };
  }

  private clear_polyline() {
    let polyline = this.polyline;
    if (!polyline) {
      return;
    }
    this.polyline = undefined;
    this.map.get().then((map) => map.remove(polyline));
  }

  /** 城市兜底：还没有代价地图数据时，别把地图停在 [0,0] 的海面上 */
  city(division: Division, locator?: AMapCityLocator) {
    this.last.fallback(() => {
      this.map.get().then((map) => {
        // 等地图的这些时间里，可能已经有图片接管了视野
        if (this.last.claimed) return;
        MapHelper.amap.city(map, division, locator, () => {
          if (this.last.claimed) {
            this.takeover?.();
            return;
          }
          map.setZoom(17);
        });
      });
    });
  }

  destroy() {
    if (!this.map.existed) return;
    this.map.get().then(async (map) => {
      // 图片、点位控制器只拿到了这张 map，先让它俩摘掉图层再销毁地图
      this.clear_polyline();
      let image = await this.image.get();
      image.clear();
      let point = await this.point.get();
      point.clear();
      map.destroy();
      this.map.clear();
    });
  }
}
