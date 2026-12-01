import { Costmap2DPoint } from '../../data-core/models/arm/ros2/costmap-2d-point.model';
import { GeoPointTool } from './geo-point.tool';
import { GeoPoint } from './geo.model';

/** 代价地图的世界坐标锚点：图片原点（= 世界原点）的经纬度和图片朝向 */
interface GeoCostmapAnchor {
  longitude: number;
  latitude: number;
  /** 图的“上方”相对正北的顺时针角，0 表示上北 */
  course: number;
}

/**
 * 代价地图世界坐标（米）与经纬度的换算。
 *
 * 约定：世界坐标 x 向右、y 向上，原点在 BirthPoint，x 轴相对正北的夹角是 Course；
 * 距离和方位沿用 GeoPointTool 的方法，不手写“每度多少米”。
 * 这里只做几何换算，不涉及 WGS84 / GCJ02，坐标系由调用方决定
 */
export class GeoCostmapTool {
  private point = new GeoPointTool();

  /** Costmap2D.BirthPoint → 锚点；没有 BirthPoint 就返回 undefined */
  anchor(birth?: Costmap2DPoint): GeoCostmapAnchor | undefined {
    if (!birth) {
      return undefined;
    }
    return {
      longitude: birth.X,
      latitude: birth.Y,
      course: birth.Course ?? 0,
    };
  }

  /** 世界坐标（米）→ 经纬度 */
  toGeo(anchor: GeoCostmapAnchor, x: number, y: number): GeoPoint {
    let rad = (anchor.course * Math.PI) / 180;
    let cos = Math.cos(rad);
    let sin = Math.sin(rad);

    let east = x * cos + y * sin;
    let north = -x * sin + y * cos;

    let distance = Math.hypot(east, north);
    let direction = (Math.atan2(east, north) * 180) / Math.PI;
    return this.point.position(
      [anchor.longitude, anchor.latitude],
      direction,
      distance,
    );
  }

  /** 经纬度 → 世界坐标（米），保留两位小数 */
  toLocal(
    anchor: GeoCostmapAnchor,
    position: GeoPoint,
  ): { x: number; y: number } {
    let center: GeoPoint = [anchor.longitude, anchor.latitude];
    let distance = this.point.distance(center, position);
    let direction = this.point.direction(center, position);

    let rad = (direction * Math.PI) / 180;
    let east = distance * Math.sin(rad);
    let north = distance * Math.cos(rad);

    let course = (anchor.course * Math.PI) / 180;
    let cos = Math.cos(course);
    let sin = Math.sin(course);
    return {
      x: Math.round((east * cos - north * sin) * 100) / 100,
      y: Math.round((east * sin + north * cos) * 100) / 100,
    };
  }
}
