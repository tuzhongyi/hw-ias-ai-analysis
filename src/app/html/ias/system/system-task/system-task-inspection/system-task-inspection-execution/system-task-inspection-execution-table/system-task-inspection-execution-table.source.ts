import { Injectable } from '@angular/core';
import { EnumNameValue } from '../../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { Manager } from '../../../../../../../common/data-core/requests/managers/manager';

/** 执行记录表格要的枚举（任务状态） */
@Injectable()
export class SystemTaskInspectionExecutionTableSource {
  /** 任务状态 */
  states: EnumNameValue<number>[] = [];

  constructor(private manager: Manager) {
    this.init();
  }

  private init() {
    this.manager.source.ros2.inspection.task.InspectionTaskStates.get().then(
      (x) => {
        this.states = x;
      },
    );
  }
}
