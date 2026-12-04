/** 画在代价地图上的点位 */
export interface Costmap2DMapPoint {
  /** 点位名称 */
  name: string;
  /** 点位颜色，图例色块用 */
  color: string;
  /** 位置：[经度, 纬度] */
  position: [number, number];
  /** 朝向：相对正北的顺时针角（度），不传则不旋转 */
  course?: number;
  /** 图标地址，不传用默认的定位箭头 */
  icon?: string;
  /** 是否选中：自带图标时换成蓝色的 marker-blue 显示 */
  selected?: boolean;
  /** 拖动时不限制在 PGM 空地上（比如调整整张图位置的中心手柄） */
  unconstrained?: boolean;
  /** 画成圆点手柄（图片四角 / 中心的调整点），不显示序号 */
  dot?: boolean;
  /** 鼠标悬停时的 cursor（CSS cursor 值，不传用 pointer） */
  cursor?: string;
  /** 正在被拖动：跟随鼠标，同步其它点位位置时跳过它 */
  dragging?: boolean;
  /** 途径点样式：圆形序号 + 指向偏航方向的箭头（不用图片图标） */
  waypoint?: boolean;
}
