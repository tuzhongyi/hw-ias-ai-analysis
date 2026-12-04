/** 协议 3.1.144 Twist（遥控速度指令），单位：m/s、m/s、rad/s */
export class Ros2ControlTwist {
  constructor(
    /** 前后，前正后负 */
    public LinearX = 0,
    /** 横移，左正右负 */
    public LinearY = 0,
    /** 转向，逆时针正、顺时针负 */
    public AngularZ = 0,
  ) {}

  /** 三个 double（小端） */
  encode(): ArrayBuffer {
    let buffer = new ArrayBuffer(24);
    let view = new DataView(buffer);
    view.setFloat64(0, this.LinearX, true);
    view.setFloat64(8, this.LinearY, true);
    view.setFloat64(16, this.AngularZ, true);
    return buffer;
  }
}
