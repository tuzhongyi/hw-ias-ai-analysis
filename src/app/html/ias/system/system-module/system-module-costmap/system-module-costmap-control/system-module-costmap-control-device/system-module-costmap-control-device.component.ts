import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MobileDevice } from '../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';

/** 设备选择：代价地图绑定的执行设备 */
@Component({
  selector: 'ias-system-module-costmap-control-device',
  imports: [CommonModule, FormsModule],
  templateUrl: './system-module-costmap-control-device.component.html',
  styleUrl: './system-module-costmap-control-device.component.less',
})
export class SystemModuleCostmapControlDeviceComponent {
  /** 可选的执行设备 */
  @Input() devices: MobileDevice[] = [];
  /** 当前选中的设备 */
  @Input() deviceid?: string;
  /** 换设备 */
  @Output() deviceidChange = new EventEmitter<string>();

  on = {
    device: (id: string) => {
      this.deviceidChange.emit(id);
    },
  };
}
