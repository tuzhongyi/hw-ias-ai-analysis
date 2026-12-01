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
}
