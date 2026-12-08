import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { Costmap2D } from '../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { IASMapCityBusiness } from '../../map/business/ias-map-city.business';
import {
  Costmap2DMapPoint,
  Costmap2DMapPointInfo,
} from '../costmap.model';
import { CostmapMapAMapController } from './controller/costmap-map-amap.controller';

@Component({
  selector: 'ias-costmap-map',
  imports: [CommonModule],
  templateUrl: './costmap-map.component.html',
  styleUrl: './costmap-map.component.less',
  providers: [CostmapMapAMapController],
})
export class CostmapMapComponent
  implements OnChanges, OnInit, OnDestroy
{
  /** 地图容器的 DOM id：列表页和详情页各有一张，不能重名 */
  @Input() container = 'costmap-map';
  /** 代价地图信息 */
  @Input() data?: Costmap2D;
  /** PGM 原始二进制，渲染图片直接用，不再转 base64 */
  @Input() binary?: ArrayBuffer;
  /** 外部阶段（比如取 PGM 二进制）是否在加载 */
  @Input() loading = false;
  /** 起点：寻址从这里开始，同时在地图上标出来 */
  @Input() point?: Costmap2DMapPoint;
  /** 叠加在地图上的点位（比如途径点） */
  @Input() points: Costmap2DMapPoint[] = [];
  /** 编辑态：开着时点地图会在点击位置加终点 marker */
  @Input() editable = false;
  /** 寻址开关：开着时点地图还会从起点画一条路径到点击位置 */
  @Input() routeable = false;
  /** 是否允许拖动图钉（途径点） */
  @Input() draggable = false;
  /** 初始视野（中心点 + 缩放）：传了就不再按图片自适应 */
  @Input() viewport?: { center: [number, number]; zoom: number };
  /** 未知区域（中间灰度）的显示比例：0 = 全透明，1 = 按灰度显示 */
  @Input() gray = 0;
  /** 点位悬停信息窗的内容生成器：返回内容才弹窗（比如只给带 data 的点位配） */
  @Input() pointinfo?: (
    point: Costmap2DMapPoint,
  ) => Costmap2DMapPointInfo | undefined;
  /** 把镜头移到这个经纬度（保持缩放）：换新数组就移动一次 */
  @Input() center?: [number, number];
  /** 地图被点击，参数是 [经度, 纬度] */
  @Output() mapclick = new EventEmitter<[number, number]>();
  /** 图钉被点击，参数是画它的那个点位 */
  @Output() pointclick = new EventEmitter<Costmap2DMapPoint>();
  /** 图钉被拖动，参数是点位和新经纬度 */
  @Output() pointdrag = new EventEmitter<{
    point: Costmap2DMapPoint;
    position: [number, number];
  }>();
  /** 拖动过程中，参数是点位和当前经纬度（实时调整用） */
  @Output() pointdragmove = new EventEmitter<{
    point: Costmap2DMapPoint;
    position: [number, number];
  }>();
  /** 拖动途径点箭头，参数是点位和新朝向（度） */
  @Output() pointrotate = new EventEmitter<{
    point: Costmap2DMapPoint;
    course: number;
  }>();
  /** 地图视野变化（拖动 / 缩放后），参数是中心点和缩放 */
  @Output() viewchange = new EventEmitter<{
    center: [number, number];
    zoom: number;
  }>();
  /** 一张图渲染完（成功或失败都会发），调用方可以据此收掉自己的 loading */
  @Output() loaded = new EventEmitter<void>();

  /** 自己渲染 PGM（解码、画布、定视野）的阶段 */
  rendering = false;

  constructor(
    private controller: CostmapMapAMapController,
    private city: IASMapCityBusiness,
  ) {}

  /** 取数据和渲染，任意一个没完就转圈 */
  get busy() {
    return this.loading || this.rendering;
  }

  ngOnInit(): void {
    this.controller.click = (position) => this.mapclick.emit(position);
    this.controller.pointclick = (point) => this.pointclick.emit(point);
    this.controller.pointdrag = (point, position) =>
      this.pointdrag.emit({ point, position });
    this.controller.pointdragmove = (point, position) =>
      this.pointdragmove.emit({ point, position });
    this.controller.pointrotate = (point, course) =>
      this.pointrotate.emit({ point, course });
    this.controller.viewchange = (view) => this.viewchange.emit(view);
    this.controller.editable = this.editable;
    this.controller.routeable = this.routeable;
    this.controller.draggable = this.draggable;
    this.controller.view = this.viewport;
    this.controller.gray = this.gray;
    this.controller.pointinfo = this.pointinfo;
    this.controller.init(this.container);
    this.city.fallback().then(({ division, locator }) => {
      this.controller.city(division, locator);
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editable']) {
      this.controller.editable = this.editable;
    }
    if (changes['routeable']) {
      this.controller.routeable = this.routeable;
    }
    if (changes['draggable']) {
      this.controller.draggable = this.draggable;
    }
    if (changes['viewport']) {
      this.controller.view = this.viewport;
    }
    if (changes['pointinfo']) {
      this.controller.pointinfo = this.pointinfo;
    }
    // 指定了镜头中心就移过去（换新数组才会触发）
    if (changes['center'] && this.center) {
      this.controller.moveto(this.center);
    }
    // 灰度比例只影响图片像素，重新出一次图即可
    if (changes['gray']) {
      this.controller.gray = this.gray;
      if (this.data && this.binary) {
        this.rendering = true;
        this.controller
          .load(this.data, this.binary, this.point, this.points)
          .catch(() => undefined)
          .finally(() => {
            this.rendering = false;
          });
      }
    }

    if (changes['data'] || changes['binary']) {
      // 只有 data 变了（点位、二进制都没变）：当作「只调整图片摆放」，
      // 不动视野也不重建点位 —— 拖动圆点手柄实时调整时走这条路
      if (
        changes['data'] &&
        !changes['binary'] &&
        !changes['point'] &&
        !changes['points']
      ) {
        this.controller.place(this.data);
        return;
      }
      this.rendering = true;
      this.controller
        .load(this.data, this.binary, this.point, this.points)
        .catch(() => undefined)
        .finally(() => {
          this.rendering = false;
          this.loaded.emit();
        });
    } else if (changes['point'] || changes['points']) {
      this.controller.update(this.point, this.points);
    }
  }

  ngOnDestroy(): void {
    this.controller.destroy();
  }
}
