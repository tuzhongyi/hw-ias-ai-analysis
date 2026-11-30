import { WindowViewModel } from '../../../../../../common/components/window-control/window.model';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SizeTool } from '../../../../../../common/tools/size-tool/size.tool';

export class SystemModuleCostmapManagerWindow {
  confirm = new ConfirmWindow();
  details = new DetailsWindow();
}

class ConfirmWindow extends WindowViewModel {
  get content() {
    return `是否删除代价地图 ${this.data?.Name ?? ''} ？`;
  }
  data?: Costmap2D;
}

class DetailsWindow extends WindowViewModel {
  /** true：本地加载出来的新建；false：表格里点编辑 */
  creating = false;
  get title() {
    return this.creating ? '新建代价地图' : '代价地图信息';
  }
  style = {
    ...SizeTool.window.full,
  };
  data?: Costmap2D;
  /** 新建时提交的 PGM 原始二进制 */
  binary?: ArrayBuffer;
}
