import { plainToInstance } from 'class-transformer';
import { Costmap2DEnuOrigin } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-enu-origin.model';
import { Costmap2DPoint } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { GeoTool } from '../../../../../../../common/tools/geo-tool/geo.tool';
import { PGMTool } from '../system-module-costmap.pgm';
import { CostmapGeoTool } from './system-module-costmap-local.geo';
import {
  CostmapGeoAnchor,
  CostmapGeoOrigin,
  CostmapGeoReference,
  CostmapGeoTransform,
  SystemModuleCostmapLocalLoaded,
  SystemModuleCostmapLocalSource,
} from './system-module-costmap-local.model';

/**
 * 本地代价地图：用选中的 PGM + map_*.geo.json 拼出一份 Costmap2D，
 * 一份点「加载」就能在地图上看，点「保存」还能直接建到服务端。
 */
export class SystemModuleCostmapLocal {
  private source?: SystemModuleCostmapLocalSource;
  private geo?: CostmapGeoReference;

  /**
   * 加载选中的文件，返回转换出来的代价地图。
   * 一次可以选 PGM + geo.json（顺序无所谓），只选其中一个也行：
   * 先选 PGM 用默认位姿，之后再补 geo.json 会与上次的结果合并。
   */
  async load(
    files: File[],
  ): Promise<SystemModuleCostmapLocalLoaded | undefined> {
    for (let file of files) {
      let name = file.name.toLowerCase();
      if (name.endsWith('.pgm')) {
        await this.upload_pgm(file);
      } else if (name.endsWith('.json')) {
        await this.upload_geo(file);
      }
    }
    return this.build();
  }

  private async upload_pgm(file: File) {
    let binary = await file.arrayBuffer();
    try {
      let pgm = PGMTool.parse(binary);
      this.source = { name: file.name, binary, pgm };
    } catch (e) {
      console.error('[costmap] PGM 解析失败', e);
    }
  }

  private async upload_geo(file: File) {
    let text = await file.text();
    try {
      this.geo = CostmapGeoTool.parse(text);
    } catch (e) {
      console.error('[costmap] 地理配准文件解析失败', e);
    }
  }

  private build(): SystemModuleCostmapLocalLoaded | undefined {
    if (!this.source) {
      return undefined;
    }
    return {
      data: this.simulate(this.source, this.geo),
      binary: this.source.binary,
    };
  }

  /** ArrayBuffer → base64；分块拼接，避免几千万字符的长字符串相加 */
  private convert(binary: ArrayBuffer): string {
    let bytes = new Uint8Array(binary);
    let chunks: string[] = [];
    let size = 8192;
    for (let i = 0; i < bytes.length; i += size) {
      chunks.push(String.fromCharCode(...bytes.subarray(i, i + size)));
    }
    return window.btoa(chunks.join(''));
  }

