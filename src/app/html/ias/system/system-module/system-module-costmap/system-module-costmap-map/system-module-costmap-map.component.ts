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
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { IASMapCityBusiness } from '../../../../share/map/business/ias-map-city.business';
import { SystemModuleCostmapMapAMapController } from './controller/system-module-costmap-map-amap.controller';

@Component({
  selector: 'ias-system-module-costmap-map',
  imports: [CommonModule],
  templateUrl: './system-module-costmap-map.component.html',
  styleUrl: './system-module-costmap-map.component.less',
  providers: [SystemModuleCostmapMapAMapController],
})
export class SystemModuleCostmapMapComponent
  implements OnChanges, OnInit, OnDestroy
{
  /** 地图容器的 DOM id：列表页和详情页各有一张，不能重名 */
  @Input() container = 'system-module-costmap-map';
  /** 代价地图信息：图片数据在 BinaryMD5 里 */
  @Input() data?: Costmap2D;
  /** 外部阶段（比如取 PGM 二进制）是否在加载 */
  @Input() loading = false;
  /** 一张图渲染完（成功或失败都会发），调用方可以据此收掉自己的 loading */
  @Output() loaded = new EventEmitter<void>();

  /** 自己渲染 PGM（解码、画布、定视野）的阶段 */
  rendering = false;

  constructor(
    private controller: SystemModuleCostmapMapAMapController,
    private city: IASMapCityBusiness,
  ) {}

  /** 取数据和渲染，任意一个没完就转圈 */
  get busy() {
    return this.loading || this.rendering;
  }

  ngOnInit(): void {
    this.controller.init(this.container);
    this.city.fallback().then(({ division, locator }) => {
      this.controller.city(division, locator);
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data']) {
      this.rendering = true;
      this.controller
        .load(this.data)
        .catch(() => undefined)
        .finally(() => {
          this.rendering = false;
          this.loaded.emit();
        });
    }
  }

  ngOnDestroy(): void {
    this.controller.destroy();
  }
}
