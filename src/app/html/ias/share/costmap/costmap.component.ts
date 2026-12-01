import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Costmap2D } from '../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { Costmap2DMapPoint } from './costmap.model';
import { CostmapMapComponent } from './map/costmap-map.component';

/**
 * 代价地图展示组件（对外入口）：
 * 里面是地图内核 CostmapMapComponent，只暴露数据、起点、寻址开关和点击，
 * 系统模块和任务模块都用它，不用各自关心地图实现
 */
@Component({
  selector: 'ias-costmap',
  imports: [CommonModule, CostmapMapComponent],
  templateUrl: './costmap.component.html',
  styleUrl: './costmap.component.less',
})
export class CostmapComponent {
  /** 地图容器的 DOM id，同一页面有多张地图时要区分 */
  @Input() container = 'ias-costmap';
  /** 代价地图信息 */
  @Input() data?: Costmap2D;
  /** PGM 原始二进制，地图直接用它出图，不做 base64 中转 */
  @Input() binary?: ArrayBuffer;
  /** 取数阶段是否在加载 */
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
  /** 一张图渲染完成（成功或失败都会发） */
  @Output() loaded = new EventEmitter<void>();
}
