import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MobileDevice } from '../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { EnumNameValue } from '../../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { Language } from '../../../../../../../common/tools/language-tool/language';

/** 单条执行情况的详情：基本信息 + 途径点抵达情况 */
@Component({
  selector: 'ias-system-task-inspection-execution-info',
  imports: [CommonModule],
  templateUrl: './system-task-inspection-execution-info.component.html',
  styleUrl: './system-task-inspection-execution-info.component.less',
})
export class SystemTaskInspectionExecutionInfoComponent {
  @Input() data?: InspectionTaskExecution;
  /** 任务状态枚举 */
  @Input() states: EnumNameValue<number>[] = [];
  /** 途径点状态枚举 */
  @Input() posestates: EnumNameValue<number>[] = [];
  /** 设备列表，用 Id 换成名称 */
  @Input() devices: MobileDevice[] = [];

  Language = Language;

  get device(): string {
    let id = this.data?.MobileDeviceId;
    if (!id) {
      return '-';
    }
    let device = this.devices.find((x) => x.Id === id);
    return device?.Name ?? id;
  }

  state(value?: number) {
    let item = this.states.find((x) => x.Value === value);
    return item?.Name ?? (value ?? '');
  }

  posestate(value?: number) {
    let item = this.posestates.find((x) => x.Value === value);
    return item?.Name ?? (value ?? '');
  }
}
