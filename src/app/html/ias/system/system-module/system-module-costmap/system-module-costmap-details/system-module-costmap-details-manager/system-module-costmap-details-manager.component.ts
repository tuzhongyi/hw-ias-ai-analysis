import { CommonModule } from '@angular/common';
import {
  Component,
  DoCheck,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Costmap2DEnuOrigin } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-enu-origin.model';
import { Costmap2DPoint } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { GeoTool } from '../../../../../../../common/tools/geo-tool/geo.tool';
import { Costmap2DMapPoint } from '../../../../../share/costmap/costmap.model';
import { CostmapBusiness } from '../../../../../share/costmap/costmap.business';
import { SystemModuleCostmapDetailsInfoComponent } from '../system-module-costmap-details-info/system-module-costmap-details-info.component';
import { SystemModuleCostmapDetailsMapComponent } from '../system-module-costmap-details-map/system-module-costmap-details-map.component';

/** 旋转手柄的鼠标指针：白色圆弧箭头，热点在中心 */
const ROTATE_CURSOR = (() => {
  let svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>` +
    `<path d='M18.5 12a6.5 6.5 0 1 1-1.9-4.6' fill='none' stroke='%23000' stroke-width='4' stroke-linecap='round'/>` +
    `<path d='M18.5 12a6.5 6.5 0 1 1-1.9-4.6' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round'/>` +
    `<path d='M15.6 3.2l4.6 2.9-4.2 3.2z' fill='%23fff' stroke='%23000' stroke-width='1'/>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 12 12, crosshair`;
})();

