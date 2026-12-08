import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { Costmap2DMapPoint } from '../../../../../share/costmap/costmap.model';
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
  /** 允许拖拽点位手柄来摆放图片（本地新建 / 编辑已有地图时打开） */
  @Input() adjustable = false;
  /** 初始视野：沿用管理页地图的中心点和缩放 */
  @Input() viewport?: { center: [number, number]; zoom: number };
  /** 未知区域（灰度）的显示比例：0 = 全透明 */
  @Input() gray = 0;
  /** 摆放图片用的中心手柄 */
  @Input() locate: Costmap2DMapPoint[] = [];
  /** 手柄被拖动，参数是点位和新经纬度 */
  @Output() locateChange = new EventEmitter<{
    point: Costmap2DMapPoint;
    position: [number, number];
  }>();
  /** 拖动过程中，参数是点位和当前经纬度（实时调整用） */
  @Output() locateMove = new EventEmitter<{
    point: Costmap2DMapPoint;
    position: [number, number];
  }>();
}
