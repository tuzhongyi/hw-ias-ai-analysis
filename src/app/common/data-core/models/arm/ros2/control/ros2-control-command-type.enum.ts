/** 协议 2.5.3 Ros2ControlMessage.CommandType */
export enum Ros2ControlCommandType {
  /** 方向控制命令 */
  Move = 1,
  /** 运动模式控制 */
  SetMode = 2,
  /** 权限申请 */
  AuthControl = 3,
  /** 获取设备运动状态 */
  GetSportStatus = 4,
  /** 获取雷达实时点云数据 */
  GetLidarPointCloud = 5,
  /** 获取设备系统状态 */
  GetSystemStatus = 6,
  /** 获取电源电量状态 */
  GetPowerStatus = 7,
  /** 开始、停止进入充电模式 */
  Charging = 8,
  /** 开始、停止离桩模式 */
  Undock = 9,
  /** LED 灯控制 */
  LedControl = 10,
}
