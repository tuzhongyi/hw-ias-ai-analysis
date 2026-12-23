import { Injectable } from '@angular/core';
import { InputProxyChannel } from '../../../../../../../common/data-core/models/arm/input-proxy-channel.model';
import { MobileDevice } from '../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Ros2ControlFrame } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-frame.model';
import { Ros2ControlTwist } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-twist.model';
import { ArmRos2RequestService } from '../../../../../../../common/data-core/requests/services/ros2/ros2.service';
import { ArmSystemRequestService } from '../../../../../../../common/data-core/requests/services/system/system.service';

/**
 * 控制模块里所有跟服务器打交道的操作：
 * 设备列表、WebSocket 控制连接、状态查询（含 5 秒轮询）
 */
@Injectable()
export class SystemModuleCostmapControlBusiness {
  constructor(
    private ros2: ArmRos2RequestService,
    private service: ArmSystemRequestService,
  ) {}

  /** 连接 / 收消息回调，由页面注入 */
  on = {
    open: undefined as (() => void) | undefined,
    close: undefined as (() => void) | undefined,
    error: undefined as ((e: Event) => void) | undefined,
    message: undefined as ((frame: Ros2ControlFrame) => void) | undefined,
    /** 设备当前位置（GCJ02）和航向（相对正北，可能没有） */
    position: undefined as
      | ((position?: [number, number], course?: number) => void)
      | undefined,
  };

  /** 状态查询间隔 */
  static readonly poll = 5000;
  private timer?: number;
  /** 位置查询间隔（移动设备接口，和状态一起轮询） */
  private locationtimer?: number;
  private deviceid?: string;

  /**
   * 设备 / 通道缓存：控制页开着的时候复用，切设备不用反复拉列表；
   * 退出控制页（组件销毁）时统一清掉
   */
  private devicescache?: MobileDevice[];
  private channelscache = new Map<string, InputProxyChannel[]>();

  /** 可控制的设备（页面再按代价地图绑定的 Id 过滤） */
  async devices(): Promise<MobileDevice[]> {
    if (!this.devicescache) {
      this.devicescache = await this.service.mobile.device.all();
    }
    return this.devicescache;
  }

  /** 设备的视频通道 */
  async channels(deviceid: string): Promise<InputProxyChannel[]> {
    let cached = this.channelscache.get(deviceid);
    if (cached) {
      return cached;
    }
    let channels = await this.service.mobile.device.channels(deviceid);
    this.channelscache.set(deviceid, channels);
    return channels;
  }

  /** 退出控制页：销毁设备 / 通道缓存 */
  destroy() {
    this.devicescache = undefined;
    this.channelscache.clear();
  }

  /** 连上某个设备的控制通道，并用计时器持续查询状态和设备位置 */
  connect(deviceId: string) {
    this.stop();
    this.deviceid = deviceId;

    let control = this.ros2.costmap.control;
    control.on.open = () => {
      this.on.open?.();
      this.start();
    };
    control.on.close = () => {
      this.stop();
      this.on.close?.();
    };
    control.on.error = (e) => {
      this.stop();
      this.on.error?.(e);
    };
    control.on.message = (frame) => {
      this.on.message?.(frame);
    };
    control.connect(deviceId);
  }

  disconnect() {
    this.stop();
    this.deviceid = undefined;
    this.ros2.costmap.control.disconnect();
  }

  /** 方向控制 */
  move(twist: Ros2ControlTwist) {
    this.ros2.costmap.control.move(twist);
  }

  /** 查询一次设备状态 */
  status() {
    this.ros2.costmap.control.status();
  }

  private start() {
    this.stop();
    this.status();
    this.location();
    this.timer = window.setInterval(
      () => this.status(),
      SystemModuleCostmapControlBusiness.poll,
    );
    this.locationtimer = window.setInterval(
      () => this.location(),
      SystemModuleCostmapControlBusiness.poll,
    );
  }

  /**
   * 设备当前位置：移动设备协议 3.1.50 里的 Location（GCJ02 + 航向）。
   * 控制协议本身没有定义运动状态体的字段，位置先用这个接口
   */
  private async location() {
    if (!this.deviceid) {
      return;
    }
    try {
      let device = await this.service.mobile.device.get(this.deviceid);
      let gcj = device.Location?.GCJ02;
      if (gcj?.Longitude && gcj?.Latitude) {
        this.on.position?.([gcj.Longitude, gcj.Latitude], gcj.Course);
      } else {
        this.on.position?.(undefined);
      }
    } catch (e) {
      console.error('[costmap] 设备位置查询失败', e);
    }
  }

  private stop() {
    if (this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
    if (this.locationtimer !== undefined) {
      window.clearInterval(this.locationtimer);
      this.locationtimer = undefined;
    }
  }
}
