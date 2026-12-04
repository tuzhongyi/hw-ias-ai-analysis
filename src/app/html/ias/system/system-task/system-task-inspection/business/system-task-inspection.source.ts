import { Injectable } from '@angular/core';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { EnumNameValue } from '../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { Manager } from '../../../../../../common/data-core/requests/managers/manager';
import { ArmRos2RequestService } from '../../../../../../common/data-core/requests/services/ros2/ros2.service';
import { ArmSystemRequestService } from '../../../../../../common/data-core/requests/services/system/system.service';

@Injectable()
export class SystemTaskInspectionSource {
  /** 任务类型选项 */
  types: EnumNameValue<number>[] = [];
  /** 途径点行为类型选项 */
  actions: EnumNameValue<number>[] = [];
  /** 任务状态选项（执行情况用） */
  states: EnumNameValue<number>[] = [];
  /** 途径点状态选项（执行情况用） */
  posestates: EnumNameValue<number>[] = [];
  /** 可选的执行设备 */
  devices: MobileDevice[] = [];

  constructor(
    private manager: Manager,
    system: ArmSystemRequestService,

    ros2: ArmRos2RequestService,
  ) {
    this.service = { system, ros2 };
    this.init();
  }

  private service: {
    system: ArmSystemRequestService;
    ros2: ArmRos2RequestService;
  };

  private init() {
    this.manager.source.ros2.inspection.task.InspectionTaskTypes.get().then(
      (x) => {
        this.types = x;
      },
    );
    this.manager.source.ros2.inspection.task.PoseActionTypes.get().then((x) => {
      this.actions = x;
    });
    this.manager.source.ros2.inspection.task.InspectionTaskStates.get().then(
      (x) => {
        this.states = x;
      },
    );
    this.manager.source.ros2.inspection.task.InspectionTaskPoseState.get().then(
      (x) => {
        this.posestates = x;
      },
    );
    this.service.system.mobile.device.all().then((x) => {
      this.devices = x;
    });
  }
}
