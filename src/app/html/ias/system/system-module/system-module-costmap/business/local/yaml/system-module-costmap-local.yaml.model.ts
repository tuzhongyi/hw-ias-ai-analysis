/**
 * map.yaml（ROS 地图元数据），当前建图端导出的结构：
 *
 * ```
 * image: map.pgm
 * resolution: 0.05
 * origin: [-5.65, -13.05, 0.0]
 * occupied_thresh: 0.5
 * free_thresh: 0.2
 * negate: 0
 * arc_position_flag: 0
 * arc: [
 * ]
 * ```
 */
export interface SystemModuleCostmapLocalYaml {
  /** 配套的 PGM 文件名（参考用，不参与计算） */
  image?: string;
  /** 一格多少米 */
  resolution: number;
  /**
   * 设备在图片左下角偏移坐标
   * x、y、z（米）
   */
  origin?: [number, number, number];
  /** 占用阈值（0~1） */
  occupied_thresh?: number;
  /** 空闲阈值（0~1） */
  free_thresh?: number;
  /** 黑白对调：1 时白的才是障碍 */
  negate?: number;
  /** 分区标记：0 表示没有 arc 分区 */
  arc_position_flag?: number;
  /**
   * 分区圈：扁平的数字数组（x1, y1, x2, y2 ...），
   * 文件里可能跨行书写；目前加载时用不到，按原样保留
   */
  arc?: number[];
}
