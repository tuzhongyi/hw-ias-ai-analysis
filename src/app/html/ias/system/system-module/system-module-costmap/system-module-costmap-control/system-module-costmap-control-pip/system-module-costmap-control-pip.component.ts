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
  /** 画中画里是视频（true）还是地图（false）：跟随按钮只在画中画是地图时显示 */
  @Input() clickable = false;
  /** 锁定：主画面全屏时是否显示画中画 */
  @Input() locked = false;
  /** 浮在主画面上（全屏 + 锁定）：卡片用毛玻璃背景 */
  @Input() glass = false;
  /** 主画面是否全屏：全屏且画中画显示时，锁定按钮变成关闭 */
  @Input() full = false;

  /** 跟随开关变化 */
  @Output() followChange = new EventEmitter<boolean>();
  /** 切换视频 / 地图 */
  @Output() swap = new EventEmitter<void>();
  /** 锁定开关变化 */
  @Output() lockedChange = new EventEmitter<boolean>();

  on = {
    follow: () => {
      this.followChange.emit(!this.follow);
    },
    lock: () => {
      this.lockedChange.emit(!this.locked);
    },
    swap: () => {
      this.swap.emit();
    },
  };
}
