import { Injectable } from '@angular/core';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { InspectionTaskExecution } from '../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import {
  GetInspectionTaskExecutionsParams,
  GetInspectionTasksParams,
} from '../../../../../../common/data-core/requests/services/ros2/inspection-task/ros2-inspection-task.params';
import { ArmRos2RequestService } from '../../../../../../common/data-core/requests/services/ros2/ros2.service';
import { ServiceTool } from '../../../../../../common/tools/service-tool/service.tool';
import {
  CostmapBusiness,
  CostmapLoaded,
} from '../../../../share/costmap/costmap.business';
import { SystemTaskInspectionArgs } from './system-task-inspection.model';

/** 街面巡查任务：代价地图列表 + 任务列表 */
@Injectable()
export class SystemTaskInspectionBusiness {
  constructor(
    private service: ArmRos2RequestService,
    private costmap: CostmapBusiness,
  ) {}

  /** 可选的代价地图 */
  costmaps(): Promise<Costmap2D[]> {
    return this.costmap.costmaps();
  }

  /** 取代价地图的信息 + PGM 二进制，直接能交给地图组件 */
  preview(id: string): Promise<CostmapLoaded> {
    return this.costmap.preview(id);
  }

  /** 增 */
  create(data: InspectionTask): Promise<InspectionTask> {
    data.Id = '';
    data.CreationTime = new Date();
    data.UpdateTime = new Date();
    return this.service.inspection.task.create(data);
  }

  /** 改 */
  update(data: InspectionTask): Promise<InspectionTask> {
    data.UpdateTime = new Date();
    return this.service.inspection.task.update(data);
  }

  /** 删 */
  delete(id: string): Promise<InspectionTask> {
    return this.service.inspection.task.delete(id);
  }

  /** 某个任务在指定时间段内的执行情况 */
  executions(
    params: GetInspectionTaskExecutionsParams,
  ): Promise<InspectionTaskExecution[]> {
    return ServiceTool.all(
      (p) => this.service.inspection.task.execution.list(p),
      params,
    );
  }

  /** 某张代价地图下的任务，可按类型 / 名称筛选 */
  tasks(args: SystemTaskInspectionArgs): Promise<InspectionTask[]> {
    if (!args.costmapId) {
      return Promise.resolve([]);
    }
    let params = new GetInspectionTasksParams();
    params.CostmapId = args.costmapId;
    params.TaskType = args.type;
    if (args.name) {
      params.Name = args.name;
    }
    return this.service.inspection.task.all(params);
  }
}
