import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { PathTool } from '../../../../../../common/tools/path-tool/path.tool';

/** 设备状态概览：在线 / 离线数量与占比 */
@Component({
  selector: 'ias-system-main-card-device-state-overview',
  imports: [CommonModule],
  templateUrl: './system-main-card-device-state-overview.component.html',
  styleUrl: './system-main-card-device-state-overview.component.less',
})
export class SystemMainCardDeviceStateOverviewComponent implements OnChanges {
  @Input() devices: MobileDevice[] = [];
  @Output() state = new EventEmitter<number>();

  constructor(private path: PathTool) {}

  get background() {
    return `url(${this.path.image.card.get().state})`;
  }

  /** 初值必须是 0：请求失败时不至于显示占位数 */
  value = {
    count: 0,
    online: 0,
    offline: 0,
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['devices']) {
      this.count();
    }
  }

  /**
   * 判定口径和地图点「在线 / 离线」时的筛选保持一致：
   * OnlineStatus 不是 0（含 undefined）都算离线
   */
  private count() {
    let devices = this.devices ?? [];
    let online = devices.filter((x) => x.OnlineStatus === 0).length;
    this.value.count = devices.length;
    this.value.online = online;
    this.value.offline = devices.length - online;
  }

  /** count 为 0 时不再算出 NaN% */
  get onlineWidth(): number {
    return this.value.count > 0
      ? (this.value.online / this.value.count) * 100
      : 0;
  }
  get offlineWidth(): number {
    return this.value.count > 0
      ? (this.value.offline / this.value.count) * 100
      : 0;
  }

  on = {
    state: (value: number) => {
      this.state.emit(value);
    },
  };
}
