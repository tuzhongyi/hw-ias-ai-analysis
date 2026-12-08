import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * 画中画卡片：标题 + 跟随 / 切换按钮 + 16:9 画面占位。
 * 视频 / 地图本身还是控制页的同一个实例，用定位盖在卡片体上
 */
@Component({
  selector: 'ias-system-module-costmap-control-pip',
  imports: [CommonModule],
  templateUrl: './system-module-costmap-control-pip.component.html',
  styleUrl: './system-module-costmap-control-pip.component.less',
})
export class SystemModuleCostmapControlPipComponent {
  /** 卡片标题：地图位置 / 视频预览 */
  @Input() title = '';
  /** 跟随设备开着：按钮高亮 */
  @Input() follow = false;
  /** 画中画里是视频：盖上透明点击层，点一下切换 */
  @Input() clickable = false;

  /** 跟随开关变化 */
  @Output() followChange = new EventEmitter<boolean>();
  /** 切换视频 / 地图 */
  @Output() swap = new EventEmitter<void>();

  on = {
    follow: () => {
      this.followChange.emit(!this.follow);
    },
    swap: () => {
      this.swap.emit();
    },
  };
}
