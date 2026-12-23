import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TextSpaceBetweenDirective } from '../../../../../../../common/directives/text-space-between/text-space-between.directive';

/** 控制参数：线速度 / 横移 / 角速度 */
@Component({
  selector: 'ias-system-module-costmap-control-speed',
  imports: [CommonModule, FormsModule, TextSpaceBetweenDirective],
  templateUrl: './system-module-costmap-control-speed.component.html',
  styleUrl: './system-module-costmap-control-speed.component.less',
})
export class SystemModuleCostmapControlSpeedComponent {
  /** 线速度（米/秒） */
  @Input() linear = 0.5;
  @Output() linearChange = new EventEmitter<number>();

  /** 横移速度（米/秒） */
  @Input() strafe = 0.3;
  @Output() strafeChange = new EventEmitter<number>();

  /** 角速度（弧度/秒） */
  @Input() angular = 0.8;
  @Output() angularChange = new EventEmitter<number>();
}
