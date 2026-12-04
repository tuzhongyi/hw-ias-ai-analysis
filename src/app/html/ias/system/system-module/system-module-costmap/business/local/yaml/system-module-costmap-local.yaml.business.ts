import { Costmap2DEnuOrigin } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d-enu-origin.model';
import { Costmap2DPoint } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SystemModuleCostmapLocalYaml } from './system-module-costmap-local.yaml.model';

/** 没有地理配准时，图片先摆在这个经纬度附近（上海） */
const DEFAULT_CENTER: [number, number] = [121.4737, 31.2304];

/** map.yaml 的转换：图片左下角经纬度、设备点位（BirthPoint ↔ OriginEnu） */
export class SystemModuleCostmapLocalYamlBusiness {
  /**
   * 只有 map.yaml：yaml 里没有 GPS。
   * - BirthPoint = 图片左下角相对设备的偏移（x、y、z，米）
   * - Origin = 图片左下角：管理页地图中心往回退半个图片，
   *   这样图片中心正好落在管理页地图中心（图上方向 0 = 上北）
   * - OriginEnu = 设备经纬度：经度 − x、纬度 − y（各自把米换算成经纬度）
   */
  convert(
    data: Costmap2D,
    yaml: SystemModuleCostmapLocalYaml | undefined,
    center?: [number, number],
  ) {
    let birth = yaml?.origin ?? [0, 0, 0];

    data.BirthPoint = new Costmap2DPoint();
    data.BirthPoint.X = this.round(birth[0], 3);
    data.BirthPoint.Y = this.round(birth[1], 3);
    data.BirthPoint.Z = this.round(birth[2] ?? 0, 3);
    data.BirthPoint.Course = 0;

    let resolution = data.Resolution > 0 ? data.Resolution : 0.05;
    let width = (data.Width ?? 0) * resolution;
    let height = (data.Height ?? 0) * resolution;
    let position: [number, number] = center ?? DEFAULT_CENTER;
    let lat = (position[1] * Math.PI) / 180;

    // 图片左下角 = 管理页中心 − 半个图片
    data.Origin = new Costmap2DPoint();
    data.Origin.X =
      position[0] - width / 2 / (111320 * Math.cos(lat));
    data.Origin.Y = position[1] - height / 2 / 110540;
    data.Origin.Course = 0;
    data.Origin.Z = 0;

    // 设备 = Origin − BirthPoint；x 向东、y 向北
    let latOrigin = (data.Origin.Y * Math.PI) / 180;
    data.OriginEnu = new Costmap2DEnuOrigin();
    data.OriginEnu.Longitude =
      data.Origin.X - data.BirthPoint.X / (111320 * Math.cos(latOrigin));
    data.OriginEnu.Latitude = data.Origin.Y - data.BirthPoint.Y / 110540;
    data.OriginEnu.YawDeg = 90;
  }

  /** 保留 n 位小数，去掉 682.4000000000001 这种浮点尾巴 */
  private round(value: number, digits = 2): number {
    let base = Math.pow(10, digits);
    return Math.round(value * base) / base;
  }
}
