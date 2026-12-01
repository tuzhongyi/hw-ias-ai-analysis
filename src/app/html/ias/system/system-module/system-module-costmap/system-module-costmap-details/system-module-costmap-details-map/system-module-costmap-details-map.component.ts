import { Component, Input } from '@angular/core';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { CostmapComponent } from '../../../../../share/costmap/costmap.component';

/** 详情页里的地图：和列表页那张是同一个组件，只是换个容器 id */
@Component({
  selector: 'ias-system-module-costmap-details-map',
  imports: [CostmapComponent],
  templateUrl: './system-module-costmap-details-map.component.html',
  styleUrl: './system-module-costmap-details-map.component.less',
})
export class SystemModuleCostmapDetailsMapComponent {
  @Input() data?: Costmap2D;
  /** PGM 二进制 */
  @Input() binary?: ArrayBuffer;
}
