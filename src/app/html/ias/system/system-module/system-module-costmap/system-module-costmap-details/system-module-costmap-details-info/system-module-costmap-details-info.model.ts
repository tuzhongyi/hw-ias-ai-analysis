import { Costmap2DEnuOrigin } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-enu-origin.model';
import { Costmap2DPoint } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { IIdNameModel } from '../../../../../../../common/data-core/models/interface/model.interface';
import { SystemModuleCostmapSource } from '../../business/system-module-costmap.source';

/**
 * 详情表单的读写模型：把「界面上的值」和「Costmap2D 里的原始值」之间的换算
 * 都收在这里（经纬度、百分比、角度、字符串数组 ↔ 对象数组），组件只负责绑定。
 * 按面板归成三块：基础信息、PGM信息、原点信息。
 * 直接改的是传进来的那一个 Costmap2D。
 */
export class SystemModuleCostmapDetailsInfoModel {
  constructor(
    private data: Costmap2D,
    private source: SystemModuleCostmapSource,
  ) {}

  private point(key: 'BirthPoint' | 'Origin'): Costmap2DPoint {
    return (this.data[key] ??= new Costmap2DPoint());
  }
  private enu(): Costmap2DEnuOrigin {
    return (this.data.OriginEnu ??= new Costmap2DEnuOrigin());
  }
  private round(value?: number): number | null {
    if (value == undefined) return null;
    return Math.round(value * 100) / 100;
  }

  /* ---------- 基础信息 ---------- */

  /** 阈值协议里是 0~1，界面上按百分比（0~100）显示和填写 */
  get occupiedThresh(): number | null {
    if (this.data.OccupiedThresh == undefined) return null;
    return Math.round(this.data.OccupiedThresh * 100);
  }
  set occupiedThresh(value: number | null) {
    if (value == null) return;
    this.data.OccupiedThresh = value / 100;
  }
  get freeThresh(): number | null {
    if (this.data.FreeThresh == undefined) return null;
    return Math.round(this.data.FreeThresh * 100);
  }
  set freeThresh(value: number | null) {
    if (value == null) return;
    this.data.FreeThresh = value / 100;
  }

  /** 所属分组：逗号分隔的输入框 */
  get groupGuids(): string {
    return (this.data.GroupGuids ?? []).join(',');
  }
  set groupGuids(value: string) {
    this.data.GroupGuids = this.convert(value);
  }
  private convert(value: string): string[] | undefined {
    let items = value
      .split(',')
      .map((x) => x.trim())
      .filter((x) => x);
    return items.length ? items : undefined;
  }

  /**
   * 设备多选：组件要的是对象，模型里存的是 Id 数组。
   * 读的时候按 Id 从设备列表里挑出对象；写的时候反过来
   */
  get devices(): IIdNameModel<string>[] {
    let ids = this.data.MobileDeviceIds ?? [];
    return this.source.devices.filter((x) => ids.includes(x.Id));
  }
  set devices(value: IIdNameModel<string>[]) {
    let ids = value.map((x) => x.Id);
    this.data.MobileDeviceIds = ids.length ? ids : undefined;
  }

  /* ---------- PGM信息 ---------- */

  /** 宽高只保留两位小数（像素 × 分辨率容易算出 682.4000000000001 这种尾巴） */
  get width(): number | null {
    return this.round(this.data.Width);
  }
  set width(value: number | null) {
    if (value == null) return;
    let rounded = this.round(value);
    if (rounded != null) this.data.Width = rounded;
  }
  get height(): number | null {
    return this.round(this.data.Height);
  }
  set height(value: number | null) {
    if (value == null) return;
    let rounded = this.round(value);
    if (rounded != null) this.data.Height = rounded;
  }

  /** Negate 协议里是 0 / 1，界面上用勾选框 */
  get negate(): boolean {
    return this.data.Negate === 1;
  }
  set negate(value: boolean) {
    this.data.Negate = value ? 1 : 0;
  }

  /* ---------- PGM信息：Origin（图片左下角，定位图片） ---------- */

