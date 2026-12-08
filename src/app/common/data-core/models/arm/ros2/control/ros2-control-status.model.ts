/**
 * 协议 2.5.3 只给了「命令枚举」，没有给 GetSportStatus / GetPowerStatus /
 * GetSystemStatus 的响应体字段定义。这里先按「小端、连续排列」假定了一套结构，
 * 设备联调后只需改这里的偏移；长度不够时 parse 返回 undefined，页面回退显示原始数据。
 */

/** 设备运动状态（假定：6 个 float64，共 48 字节） */
export interface Ros2SportStatus {
  /** 地图坐标 X（米，代价地图世界坐标） */
  X: number;
  /** 地图坐标 Y（米） */
  Y: number;
  /** 朝向（度，相对地图 +X，顺时针） */
  Yaw: number;
  /** 前后速度 m/s */
  LinearX: number;
  /** 横移速度 m/s */
  LinearY: number;
  /** 转向速度 rad/s */
  AngularZ: number;
}

/** 电量状态（假定：int32 电量 + double 电压，按 8 字节对齐） */
export interface Ros2PowerStatus {
  /** 电量 % */
  Battery: number;
  /** 电压 V */
  Voltage: number;
}

export class Ros2ControlStatusTool {
  /** 运动状态：6 个 float64 */
  static sport(body: Uint8Array | ArrayBuffer): Ros2SportStatus | undefined {
    if (body.byteLength < 48) {
      return undefined;
    }
    let view = Ros2ControlStatusTool.view(body);
    let status: Ros2SportStatus = {
      X: view.getFloat64(0, true),
      Y: view.getFloat64(8, true),
      Yaw: view.getFloat64(16, true),
      LinearX: view.getFloat64(24, true),
      LinearY: view.getFloat64(32, true),
      AngularZ: view.getFloat64(40, true),
    };
    if (!Ros2ControlStatusTool.finite(status)) {
      return undefined;
    }
    return status;
  }

  /** 电量状态：12 字节（int32 + double）或 16 字节（int32 + 4 字节对齐 + double） */
  static power(body: Uint8Array | ArrayBuffer): Ros2PowerStatus | undefined {
    let view = Ros2ControlStatusTool.view(body);
    if (body.byteLength === 12) {
      return {
        Battery: view.getInt32(0, true),
        Voltage: view.getFloat64(4, true),
      };
    }
    if (body.byteLength >= 16) {
      return {
        Battery: view.getInt32(0, true),
        Voltage: view.getFloat64(8, true),
      };
    }
    return undefined;
  }

  /** 地图坐标合理性：防止字段对不上时把设备挪到离谱的位置 */
  static plausible(status: Ros2SportStatus): boolean {
    return (
      Math.abs(status.X) <= 50000 &&
      Math.abs(status.Y) <= 50000 &&
      Math.abs(status.Yaw) <= 720
    );
  }

  private static finite(status: Ros2SportStatus): boolean {
    return Object.values(status).every((x) => Number.isFinite(x));
  }

  private static view(body: Uint8Array | ArrayBuffer): DataView {
    return body instanceof Uint8Array
      ? new DataView(body.buffer, body.byteOffset, body.byteLength)
      : new DataView(body);
  }
}
