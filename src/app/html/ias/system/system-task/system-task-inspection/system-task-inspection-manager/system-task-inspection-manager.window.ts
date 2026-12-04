import { WindowViewModel } from '../../../../../../common/components/window-control/window.model';
import { InspectionTaskExecution } from '../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { SizeTool } from '../../../../../../common/tools/size-tool/size.tool';

export class SystemTaskInspectionManagerWindow {
  confirm = new ConfirmWindow();
  details = new DetailsWindow();
  execution = new ExecutionWindow();
}

class ConfirmWindow extends WindowViewModel {
  get content() {
    return `是否删除巡查任务 ${this.data?.Name ?? ''} ？`;
  }
  data?: InspectionTask;
}

class ExecutionWindow extends WindowViewModel {
  get title() {
    return '执行情况';
  }
  style = {
    ...SizeTool.window.max,
  };
  /** 要回看的执行记录 */
  data?: InspectionTaskExecution;
}

class DetailsWindow extends WindowViewModel {
  get title() {
    return this.data ? '巡查任务信息' : '新增巡查任务';
  }
  style = {
    ...SizeTool.window.max,
  };
  /** 要编辑的任务；不传就是新增 */
  data?: InspectionTask;
  /** 新增时任务归属的代价地图 */
  costmapId?: string;
  /** 当前代价地图的 PGM 二进制，详情里的地图直接用它出图 */
  binary?: ArrayBuffer;
}
