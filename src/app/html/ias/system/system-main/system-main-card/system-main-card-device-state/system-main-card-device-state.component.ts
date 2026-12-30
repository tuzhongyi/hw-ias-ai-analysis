import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Language } from '../../../../../../common/tools/language-tool/language';
import { SystemMainCardContainerComponent } from '../system-main-card-container/system-main-card-container.component';
import { SystemMainCardDeviceStateListComponent } from '../system-main-card-device-state-list/system-main-card-device-state-list.component';
import { SystemMainCardDeviceStateOverviewComponent } from '../system-main-card-device-state-overview/system-main-card-device-state-overview.component';

@Component({
  selector: 'ias-system-main-card-device-state',
  imports: [
    CommonModule,
    FormsModule,
    SystemMainCardContainerComponent,
    SystemMainCardDeviceStateListComponent,
    SystemMainCardDeviceStateOverviewComponent,
  ],
  templateUrl: './system-main-card-device-state.component.html',
  styleUrl: './system-main-card-device-state.component.less',
})
export class SystemMainCardDeviceStateComponent {
  /**
   * 地图上那批设备（DeviceType = 1，见 SystemMainManagerDeviceBusiness）。
   * 卡片不再自己扫一遍全量设备：点「在线 / 离线」框出来的是地图这批标记，
   * 各扫各的会出现「卡片上 5 台离线、地图上只框出 3 台」
   */
  @Input() devices: MobileDevice[] = [];
  /** 概览点「在线 / 离线」 */
  @Output() state = new EventEmitter<number>();
  /** 列表点某台设备 */
  @Output() position = new EventEmitter<MobileDevice>();

  title: string;

  /** 卡片内容：概览（在线 / 离线进度）或设备列表 */
  mode: 'overview' | 'list' = 'overview';

  constructor() {
    this.title = `${Language.DeviceName}状态`;
  }

  on = {
    state: (value: number) => {
      this.state.emit(value);
    },
    position: (device: MobileDevice) => {
      this.position.emit(device);
    },
  };
}
