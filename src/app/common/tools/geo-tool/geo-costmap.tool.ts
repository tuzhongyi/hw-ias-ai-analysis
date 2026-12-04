import { Costmap2DPoint } from '../../data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../data-core/models/arm/ros2/costmap-2d.model';
import { GeoPointTool } from './geo-point.tool';
import { GeoPoint } from './geo.model';

/**
 * 设备点位：OriginEnu（经纬度 + YawDeg）。
 * 只用来标设备、当寻址起点，不参与图片定位
 */
export interface GeoCostmapAnchor {
  x: number;
  y: number;
  longitude: number;
  latitude: number;
  course: number;
}

/** 图片本地坐标（米）：原点在图片左下角，x 向右、y 向上 */
export interface GeoCostmapLocal {
  x: number;
  y: number;
}

/** PGM 像素坐标：col 列、row 行，都从左上角数 */
export interface GeoCostmapPixel {
  col: number;
  row: number;
}

/**
 * 协议 3.1.132 Costmap2D 的坐标换算：
 * - Origin：图片左下角的经纬度。Course 是图上方向（+y）相对正北的顺时针角，0 = 上北
 * - BirthPoint：图片左下角相对设备的偏移（米），x 向右、y 向上
 * - OriginEnu：设备的经纬度
 * - Width / Height：像素；Resolution：米/像素
 */
export class GeoCostmapTool {
  private point = new GeoPointTool();

  /** 设备点位（OriginEnu） */
  anchor(data?: Costmap2D): GeoCostmapAnchor | undefined {
    let enu = data?.OriginEnu;
    if (!enu) {
      return undefined;
    }
    return {
      x: 0,
      y: 0,
      longitude: enu.Longitude,
      latitude: enu.Latitude,
      course: enu.YawDeg ?? 0,
    };
  }

  /**
   * 图片本地坐标（米，原点 = 左下角）→ 经纬度。
   * 图上方向（+Y）的航向 = 地图 +X 航向（YawDeg）− 90 + Origin.Course
   */
  toGeo(
    data: Costmap2D | undefined,
    x: number,
    y: number,
  ): GeoPoint | undefined {
    let origin = data?.Origin;
    if (!origin) {
      return undefined;
    }
    let distance = Math.hypot(x, y);
    if (distance == 0) {
      return [origin.X, origin.Y];
    }
    let bearing = this.normalize(
      this.heading(data) + (Math.atan2(x, y) * 180) / Math.PI,
    );
    return this.point.position([origin.X, origin.Y], bearing, distance);
  }

  /** 经纬度 → 图片本地坐标（米，保留两位小数） */
  toLocal(
    data: Costmap2D | undefined,
    position: GeoPoint,
  ): GeoCostmapLocal | undefined {
    let origin = data?.Origin;
    if (!origin) {
      return undefined;
    }
    let center: GeoPoint = [origin.X, origin.Y];
    let distance = this.point.distance(center, position);
    let direction = this.point.direction(center, position);
    let rad = ((direction - this.heading(data)) * Math.PI) / 180;
    return {
      x: this.round(distance * Math.sin(rad)),
      y: this.round(distance * Math.cos(rad)),
    };
  }

  /**
   * 图上方向（+Y）的航向 = Origin.Course。
   * OriginEnu.YawDeg 是地图 +X 的航向，理论上等于 Origin.Course + 90，
   * 旋转时由调图逻辑一起同步
   */
  heading(data?: Costmap2D): number {
    return this.normalize(data?.Origin?.Course ?? 0);
  }

  /** 像素 → 图片本地米 */
  world(
    data: Costmap2D | undefined,
    col: number,
    row: number,
  ): GeoCostmapLocal | undefined {
    let size = this.size(data);
    if (!size) {
      return undefined;
    }
    return {
      x: col * size.resolution,
      y: (size.height - row) * size.resolution,
    };
  }

  /** 图片本地米 → 像素 */
  pixel(
    data: Costmap2D | undefined,
    x: number,
    y: number,
  ): GeoCostmapPixel | undefined {
    let size = this.size(data);
    if (!size) {
      return undefined;
    }
    return {
      col: x / size.resolution,
      row: size.height - y / size.resolution,
    };
  }

  /** 图片信息：左下角经纬度、分辨率、像素宽高 */
  size(data?: Costmap2D): {
    origin: Costmap2DPoint;
    resolution: number;
    width: number;
    height: number;
    /** 图片宽度（米） */
    widthM: number;
    /** 图片高度（米） */
    heightM: number;
  } | undefined {
    let origin = data?.Origin;
    if (!data || !origin) {
      return undefined;
    }
    let resolution = data.Resolution > 0 ? data.Resolution : 0.05;
    let width = data.Width && data.Width > 0 ? data.Width : 0;
    let height = data.Height && data.Height > 0 ? data.Height : 0;
    return {
      origin,
      resolution,
      width,
      height,
      widthM: width * resolution,
      heightM: height * resolution,
    };
  }

  private normalize(value: number) {
    return ((value % 360) + 360) % 360;
  }

  private round(value: number) {
    return Math.round(value * 100) / 100;
  }
}
