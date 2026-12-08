import { Injectable } from '@angular/core';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { GetInspectionTaskExecutionsParams } from '../../../../../../../common/data-core/requests/services/ros2/inspection-task/ros2-inspection-task.params';
import { ArmRos2RequestService } from '../../../../../../../common/data-core/requests/services/ros2/ros2.service';
import { ServiceTool } from '../../../../../../../common/tools/service-tool/service.tool';

/** 执行记录表格自己的取数：某个任务某一天的执行记录 */
@Injectable()
export class SystemTaskInspectionExecutionTableBusiness {
  constructor(private service: ArmRos2RequestService) {}

  executions(taskId: string, date: Date): Promise<InspectionTaskExecution[]> {
    let begin = new Date(date);
    begin.setHours(0, 0, 0, 0);
    let end = new Date(date);
    end.setHours(23, 59, 59, 999);

    let params = new GetInspectionTaskExecutionsParams();
    params.TaskId = taskId;
    params.BeginTime = begin;
    params.EndTime = end;
    return ServiceTool.all(
      (p) => this.service.inspection.task.execution.list(p),
      params,
    );
  }
}
