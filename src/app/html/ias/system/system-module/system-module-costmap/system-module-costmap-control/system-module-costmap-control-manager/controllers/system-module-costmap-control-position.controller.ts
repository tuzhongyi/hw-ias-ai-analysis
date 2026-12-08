import { Ros2SportStatus } from '../../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-status.model';
import { GeoTool } from '../../../../../../../../common/tools/geo-tool/geo.tool';
import { Costmap2DMapPoint } from '../../../../../../share/costmap/costmap.model';
import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control-manager.component';

/**
 * 设备位置：实时位置 / 运动状态里的坐标 → 地图上的设备点位，
 * 以及切换画中画、跟随模式时的镜头对准
 */
export class SystemModuleCostmapControlPositionController {
  /** 地图上的设备位置标记 */
  point?: Costmap2DMapPoint;
  /** 镜头目标：传给地图组件 */
  center?: [number, number];

  /** 移动设备接口给的位置（GCJ02 + 航向） */
  private location?: { position: [number, number]; course?: number };
  /** 运动状态里解析出来的地图坐标（协议没给字段定义，按假定结构解析） */
  private sportpoint?: Ros2SportStatus;

  constructor(private that: SystemModuleCostmapControlManagerComponent) {}

  /** 移动设备接口的位置回调 */
  at(position?: [number, number], course?: number) {
    this.location = position ? { position, course } : undefined;
    this.update();
  }

  /** 运动状态里的地图坐标 */
  sport(value?: Ros2SportStatus) {
    this.sportpoint = value;
    this.update();
  }

  reset() {
    this.location = undefined;
    this.sportpoint = undefined;
    this.point = undefined;
  }

  /** 跟随设备开关：打开时立即对准一次 */
  follow(enabled: boolean) {
    this.that.setting.follow = enabled;
    if (enabled) {
      this.centerondevice();
    }
  }

  /**
   * 镜头对准设备：有实时位置用实时位置，没有就用 BirthPoint（设备初始位置）。
   * deferred = true 时等一帧再移（画中画切换时地图容器尺寸刚变过）
   */
  centerondevice(deferred = false) {
    let position = this.deviceposition();
    if (!position) {
      return;
    }
    let target: [number, number] = [position[0], position[1]];
    if (deferred) {
      setTimeout(() => {
        this.center = target;
      });
      return;
    }
    this.center = target;
  }

  /** 位置一变：重算设备点位；跟随开着时镜头跟过去 */
  private update() {
    this.point = this.devicepointof();
    if (this.that.setting.follow) {
      this.centerondevice();
    }
  }

  /**
   * 设备位置来源优先级：
   * 1. 移动设备接口的 Location（协议 3.1.50，可靠）
   * 2. 运动状态里的地图坐标（假定结构，用代价地图换成经纬度）
   */
  private devicepointof(): Costmap2DMapPoint | undefined {
    let data = this.that.data;
    if (this.location) {
      return {
        name: '',
        color: '#FF3300',
        position: this.location.position,
        course: this.location.course,
      };
    }
    if (this.sportpoint && data) {
      let position = GeoTool.costmap.toGeo(
        data,
        this.sportpoint.X,
        this.sportpoint.Y,
      );
      if (position) {
        let anchor = GeoTool.costmap.anchor(data);
        let course = ((anchor?.course ?? 0) + this.sportpoint.Yaw) % 360;
        return {
          name: '',
          color: '#FF3300',
          position: position,
          course: course,
        };
      }
    }
    return undefined;
  }

  /** 设备位置：实时位置优先，没有就用 BirthPoint 换算出来的初始位置 */
  private deviceposition(): [number, number] | undefined {
    if (this.point) {
      return this.point.position;
    }
    return this.birthpoint();
  }

  /**
   * BirthPoint 描述的就是设备在代价地图上的位置：
   * 图片左下角相对设备的偏移（x 向右、y 向上），取反后配合图片原点换算成经纬度。
   * 没有 BirthPoint 时退回 OriginEnu（设备经纬度）
   */
  private birthpoint(): [number, number] | undefined {
    let data = this.that.data;
    if (!data) {
      return undefined;
    }
    let birth = data.BirthPoint;
    if (birth) {
      let position = GeoTool.costmap.toGeo(data, -birth.X, -birth.Y);
      if (position) {
        return position;
      }
    }
    let anchor = GeoTool.costmap.anchor(data);
    return anchor ? [anchor.longitude, anchor.latitude] : undefined;
  }
}
