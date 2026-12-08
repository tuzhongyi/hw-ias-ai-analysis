import { PreviewArgs } from '../../../../../../../../common/components/video-player-container/video-player-container.model';
import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control-manager.component';

/** 控制页的视频参数：移动设备固定取 1 通道 */
export class SystemModuleCostmapControlVideoController {
  args?: PreviewArgs;

  constructor(private that: SystemModuleCostmapControlManagerComponent) {}

  /** 按当前设备生成取流参数 */
  set() {
    let deviceid = this.that.deviceid;
    if (!deviceid) {
      this.args = undefined;
      return;
    }
    let args = new PreviewArgs();
    args.deviceId = deviceid;
    args.channelId = 1;
    this.args = args;
  }
}
