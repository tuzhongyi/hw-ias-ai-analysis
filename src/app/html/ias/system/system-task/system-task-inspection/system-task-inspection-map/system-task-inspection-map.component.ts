import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import {
  Costmap2DMapPoint,
  Costmap2DMapPointInfo,
} from '../../../../share/costmap/costmap.model';
import { CostmapComponent } from '../../../../share/costmap/costmap.component';

/**
 * 街面巡查的地图：包一层共享的代价地图组件，
 * 只暴露这个页面用到的数据和事件
 */
@Component({
  selector: 'ias-system-task-inspection-map',
  imports: [CommonModule, CostmapComponent],
  templateUrl: './system-task-inspection-map.component.html',
  styleUrl: './system-task-inspection-map.component.less',
})
export class SystemTaskInspectionMapComponent {
  /** 地图容器 id：页面和详情窗各有一张，不能重名 */
  @Input() container = 'system-task-inspection-map';
  /** 代价地图信息 */
  @Input() data?: Costmap2D;
  /** PGM 二进制，地图直接用它出图 */
  @Input() binary?: ArrayBuffer;
  /** 取数阶段是否在加载 */
  @Input() loading = false;
  /** 叠加在地图上的点位（途径点 marker） */
  @Input() points: Costmap2DMapPoint[] = [];
  /** 编辑态：开着时点地图会加终点 marker */
  @Input() editable = false;
  /** 寻址开关 */
  @Input() routeable = false;
  /** 是否允许拖动图钉（途径点） */
  @Input() draggable = false;
  /** 点位悬停信息窗的内容生成器（执行情况的途径点行为详情用） */
  @Input() pointinfo?: (
    point: Costmap2DMapPoint,
  ) => Costmap2DMapPointInfo | undefined;
  /** 地图被点击，参数是 [经度, 纬度] */
  @Output() mapclick = new EventEmitter<[number, number]>();
  /** 图钉被点击，参数是画它的那个点位 */
  @Output() pointclick = new EventEmitter<Costmap2DMapPoint>();
  /** 图钉被拖动，参数是点位和新经纬度 */
  @Output() pointdrag = new EventEmitter<{
    point: Costmap2DMapPoint;
    position: [number, number];
  }>();
  /** 拖动途径点箭头，参数是点位和新朝向（度） */
  @Output() pointrotate = new EventEmitter<{
    point: Costmap2DMapPoint;
    course: number;
  }>();
}
