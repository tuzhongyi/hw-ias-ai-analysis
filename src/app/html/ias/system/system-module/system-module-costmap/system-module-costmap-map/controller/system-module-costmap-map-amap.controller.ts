import { Injectable } from '@angular/core';
import { Division } from '../../../../../../../common/data-core/models/arm/division/division.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { AMapCityLocator } from '../../../../../../../common/helper/map/amap.helper';
import { MapHelper } from '../../../../../../../common/helper/map/map.helper';
import { LastResortTool } from '../../../../../../../common/tools/last-resort-tool/last-resort.tool';
import { PromiseValue } from '../../../../../../../common/view-models/value.promise';
import { SystemModuleCostmapMapAMapImageController } from './system-module-costmap-map-amap-image.controller';
import {
  Costmap2DMapPoint,
  SystemModuleCostmapMapAMapPointController,
} from './system-module-costmap-map-amap-point.controller';

@Injectable()
export class SystemModuleCostmapMapAMapController {
  constructor() {}

  /** 容器 id，由组件在 ngOnInit 里传进来：列表页和详情页各有一张地图 */
  private container?: string;

  private map = new PromiseValue<AMap.Map>();
  private image = new PromiseValue<SystemModuleCostmapMapAMapImageController>();
  private point = new PromiseValue<SystemModuleCostmapMapAMapPointController>();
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

  init(container: string) {
    if (this.container) {
      return;
    }
    this.container = container;
    MapHelper.amap
      .get(container)
      .then((map) => {
        map.setZoom(17);
        this.map.set(map);
        this.image.set(new SystemModuleCostmapMapAMapImageController(map));
        this.point.set(new SystemModuleCostmapMapAMapPointController(map));
        // 地图资源（瓦片）加载完之前调 setBounds 会被静默丢掉
        map.on('complete', () => {
          this.completed = true;
          let pending = this.pending;
          this.pending = undefined;
          pending?.();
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
    if (this.completed) {
      from();
      return;
    }
    this.pending = from;
    // complete 一直不来（瓦片被挡、离线）也不能永远不定位，兜一次底
    setTimeout(() => {
      if (this.pending === from) {
        this.pending = undefined;
        from();
      }
    }, 1.5 * 1000);
  }

  /**
   * 加载代价地图：图片的生成和摆放交给 image 控制器，点位交给 point 控制器，
   * 这里只负责「有图了就把视野接管过来」，并把画出来的点位返回给界面
   */
  async load(data?: Costmap2D): Promise<Costmap2DMapPoint[]> {
    let map = await this.map.get();
    let image = await this.image.get();
    let point = await this.point.get();

    try {
      let bounds = image.load(data);
      point.load(this.markers(data));
      let points = [...point.points];
      if (!bounds) {
        return points;
      }

      let from = () => {
        map.setBounds(bounds, true, [60, 60, 60, 60]);
      };
      this.claim(from);
      this.deferred(from);
      return points;
    } catch (e) {
      console.error('[costmap] 代价地图加载失败', e);
      return [];
    }
  }

  /** 图上只留 ENU(0,0) 一个对照点，位置就是 OriginEnu 的经纬度 */
  private markers(data?: Costmap2D): Costmap2DMapPoint[] {
    let originEnu = data?.OriginEnu;
    if (!originEnu) {
      return [];
    }
    return [
      {
        name: '0,0',
        color: '#FF3300',
        position: [originEnu.Longitude, originEnu.Latitude],
        course: data?.Origin?.Course,
      },
    ];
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
      let image = await this.image.get();
      image.clear();
      let point = await this.point.get();
      point.clear();
      map.destroy();
      this.map.clear();
    });
  }
}
