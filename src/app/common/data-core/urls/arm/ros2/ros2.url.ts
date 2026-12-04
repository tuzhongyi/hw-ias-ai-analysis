import { BaseUrl } from '../../base.url';
import { Ros2ControlUrl } from './ros2-control.url';
import { Ros2CostmapUrl } from './ros2-costmap.url';
import { Ros2InspectionTaskUrl } from './ros2-inspection-task.url';

export class ArmRos2Url {
  private static get basic() {
    return `${BaseUrl.arm}/Ros2`;
  }

  static get costmap() {
    return new Ros2CostmapUrl(this.basic);
  }

  /** 协议 2.5.3 直接控制 */
  static get control() {
    return new Ros2ControlUrl(this.basic);
  }

  static get inspectionTask() {
    return new Ros2InspectionTaskUrl(this.basic);
  }
}
