import { Injectable } from '@angular/core';
import { EnumNameValue } from '../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Manager } from '../../../../../../common/data-core/requests/managers/manager';
import { ArmSystemRequestService } from '../../../../../../common/data-core/requests/services/system/system.service';

@Injectable()
export class SystemModuleCostmapSource {
  modes: EnumNameValue<number>[] = [];
  strategies: EnumNameValue<number>[] = [];
  /** 设备多选用的列表 */
  devices: MobileDevice[] = [];

  constructor(
    private manager: Manager,
    private service: ArmSystemRequestService,
  ) {
    this.init();
  }

  private init() {
    this.manager.source.ros2.costmap.CostmapModes.get().then((x) => {
      this.modes = x;
    });
    this.manager.source.ros2.costmap.NavStrategies.get().then((x) => {
      this.strategies = x;
    });
    this.service.mobile.device.all().then((x) => {
      this.devices = x;
    });
  }
}
