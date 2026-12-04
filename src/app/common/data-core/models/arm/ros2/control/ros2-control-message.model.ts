import { Ros2ControlCommandType } from './ros2-control-command-type.enum';

/**
 * 协议 2.5.3 Ros2ControlMessage：
 * HeadFlags(4) + Id(4) + CommandType(4) + Length(4) + Reserves(16) = 32 字节头，
 * 后面跟 Length 字节的消息体。多字节都按小端写
 */
export class Ros2ControlMessage {
  private static readonly head = {
    flags: 0x48574d53,
    size: 32,
  };

  /** 组包：头 + 消息体 */
  static encode(
    id: number,
    command: Ros2ControlCommandType,
    body?: ArrayBuffer,
  ): ArrayBuffer {
    let length = body?.byteLength ?? 0;
    let buffer = new ArrayBuffer(Ros2ControlMessage.head.size + length);
    let view = new DataView(buffer);
    view.setUint32(0, Ros2ControlMessage.head.flags, true);
    view.setInt32(4, id, true);
    view.setInt32(8, command, true);
    view.setInt32(12, length, true);
    // 16 ~ 31 是 Reserves，保持 0
    if (body && length > 0) {
      new Uint8Array(buffer, Ros2ControlMessage.head.size).set(
        new Uint8Array(body),
      );
    }
    return buffer;
  }

  /** 解包：头字段 + 消息体 */
  static decode(buffer: ArrayBuffer): Ros2ControlMessage {
    let view = new DataView(buffer);
    let message = new Ros2ControlMessage();
    message.HeadFlags = view.getUint32(0, true);
    message.Id = view.getInt32(4, true);
    message.CommandType = view.getInt32(8, true);
    message.Length = view.getInt32(12, true);
    let start = Ros2ControlMessage.head.size;
    let end = Math.min(buffer.byteLength, start + message.Length);
    message.Body = buffer.slice(start, end);
    return message;
  }

  HeadFlags!: number;
  Id!: number;
  CommandType!: number;
  Length!: number;
  Body!: ArrayBuffer;
}
