/** 收到的一帧控制消息，给界面展示用 */
export interface Ros2ControlFrame {
  /** 请求时用的命令类型；响应 Id 对不上请求时用消息里的 CommandType */
  command: number;
  /** 消息里实际的 CommandType */
  received: number;
  id: number;
  /** 消息体原始字节 */
  body: Uint8Array;
  /** 消息体的十六进制 */
  hex: string;
  /** 消息体按 UTF-8 解出来的文本（能解就显示） */
  text: string;
  time: Date;
}
