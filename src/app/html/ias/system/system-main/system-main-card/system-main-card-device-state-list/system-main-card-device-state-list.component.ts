import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';

/** 设备状态列表：序号 / 设备名称 / 状态，无表头 */
@Component({
  selector: 'ias-system-main-card-device-state-list',
  imports: [CommonModule],
  templateUrl: './system-main-card-device-state-list.component.html',
  styleUrl: './system-main-card-device-state-list.component.less',
})
export class SystemMainCardDeviceStateListComponent {
  @Input() datas: MobileDevice[] = [];

  @Input() selected?: MobileDevice;
  @Output() selectedChange = new EventEmitter<MobileDevice>();

  /** 点击设备：地图定位到该设备位置 */
  @Output() position = new EventEmitter<MobileDevice>();

  widths = ['56px', 'auto', '80px'];

  on = {
    select: (item: MobileDevice) => {
      this.selected = item;
      this.selectedChange.emit(item);
      this.position.emit(item);
    },
  };
}
