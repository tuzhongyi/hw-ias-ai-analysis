import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Costmap2D } from '../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import {
  Costmap2DMapPoint,
  Costmap2DMapPointInfo,
} from './costmap.model';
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
  /** 把镜头移到这个经纬度（保持缩放） */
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
  /** 一张图渲染完成（成功或失败都会发） */
  @Output() loaded = new EventEmitter<void>();
  /** 地图视野变化（拖动 / 缩放后），参数是中心点和缩放 */
  @Output() viewchange = new EventEmitter<{
    center: [number, number];
    zoom: number;
  }>();
}
