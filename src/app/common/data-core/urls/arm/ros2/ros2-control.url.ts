import { AbstractUrl } from '../../abstract.url';

/** 协议 2.5.3 Ros2/Controls (直接控制)，实际以 WebSocket 连接 */
export class Ros2ControlUrl extends AbstractUrl {
  constructor(base: string) {
    super(`${base}/Controls`);
  }

  /** 某个设备的控制通道 */
  device(id: string) {
    return this.item(id);
  }
}
