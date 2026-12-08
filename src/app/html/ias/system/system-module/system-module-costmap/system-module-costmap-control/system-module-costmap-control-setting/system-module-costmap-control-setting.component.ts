import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TextSpaceBetweenDirective } from '../../../../../../../common/directives/text-space-between/text-space-between.directive';

/** 按键设置：左右快捷键互换、发送方式 */
@Component({
  selector: 'ias-system-module-costmap-control-setting',
  imports: [CommonModule, FormsModule, TextSpaceBetweenDirective],
  templateUrl: './system-module-costmap-control-setting.component.html',
  styleUrl: './system-module-costmap-control-setting.component.less',
})
export class SystemModuleCostmapControlSettingComponent {
  /** 左右快捷键互换（WASD ↔ 方向键） */
  @Input() swap = false;
  @Output() swapChange = new EventEmitter<boolean>();

  /** 单次发送：按一下发一次；关掉就是按住连发 */
  @Input() singleshot = false;
  @Output() singleshotChange = new EventEmitter<boolean>();
}