  get originX(): number | null {
    return this.data.Origin?.X ?? null;
  }
  set originX(value: number | null) {
    if (value == null) return;
    this.point('Origin').X = value;
    this.couple();
  }
  get originY(): number | null {
    return this.data.Origin?.Y ?? null;
  }
  set originY(value: number | null) {
    if (value == null) return;
    this.point('Origin').Y = value;
    this.couple();
  }
  get originZ(): number | null {
    return this.data.Origin?.Z ?? null;
  }
  set originZ(value: number | null) {
    if (value != null) this.point('Origin').Z = value;
  }
  get originCourse(): number | null {
    return this.data.Origin?.Course ?? null;
  }
  set originCourse(value: number | null) {
    if (value == null) return;
    this.point('Origin').Course = value;
    // 地图 +X 航向 = 图上方向 + 90，跟着同步
    if (this.data.OriginEnu) {
      this.data.OriginEnu.YawDeg = (((value + 90) % 360) + 360) % 360;
    }
    this.couple();
  }

  /* ---------- 原点信息：BirthPoint（图片左下角相对设备的偏移） ---------- */

  /**
   * BirthPoint 和 OriginEnu 是同一个设备点位的两种表示（偏移 / 经纬度）。
   * OriginEnu = Origin − BirthPoint：改 BirthPoint 时 OriginEnu 跟着重算
   */
  /** 图上方向（+Y）的航向 = Origin.Course */
  private heading(): number {
    return (((this.data.Origin?.Course ?? 0) % 360) + 360) % 360;
  }

  private couple() {
    let origin = this.data.Origin;
    let birth = this.data.BirthPoint;
    let enu = this.data.OriginEnu;
    if (!origin || !birth || !enu) {
      return;
    }
    let rad = (this.heading() * Math.PI) / 180;
    let x = birth.X ?? 0;
    let y = birth.Y ?? 0;
    // 图上 (x 向右, y 向上) → 东、北
    let east = x * Math.cos(rad) + y * Math.sin(rad);
    let north = -x * Math.sin(rad) + y * Math.cos(rad);
    let lat = (origin.Y * Math.PI) / 180;
    enu.Longitude = origin.X - east / (111320 * Math.cos(lat));
    enu.Latitude = origin.Y - north / 110540;
  }

  get birthX(): number | null {
    return this.data.BirthPoint?.X ?? null;
  }
  set birthX(value: number | null) {
    if (value == null) return;
    let birth = this.point('BirthPoint');
    if (birth.X === value) return;
    birth.X = value;
    this.couple();
  }
  get birthY(): number | null {
    return this.data.BirthPoint?.Y ?? null;
  }
  set birthY(value: number | null) {
    if (value == null) return;
    let birth = this.point('BirthPoint');
    if (birth.Y === value) return;
    birth.Y = value;
    this.couple();
  }
  get birthZ(): number | null {
    return this.data.BirthPoint?.Z ?? null;
  }
  set birthZ(value: number | null) {
    if (value != null) this.point('BirthPoint').Z = value;
  }
  get birthCourse(): number | null {
    return this.data.BirthPoint?.Course ?? null;
  }
  set birthCourse(value: number | null) {
    if (value != null) this.point('BirthPoint').Course = value;
  }

  /* ---------- 原点信息：OriginEnu（设备坐标 GPS） ---------- */

  get enuLatitude(): number | null {
    return this.data.OriginEnu?.Latitude ?? null;
  }
  set enuLatitude(value: number | null) {
    if (value != null) this.enu().Latitude = value;
  }
  get enuLongitude(): number | null {
    return this.data.OriginEnu?.Longitude ?? null;
  }
  set enuLongitude(value: number | null) {
    if (value != null) this.enu().Longitude = value;
  }
  get enuAltitude(): number | null {
    return this.data.OriginEnu?.Altitude ?? null;
  }
  set enuAltitude(value: number | null) {
    if (value != null) this.enu().Altitude = value;
  }
  get enuYaw(): number | null {
    return this.data.OriginEnu?.YawDeg ?? null;
  }
  set enuYaw(value: number | null) {
    if (value == null) return;
    this.enu().YawDeg = value;
    // 地图 +X 航向变了，图上方向跟着变，设备位置重算
    this.couple();
  }
  get enuTx(): number | null {
    return this.data.OriginEnu?.Tx ?? null;
  }
  set enuTx(value: number | null) {
    if (value != null) this.enu().Tx = value;
  }
  get enuTy(): number | null {
    return this.data.OriginEnu?.Ty ?? null;
  }
  set enuTy(value: number | null) {
    if (value != null) this.enu().Ty = value;
  }
}
