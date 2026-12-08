import { WindowViewModel } from '../../../../../../common/components/window-control/window.model';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { SizeTool } from '../../../../../../common/tools/size-tool/size.tool';
import { SystemTaskInspectionExecutionPoseInfoPicture } from '../system-task-inspection-execution/system-task-inspection-execution-pose-info/system-task-inspection-execution-pose-info.component';

export class SystemTaskInspectionManagerWindow {
  confirm = new ConfirmWindow();
  details = new DetailsWindow();
  picture = new PictureWindow();
}

class ConfirmWindow extends WindowViewModel {
  get content() {
    return `是否删除巡查任务 ${this.data?.Name ?? ''} ？`;
  }
  data?: InspectionTask;
}

/** 行为附件照片的大图窗口：从悬停信息窗里点照片打开 */
class PictureWindow extends WindowViewModel {
  style = {
    ...SizeTool.window.large,
  };
  title = '';
  /** Medium 图片 Id */
  id?: string;
  /** 或者直接是资源地址 */
  src?: string;

  open(data: SystemTaskInspectionExecutionPoseInfoPicture) {
    this.title = data.title;
    this.id = data.id;
    this.src = data.src;
    this.show = true;
  }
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
