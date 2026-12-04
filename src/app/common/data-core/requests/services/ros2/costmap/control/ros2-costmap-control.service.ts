import { Ros2ControlCommandType } from '../../../../../models/arm/ros2/control/ros2-control-command-type.enum';
import { Ros2ControlFrame } from '../../../../../models/arm/ros2/control/ros2-control-frame.model';
import { Ros2ControlMessage } from '../../../../../models/arm/ros2/control/ros2-control-message.model';
import { Ros2ControlTwist } from '../../../../../models/arm/ros2/control/ros2-control-twist.model';
import { ArmRos2Url } from '../../../../../urls/arm/ros2/ros2.url';

/**
 * 协议 2.5.3 Ros2/Controls（直接控制）：
 * 一条 WebSocket 连接对应一个设备，消息是二进制帧（见 Ros2ControlMessage）
 */
export class ArmRos2CostmapControlRequestService {
  private socket?: WebSocket;
  /** 自增的消息 Id */
  private id = 0;
  /** Id → 发送时的命令类型，响应回来时按它归类 */
  private requests = new Map<number, Ros2ControlCommandType>();

  /** 连接 / 收消息回调，由页面注入 */
  on = {
    open: undefined as (() => void) | undefined,
    close: undefined as (() => void) | undefined,
    error: undefined as ((e: Event) => void) | undefined,
    message: undefined as ((frame: Ros2ControlFrame) => void) | undefined,
  };

  get connected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  /** 连接某个设备的控制通道 */
  connect(deviceId: string) {
    this.disconnect();

    let protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let url = `${protocol}//${location.host}${ArmRos2Url.control.device(
      deviceId,
    )}`;

    let socket = new WebSocket(url);
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => {
      this.on.open?.();
    };
    socket.onerror = (e) => {
      this.on.error?.(e);
    };
    socket.onclose = () => {
      this.on.close?.();
    };
    socket.onmessage = (e: MessageEvent) => {
      if (e.data instanceof ArrayBuffer) {
        this.receive(e.data);
      }
    };
    this.socket = socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onclose = null;
      this.socket.onerror = null;
      this.socket.onmessage = null;
      this.socket.close();
      this.socket = undefined;
    }
    this.requests.clear();
  }

  /** 方向控制：Move + Twist */
  move(twist: Ros2ControlTwist) {
    return this.send(Ros2ControlCommandType.Move, twist.encode());
  }

  /** 查询设备状态（运动 / 系统 / 电量） */
  status() {
    this.send(Ros2ControlCommandType.GetSportStatus);
    this.send(Ros2ControlCommandType.GetSystemStatus);
    this.send(Ros2ControlCommandType.GetPowerStatus);
  }

  /** 发一帧；返回消息 Id */
  send(command: Ros2ControlCommandType, body?: ArrayBuffer) {
    let socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return undefined;
    }
    let id = ++this.id;
    this.requests.set(id, command);
    socket.send(Ros2ControlMessage.encode(id, command, body));
    return id;
  }

  private receive(buffer: ArrayBuffer) {
    let message: Ros2ControlMessage;
    try {
      message = Ros2ControlMessage.decode(buffer);
    } catch (e) {
      console.error('[ros2] 控制消息解析失败', e);
      return;
    }

    // 响应的 Id 一般会带回请求的 Id；对不上就按消息自己的 CommandType 展示
    let request = this.requests.get(message.Id);
    if (request !== undefined) {
      this.requests.delete(message.Id);
    }

    let body = new Uint8Array(message.Body);
    let frame: Ros2ControlFrame = {
      command: request ?? message.CommandType,
      received: message.CommandType,
      id: message.Id,
      body: body,
      hex: this.hex(body),
      text: this.text(body),
      time: new Date(),
    };
    this.on.message?.(frame);
  }

  private hex(bytes: Uint8Array) {
    let texts: string[] = [];
    for (let i = 0; i < bytes.length; i++) {
      texts.push(bytes[i].toString(16).padStart(2, '0'));
    }
    return texts.join(' ');
  }

  private text(bytes: Uint8Array) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return '';
    }
  }
}