  /**
   * 用 PGM 拼一份 Costmap2D：
   * - BinaryMD5：PGM 二进制转成 base64，地图侧按它还原成图片
   *   （保存到服务端前会清掉，真正的 MD5 由服务端按二进制算）
   * - Width / Height：像素数 × Resolution
   * - OriginEnu：有 geo.json 就按它填（origin 的经纬度、海拔、odomToEnu 的偏航）
   * - Origin：geo.json 的 anchor.pgm 给的「ENU(0,0) 在第几行第几列」
   */
  private simulate(
    source: SystemModuleCostmapLocalSource,
    geo?: CostmapGeoReference,
  ): Costmap2D {
    let resolution = geo?.anchor?.pgm?.resolutionM ?? 0.1;
    let pgm = source.pgm;

    let data = new Costmap2D();
    data.Id = '';
    data.Name = geo?.name ?? source.name.replace(/\.pgm$/i, '');
    data.Enabled = true;
    data.BinaryMD5 = this.convert(source.binary);
    data.Resolution = resolution;

    let anchor = geo?.anchor;
    let row = anchor?.pgm?.row ?? 0;
    let col = anchor?.pgm?.col ?? 0;
    // odomToEnu 是 map→ENU（点位朝向 + 位置），enuToOdom 是反变换，
    // yaw 方向相反，只有在前者缺失时才勉强用它
    let transform = geo?.odomToEnu ?? geo?.enuToOdom;

    // BirthPoint：图片原点（左上角像素）的经纬度（X 经度、Y 纬度），
    // 从地图原点的经纬度 + 像素(0,0) 相对地图原点的位移推算
    data.BirthPoint = new Costmap2DPoint();
    let birth = this.birth(anchor, resolution, transform);
    if (birth) {
      data.BirthPoint.X = this.round(birth[0], 7);
      data.BirthPoint.Y = this.round(birth[1], 7);
    }
    // Course：图的“上方”相对正北的顺时针角（0 = 上北、不旋转）。
    // geo 的 yawDeg 是 map+X 相对正东的逆时针角，图上方的 map+Y 比它超前 90°，
    // 换成偏北角就是 −yawDeg
    data.BirthPoint.Course = transform
      ? this.round((360 - (transform.yawDeg % 360)) % 360, 3)
      : 0;

    // Origin：地图坐标原点在 PGM 里的像素（X 行、Y 列），寻址时用；
    // Course 是这个点位的初始朝向（地图 x 轴方向），
    // 相对正东的逆时针角 yawDeg 换成相对正北的顺时针角就是 90 − yawDeg
    data.Origin = new Costmap2DPoint();
    data.Origin.X = row;
    data.Origin.Y = col;
    data.Origin.Course = transform
      ? this.round((90 - (transform.yawDeg % 360) + 360) % 360, 3)
      : 0;

    // OriginEnu：地图坐标原点的 GPS；老文件没有 anchor 时拿 origin（ENU 原点）顶上
    let position = anchor?.mapOriginLatLon ?? geo?.origin;
    if (position) {
      data.OriginEnu = this.enu(position, transform);
    }

    // 像素 × 分辨率会拖出 682.4000000000001 这种尾巴，保留两位小数
    data.Width = Math.round(pgm.width * resolution * 100) / 100;
    data.Height = Math.round(pgm.height * resolution * 100) / 100;

    data.Negate = 0;
    data.OccupiedThresh = 0.65;
    data.FreeThresh = 0.25;
    data.Mode = 1;
    data.NavStrategy = 0;
    data.NavReplanHz = 1;
    data.CreationTime = new Date();
    data.UpdateTime = new Date();

    return data;
  }

  /**
   * 图片原点（左上角像素）的经纬度：地图原点经纬度 + 像素(0,0) 相对地图原点的位移。
   * geo.json 是 WGS84，这里顺带折成本系统内存里的 GCJ02，地图拿来直接用
   */
  private birth(
    anchor: CostmapGeoAnchor | undefined,
    resolution: number,
    transform?: CostmapGeoTransform,
  ): [number, number] | undefined {
    let geo = anchor?.mapOriginLatLon;
    if (!geo) {
      return undefined;
    }

    // 像素(0,0) 相对地图原点的世界坐标（米）：列向左、行向上
    let mx = -(anchor?.pgm?.col ?? 0) * resolution;
    let my = (anchor?.pgm?.row ?? 0) * resolution;

    let rad = ((transform?.yawDeg ?? 0) * Math.PI) / 180;
    let cos = Math.cos(rad);
    let sin = Math.sin(rad);
    let east = mx * cos - my * sin;
    let north = mx * sin + my * cos;

    let metersPerLatitude = 111320;
    let metersPerLongitude =
      metersPerLatitude * Math.cos((geo.lat * Math.PI) / 180);
    let longitude = geo.lon + east / metersPerLongitude;
    let latitude = geo.lat + north / metersPerLatitude;

    let position = GeoTool.point.convert.wgs84.to.gcj02(longitude, latitude);
    return [
      position[0] + GeoTool.point.offset.longitude,
      position[1] + GeoTool.point.offset.latitude,
    ];
  }

  /** 保留 n 位小数，去掉 682.4000000000001 这种浮点尾巴 */
  private round(value: number, digits = 2): number {
    let base = Math.pow(10, digits);
    return Math.round(value * base) / base;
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
}
