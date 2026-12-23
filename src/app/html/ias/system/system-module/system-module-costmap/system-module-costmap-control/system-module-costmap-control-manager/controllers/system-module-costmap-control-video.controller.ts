import { PreviewArgs } from '../../../../../../../../common/components/video-player-container/video-player-container.model';
import { InputProxyChannel } from '../../../../../../../../common/data-core/models/arm/input-proxy-channel.model';
import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control-manager.component';

/** 控制页的视频参数：按设备取的视频通道，换通道重新取流 */
export class SystemModuleCostmapControlVideoController {
  args?: PreviewArgs;
  /** 当前设备的视频通道 */
  channels: InputProxyChannel[] = [];
  /** 当前选中的通道 */
  channel?: number;
  /** 每个设备上次选的通道：切走再切回来还播之前那个 */
  private selected = new Map<string, number>();

  constructor(private that: SystemModuleCostmapControlManagerComponent) {}

  /** 换设备：取这个设备的视频通道，优先用上次选中的通道 */
  async set() {
    let deviceid = this.that.deviceid;
    if (!deviceid) {
      this.channels = [];
      this.channel = undefined;
      this.args = undefined;
      return;
    }
    let channels: InputProxyChannel[] = [];
    try {
      channels = await this.that.business.channels(deviceid);
    } catch (e) {
      console.error('[costmap] 视频通道加载失败', e);
    }
    // 取的这段时间里设备又换了，这批结果作废
    if (this.that.deviceid !== deviceid) {
      return;
    }
    this.channels = channels;
    // 上次选的通道还在就用它；列表变了 / 没选过就用第一个，没有通道列表时沿用 1 通道
    let remembered = this.selected.get(deviceid);
    let channel = channels.find((x) => x.Id === remembered)?.Id;
    this.channel = channel ?? channels[0]?.Id ?? 1;
    this.build();
  }

  /** 换通道：记住这台设备的选择，重新生成取流参数，播放器会跟着重连 */
  select(channel: number) {
    this.channel = channel;
    let deviceid = this.that.deviceid;
    if (deviceid) {
      this.selected.set(deviceid, channel);
    }
    this.build();
  }

  /** 退出控制页：清掉记住的通道 */
  destroy() {
    this.selected.clear();
    this.channels = [];
    this.channel = undefined;
    this.args = undefined;
  }

  private build() {
    let deviceid = this.that.deviceid;
    if (!deviceid || this.channel == undefined) {
      this.args = undefined;
      return;
    }
    let args = new PreviewArgs();
    args.deviceId = deviceid;
    args.channelId = this.channel;
    this.args = args;
  }
}