@Component({
  selector: 'ias-system-module-costmap-details-manager',
  imports: [
    CommonModule,
    FormsModule,
    SystemModuleCostmapDetailsInfoComponent,
    SystemModuleCostmapDetailsMapComponent,
  ],
  templateUrl: './system-module-costmap-details-manager.component.html',
  styleUrl: './system-module-costmap-details-manager.component.less',

})
export class SystemModuleCostmapDetailsManagerComponent
  implements OnInit, DoCheck
{
  /** 代价地图：新建时是本地转换出来的，编辑时是列表里的那条 */
  @Input() data?: Costmap2D;
  /** 新建时提交的 PGM 原始二进制 */
  @Input() binary?: ArrayBuffer;
  /** true 走创建，false 走修改 */
  @Input() creating = false;
  /** 是否允许拖拽 / 旋转 / 缩放来摆放图片（本地无 geo.json 新建、编辑已有地图时都要） */
  @Input() adjustable = false;
  /** 打开时沿用的视野：管理页地图的中心点 + 缩放 */
  @Input() viewport?: { center: [number, number]; zoom: number };
  @Output() ok = new EventEmitter<Costmap2D>();
  @Output() cancel = new EventEmitter<void>();

  constructor(
    private business: CostmapBusiness,
    private toastr: ToastrService,
  ) {}

  /** 改的是副本，取消时不会污染外面那条 */
  model = new Costmap2D();
  /** 给地图用的 PGM 二进制；新建时直接用外部传进来的，编辑时单独取一次 */
  view?: ArrayBuffer;
  /** 给地图的数据副本：调整摆放位置后换新对象，地图才会重新加载 */
  mapdata?: Costmap2D;
  /** 摆放图片用的手柄：中心（移动）、右下角（缩放）、右上角（旋转） */
  locate: Costmap2DMapPoint[] = [];
  private locatecenter?: Costmap2DMapPoint;
  private locatescale?: Costmap2DMapPoint;
  private locaterotate?: Costmap2DMapPoint;
  /** PGM 原始尺寸（像素），缩放按它换算 */
  private base = { width: 0, height: 0 };
  /** 未知区域（灰度）的显示比例：0 = 全透明（默认），1 = 按灰度显示 */
  gray = 0;

  async ngOnInit() {
    if (!this.data) {
      return;
    }
    this.model = Object.assign(new Costmap2D(), this.data);
    // 点位对象单独拷一份，免得调图时改到列表里那份（取消后管理页数据被污染）
    this.model.Origin = Object.assign(
      new Costmap2DPoint(),
      this.data.Origin ?? {},
    );
    this.model.BirthPoint = Object.assign(
      new Costmap2DPoint(),
      this.data.BirthPoint ?? {},
    );
    this.model.OriginEnu = Object.assign(
      new Costmap2DEnuOrigin(),
      this.data.OriginEnu ?? {},
    );
    if (!this.creating) {
      // 列表里来的 OriginEnu（设备坐标）是服务端的 WGS84，由 @Transform 转成内存用的 GCJ02；
      // 本地加载出来的已经是 GCJ02，不能再转一次
      this.business.localize(this.model);
    }
    this.base = {
      width: this.model.Width ?? 0,
      height: this.model.Height ?? 0,
    };

    this.refresh();

    if (this.creating) {
      // 本地加载时二进制就在手上
      this.view = this.binary;
      return;
    }

    // 列表里只有信息，没有图片；地图直接吃 PGM 二进制，单独取一次
    try {
      this.view = await this.business.binary(this.data.Id);
    } catch (e) {
      console.error('[costmap] 代价地图图片加载失败', e);
    }
  }

  /** 属性有没有被表单改过：改了就把新数值同步给地图 */
  private _snapshot?: string;

  ngDoCheck(): void {
    let snapshot = this.snapshot();
    if (this._snapshot === undefined) {
      this._snapshot = snapshot;
      return;
    }
    if (snapshot !== this._snapshot) {
      this._snapshot = snapshot;
      // 改属性只重摆图片、同步手柄位置，不重建点位，镜头也不动
      this.refresh(false);
    }
  }

  private snapshot(): string {
    let m = this.model;
    let b = m.BirthPoint;
    let o = m.Origin;
    let e = m.OriginEnu;
    return [
      b?.X, b?.Y, b?.Z, b?.Course,
      o?.X, o?.Y, o?.Z, o?.Course,
      e?.Longitude, e?.Latitude, e?.Altitude, e?.YawDeg,
      m.Width, m.Height, m.Resolution, m.Negate,
    ].join('|');
  }

  /**
   * 刷新地图数据副本和手柄（换对象引用，地图才会重新加载）。
   * dots = false 时只更新图片摆放、保留现有点位 —— 拖动过程中用，避免重建正在拖的点
   */
  private refresh(dots = true) {
    let data = Object.assign(new Costmap2D(), this.model);
    data.BirthPoint = Object.assign(
      new Costmap2DPoint(),
      this.model.BirthPoint ?? {},
    );
    data.Origin = Object.assign(new Costmap2DPoint(), this.model.Origin ?? {});
    data.OriginEnu = Object.assign(
      new Costmap2DEnuOrigin(),
      this.model.OriginEnu ?? {},
    );
    this.mapdata = data;
    this._snapshot = this.snapshot();

    if (!dots) {
      this.movehandles();
      return;
    }

    this.locate = [];
    this.locatecenter = undefined;
    this.locatescale = undefined;
    this.locaterotate = undefined;
    if (!this.adjustable) {
      return;
    }

    let width = data.Width ?? 0;
    let height = data.Height ?? 0;

    // 中心圆点：拖动整张图
    this.locatecenter = this.marker(
      data,
      width / 2,
      height / 2,
      '#00E5FF',
      'move',
    );
    // 右下角：缩放
    this.locatescale = this.marker(data, width, height, '#00E5FF', 'nwse-resize');
    // 右上角：旋转
    this.locaterotate = this.marker(data, width, 0, '#FFA000', ROTATE_CURSOR);

    this.locate = [
      this.locatecenter,
      this.locatescale,
      this.locaterotate,
    ].filter((x): x is Costmap2DMapPoint => !!x);
  }

  /** 拖动过程中：其它手柄跟着图片一起动（正在拖的那个交给鼠标） */
  private movehandles() {
    let data = this.mapdata;
    if (!data || !this.adjustable) {
      return;
    }
    let width = data.Width ?? 0;
    let height = data.Height ?? 0;
    this.placehandle(this.locatecenter, data, width / 2, height / 2);
    this.placehandle(this.locatescale, data, width, height);
    this.placehandle(this.locaterotate, data, width, 0);
  }

  private placehandle(
    point: Costmap2DMapPoint | undefined,
    data: Costmap2D,
    col: number,
    row: number,
  ) {
    if (!point || point.dragging) {
      return;
    }
    let world = GeoTool.costmap.world(data, col, row);
    let position = world
      ? GeoTool.costmap.toGeo(data, world.x, world.y)
      : undefined;
    if (position) {
      point.position = position;
    }
  }

  /** 像素行列 → 经纬度，生成圆点手柄 */
  private marker(
    data: Costmap2D,
    col: number,
    row: number,
    color: string,
    cursor: string,
  ): Costmap2DMapPoint | undefined {
    let world = GeoTool.costmap.world(data, col, row);
    let position = world
      ? GeoTool.costmap.toGeo(data, world.x, world.y)
      : undefined;
    if (!position) {
      return undefined;
    }
    return {
      name: '',
      color: color,
      position: position,
      dot: true,
      unconstrained: true,
      cursor: cursor,
    };
  }

  /** 图片尺寸（像素 / 米） */
  private sizepx() {
    let res = this.model.Resolution > 0 ? this.model.Resolution : 0.05;
    let w = this.model.Width ?? 0;
    let h = this.model.Height ?? 0;
    return { w, h, res, wm: w * res, hm: h * res };
  }

  /** 调整出来的数值收一下，别让表单里出现一长串小数 */
  private round(value: number, digits: number) {
    let base = Math.pow(10, digits);
    return Math.round(value * base) / base;
  }

  /** 图片中心的本地坐标（米，相对左下角） */
  private centerworld(): { x: number; y: number } | undefined {
    let width = this.model.Width ?? 0;
    let height = this.model.Height ?? 0;
    return GeoTool.costmap.world(this.model, width / 2, height / 2);
  }

  /** 拿到可写的 Origin（图片左下角的经纬度，调图改的就是它） */
  private ensureorigin(): Costmap2DPoint {
    this.model.Origin = Object.assign(
      new Costmap2DPoint(),
      this.model.Origin ?? {},
    );
    return this.model.Origin;
  }

  /** 图上方向（+Y）的航向 = Origin.Course */
  private heading(): number {
    return this.normalize(this.model.Origin?.Course ?? 0);
  }

  private normalize(value: number) {
    return ((value % 360) + 360) % 360;
  }

  /** 把图片左下角按本地向量 (dx, dy) 平移（米 → 经纬度） */
  private translate(dx: number, dy: number) {
    let distance = Math.hypot(dx, dy);
    if (distance == 0) {
      return;
    }
    let origin = this.ensureorigin();
    let bearing = this.normalize(
      this.heading() + (Math.atan2(dx, dy) * 180) / Math.PI,
    );
    let position = GeoTool.point.position(
      [origin.X, origin.Y],
      bearing,
      distance,
    );
    origin.X = this.round(position[0], 7);
    origin.Y = this.round(position[1], 7);
  }

  /**
   * 调图后设备坐标跟着算：OriginEnu = Origin − BirthPoint
   * （BirthPoint 是图片左下角相对设备的偏移，按图上方向旋转到东/北后分轴换算）
   */
  private couple() {
    let origin = this.model.Origin;
    let birth = this.model.BirthPoint;
    if (!origin || !birth) {
      return;
    }
    if (!this.model.OriginEnu) {
      this.model.OriginEnu = new Costmap2DEnuOrigin();
    }
    let enu = this.model.OriginEnu;
    let rad = (this.heading() * Math.PI) / 180;
    let x = birth.X ?? 0;
    let y = birth.Y ?? 0;
    // 图上 (x 向右, y 向上) → 东、北
    let east = x * Math.cos(rad) + y * Math.sin(rad);
    let north = -x * Math.sin(rad) + y * Math.cos(rad);
    let lat = (origin.Y * Math.PI) / 180;
    enu.Longitude = origin.X - east / (111320 * Math.cos(lat));
    enu.Latitude = origin.Y - north / 110540;
  }

  on = {
    ok: () => {
      let name = this.model.Name?.trim();
      if (!name) {
        this.toastr.warning('请输入名称');
        return;
      }
      this.model.Name = name;

      // 至少绑定一个设备，否则远程控制 / 任务下发都没有可执行对象
      if (!this.model.MobileDeviceIds?.length) {
        this.toastr.warning('请至少选择一个设备');
        return;
      }

      let promise: Promise<Costmap2D>;
      if (this.creating) {
        if (!this.binary) {
          this.toastr.error('缺少 PGM 数据，请重新加载');
          return;
        }
        promise = this.business.create(this.model, this.binary);
      } else {
        promise = this.business.update(this.model);
      }

      promise
        .then((x) => {
          this.toastr.success(this.creating ? '创建成功' : '保存成功');
          this.ok.emit(x);
        })
        .catch((e) => {
          console.error('[costmap] 代价地图保存失败', e);
          this.toastr.error(this.creating ? '创建失败' : '保存失败');
        });
    },
    cancel: () => {
      this.cancel.emit();
    },
    /** 调整灰度：0% 时未知区域全透明，100% 时按灰度显示 */
    gray: (e: Event) => {
      let value = (e.target as HTMLInputElement).valueAsNumber;
      this.gray = Math.max(0, Math.min(1, value / 100));
    },
    /** 拖动过程中：三个手柄都实时生效 */
    locatedragging: (event: {
      point: Costmap2DMapPoint;
      position: [number, number];
    }) => {
      event.point.dragging = true;
      if (this.locatecenter && event.point === this.locatecenter) {
        this.move(event.position);
        return;
      }
      if (this.locatescale && event.point === this.locatescale) {
        this.scale(event.position);
        return;
      }
      if (this.locaterotate && event.point === this.locaterotate) {
        this.rotate(event.position);
      }
    },
    /** 拖动圆点手柄（松手）：中心移动、右下角缩放、右上角旋转 */
    locatechanged: (event: {
      point: Costmap2DMapPoint;
      position: [number, number];
    }) => {
      event.point.dragging = false;
      if (this.locatecenter && event.point === this.locatecenter) {
        this.move(event.position);
        return;
      }
      if (this.locatescale && event.point === this.locatescale) {
        this.scale(event.position);
        return;
      }
      if (this.locaterotate && event.point === this.locaterotate) {
        this.rotate(event.position);
      }
    },
  };

  /**
   * 拖中心点：整张图跟着指针平移。
   * 图片按 Origin（左下角经纬度）定位，所以把左下角按本地偏移量挪过去；
   * BirthPoint 不动，设备坐标 OriginEnu 跟着重算
   */
  private move(position: [number, number]) {
    let pointer = GeoTool.costmap.toLocal(this.model, position);
    let center = this.centerworld();
    if (!pointer || !center) {
      return;
    }
    this.translate(pointer.x - center.x, pointer.y - center.y);
    this.couple();
    // 只重摆图片和手柄，不重建点位 —— 地图不会重新 fit，镜头不动
    this.refresh(false);
  }

  /** 拖右下角：图片中心不动，等比缩放（改宽高像素，再把左下角反向挪一下） */
  private scale(position: [number, number]) {
    let pointer = GeoTool.costmap.toLocal(this.model, position);
    let center = this.centerworld();
    if (!pointer || !center) {
      return;
    }
    let size = this.sizepx();
    let basem = Math.hypot(this.base.width / 2, this.base.height / 2);
    if (size.res <= 0 || basem <= 0) {
      return;
    }
    let radius = Math.hypot(pointer.x - center.x, pointer.y - center.y) / size.res;
    let value = Math.max(0.2, Math.min(5, radius / basem));

    let width = Math.round(this.base.width * value);
    let height = Math.round(this.base.height * value);

    // 宽高变了，左下角不动的话中心会挪；把左下角反向挪一半，中心就不动
    this.translate(
      ((size.w - width) / 2) * size.res,
      ((size.h - height) / 2) * size.res,
    );
    this.model.Width = width;
    this.model.Height = height;
    this.couple();
    this.refresh(false);
  }

  /**
   * 拖右上角：图片中心不动、大小不变，只旋转。
   * 旋转改的是 Origin.Course（PGM 偏航），地图 +X 航向 OriginEnu.YawDeg 跟着同步；
   * 旋转量按 GPS 里「角点、指针各自相对中心的方位差」算，
   * 连续拖动每一帧都按实际效果修正，不会越转越多。
   * 转完再把左下角放到「中心 + 新方向的半对角线反向」上，中心就不动
   */
  private rotate(position: [number, number]) {
    let center = this.centerworld();
    let size = this.sizepx();
    if (!center || size.w <= 0 || size.h <= 0) {
      return;
    }
    let corner = GeoTool.costmap.world(this.model, size.w, 0);
    let centerGeo = GeoTool.costmap.toGeo(this.model, center.x, center.y);
    let cornerGeo = corner
      ? GeoTool.costmap.toGeo(this.model, corner.x, corner.y)
      : undefined;
    if (!centerGeo || !cornerGeo) {
      return;
    }

    let from = GeoTool.point.direction(centerGeo, cornerGeo);
    let to = GeoTool.point.direction(centerGeo, position);
    // 需要顺时针转过的角度，取 -180 ~ 180
    let delta = ((to - from + 540) % 360) - 180;
    if (Math.abs(delta) < 0.01) {
      return;
    }

    let origin = this.ensureorigin();
    let course = this.normalize((origin.Course ?? 0) + delta);
    origin.Course = this.round(course, 1);

    // 地图 +X 的航向 = 图上方向 + 90，跟着同步
    if (!this.model.OriginEnu) {
      this.model.OriginEnu = new Costmap2DEnuOrigin();
    }
    this.model.OriginEnu.YawDeg = this.round(this.normalize(course + 90), 1);

    // 中心不动：左下角放到「中心 + 新方向的半对角线反向」
    let bearing = this.normalize(
      course + (Math.atan2(size.wm / 2, size.hm / 2) * 180) / Math.PI + 180,
    );
    let distance = Math.hypot(size.wm / 2, size.hm / 2);
    let next = GeoTool.point.position(centerGeo, bearing, distance);

    origin.X = this.round(next[0], 7);
    origin.Y = this.round(next[1], 7);
    this.couple();
    this.refresh(false);
  }
}
