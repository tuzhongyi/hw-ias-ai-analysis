import { plainToInstance } from 'class-transformer';
import { Costmap2DEnuOrigin } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d-enu-origin.model';
import { Costmap2DPoint } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { GeoPointTool } from '../../../../../../../../common/tools/geo-tool/geo-point.tool';
import {
  CostmapGeoOrigin,
  CostmapGeoReference,
  CostmapGeoTransform,
} from './system-module-costmap-local.geo.model';

/** map_*.geo.json 的转换：图片左下角经纬度、设备点位（BirthPoint ↔ OriginEnu） */
export class SystemModuleCostmapLocalGeoBusiness {
  private point = new GeoPointTool();

  /**
   * 有 geo.json：
   * - OriginEnu = 设备经纬度（mapOriginLatLon），YawDeg = 90 − geoYaw（地图 +X 的航向）
   * - BirthPoint = 图片左下角相对设备的偏移（米），按 anchor.pgm 反推：
   *   世界(0,0) 落在像素 (col,row)，左边缘是第 0 列、下边缘是第 H-1 行
   * - Origin = 图片左下角经纬度 = OriginEnu + BirthPoint（按图上方向换算）
   * - Origin.Course = YawDeg − 90（图上方向）
   */
  convert(data: Costmap2D, geo: CostmapGeoReference) {
    let height = data.Height ?? 0;
    let anchor = geo.anchor;
    // odomToEnu 是 map→ENU（点位朝向 + 位置），enuToOdom 是反变换，
    // yaw 方向相反，只有在前者缺失时才勉强用它
    let transform = geo.odomToEnu ?? geo.enuToOdom;
    // 设备经纬度：建图起点（世界(0,0)）的落点
    let position = anchor?.mapOriginLatLon ?? geo.origin;
    if (!position) {
      return;
    }

    let yawDeg = anchor?.yawDeg ?? transform?.yawDeg ?? 0;
    // YawDeg：地图 +X 轴相对正北的顺时针角（geo 的 yaw 是相对正东逆时针 → 90 − yaw）
    let gpsYaw = this.round((90 - (yawDeg % 360) + 360) % 360, 3);
    data.OriginEnu = this.enu(position, {
      yawDeg: gpsYaw,
      tx: transform?.tx ?? 0,
      ty: transform?.ty ?? 0,
    });

    // 图上方向（+Y）= 地图 +X 航向 − 90
    let course = this.round((gpsYaw - 90 + 360) % 360, 3);

    // BirthPoint：图片左下角相对设备的偏移（米），按 anchor.pgm 反推
    let resolution = data.Resolution > 0 ? data.Resolution : 0.1;
    data.BirthPoint = new Costmap2DPoint();
    if (anchor?.pgm) {
      // 图片左边缘是第 0 列、下边缘是第 H-1 行
      data.BirthPoint.X = this.round(-anchor.pgm.col * resolution, 3);
      data.BirthPoint.Y = this.round(
        (anchor.pgm.row - (height - 1)) * resolution,
        3,
      );
    } else {
      data.BirthPoint.X = 0;
      data.BirthPoint.Y = 0;
    }
    data.BirthPoint.Course = 0;

    // Origin = 设备经纬度 + BirthPoint
    let distance = Math.hypot(data.BirthPoint.X, data.BirthPoint.Y);
    let bearing = this.round(
      (((course + (Math.atan2(data.BirthPoint.X, data.BirthPoint.Y) * 180) / Math.PI) %
        360) +
        360) %
        360,
      3,
    );
    let next = this.point.position(
      [data.OriginEnu.Longitude, data.OriginEnu.Latitude],
      bearing,
      distance,
    );

    data.Origin = new Costmap2DPoint();
    data.Origin.X = next[0];
    data.Origin.Y = next[1];
    data.Origin.Z = 0;
    // 图上方向 = 地图 +X 航向 − 90
    data.Origin.Course = course;
  }

  /** geo.json 的一个经纬度点 → Costmap2DEnuOrigin（含 yaw） */
  private enu(
    origin: CostmapGeoOrigin,
    enu?: CostmapGeoTransform,
  ): Costmap2DEnuOrigin {
    // geo.json 的经纬度是 WGS84；Costmap2DEnuOrigin 上的 @Transform 会
    // 折成本系统内存里的 GCJ02，这里走同一套反序列化；保存时再转回 WGS84。
    // YawDeg 是地图 x 轴相对正东的逆时针角，也就是图的旋转
    return plainToInstance(Costmap2DEnuOrigin, {
      Latitude: origin.lat,
      Longitude: origin.lon,
      Altitude: origin.altM,
      YawDeg: enu?.yawDeg,
      Tx: enu?.tx,
      Ty: enu?.ty,
    });
  }

  /** 保留 n 位小数，去掉 682.4000000000001 这种浮点尾巴 */
  private round(value: number, digits = 2): number {
    let base = Math.pow(10, digits);
    return Math.round(value * base) / base;
  }
}
