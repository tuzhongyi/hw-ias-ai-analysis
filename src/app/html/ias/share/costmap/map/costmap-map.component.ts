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
import { Costmap2DMapPoint } from '../costmap.model';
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
  /** 地图被点击，参数是 [经度, 纬度] */
  @Output() mapclick = new EventEmitter<[number, number]>();
  /** 图钉被点击，参数是画它的那个点位 */
  @Output() pointclick = new EventEmitter<Costmap2DMapPoint>();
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
    this.controller.editable = this.editable;
    this.controller.routeable = this.routeable;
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

    if (changes['data'] || changes['binary']) {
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
