import { PathTool } from '../../../../../../../common/tools/path-tool/path.tool';

/** 画在地图上做对照用的点位 */
export interface Costmap2DMapPoint {
  /** 点位名称，图例里显示 */
  name: string;
  /** 点位颜色，图例色块用 */
  color: string;
  /** 位置：[经度, 纬度] */
  position: [number, number];
  /** 朝向：相对正北的顺时针角（度），不传则不旋转 */
  course?: number;
}

/**
 * 点位图层：把点位按 location-arrow 图标画到地图上，
 * 并把点位记下来给图例用
 */
export class SystemModuleCostmapMapAMapPointController {
  constructor(private map: AMap.Map) {}

  /** 画在地图上的点位 */
  private marks: AMap.Marker[] = [];

  /** 当前画出来的点位，给图例用。每次 load 覆盖 */
  readonly points: Costmap2DMapPoint[] = [];

  load(points: Costmap2DMapPoint[]) {
    this.clear();
    this.points.splice(0, this.points.length, ...points);
    if (points.length == 0) {
      return;
    }

    for (let item of points) {
      this.marks.push(
        new AMap.Marker({
          position: item.position,
          icon: PathTool.image.map.location.arrow,
          anchor: 'center',
          rotate: item.course ?? 0,
          zIndex: 12,
          bubble: true,
        }),
      );
    }
    this.map.add(this.marks);
  }

  clear() {
    if (this.marks.length) {
      this.map.remove(this.marks);
      this.marks = [];
    }
    this.points.length = 0;
  }
}
