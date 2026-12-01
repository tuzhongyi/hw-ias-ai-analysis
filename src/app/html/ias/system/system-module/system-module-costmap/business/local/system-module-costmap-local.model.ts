import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { PGMPixels } from '../../../../../share/costmap/pgm.tool';

/** 选中的 PGM 原文件 */
export interface SystemModuleCostmapLocalSource {
  name: string;
  binary: ArrayBuffer;
  pgm: PGMPixels;
}

/** 本地加载的结果 */
export interface SystemModuleCostmapLocalLoaded {
  /** 转换出来的代价地图信息（图片数据在 BinaryMD5 里，base64） */
  data: Costmap2D;
  /** PGM 原始二进制，保存到服务端时原样提交 */
  binary: ArrayBuffer;
}

/** map_*.geo.json 里的 ENU 原点（WGS84） */
export interface CostmapGeoOrigin {
  lat: number;
  lon: number;
  altM?: number;
}

/** 建图端给出的 map → ENU 变换：yaw 为 map+X 相对正东的逆时针角 */
export interface CostmapGeoTransform {
  yawDeg: number;
  /** X 轴偏差（米） */
  tx: number;
  /** Y 轴偏差（米） */
  ty: number;
}

/** 建图起点（地图坐标 0,0）的落点信息 */
export interface CostmapGeoAnchor {
  /** 地图坐标(0,0) 在 ENU 里的位置（米，通常几厘米） */
  mapOriginEnu?: { e: number; n: number };
  mapOriginLatLon?: CostmapGeoOrigin;
  /** map+X 相对正东的逆时针角，与 odomToEnu.yawDeg 同值 */
  yawDeg?: number;
  /**
   * 地图坐标(0,0) 落在 PGM 的哪个像素：
   * col 列、row 行，都从左上角数，行号向下。
   * 正好就是 Costmap2D.Origin 要的行列
   */
  pgm?: {
    col: number;
    row: number;
    /** 与 PGM 实际尺寸一致，用来核对选中的图对不对 */
    width?: number;
    height?: number;
    resolutionM?: number;
  };
  note?: string;
}

/**
 * map_*.geo.json：建图端导出的地理配准结果。
 * 与 Costmap2DEnuOrigin 的对应关系——
 * origin → Latitude / Longitude / Altitude，
 * odomToEnu.yawDeg → YawDeg，
 * odomToEnu.tx / ty → 原点相对 origin 的偏差，叠加进经纬度。
 */
export interface CostmapGeoReference {
  name?: string;
  writtenUtc?: string;
  origin?: CostmapGeoOrigin;
  enuFrame?: string;
  /** 建图起点的落点，含 PGM 像素位置（新版文件才有） */
  anchor?: CostmapGeoAnchor;
  /** 已把回灌修正乘回 map→ENU 的最终结果，Raw 那份不用 */
  odomToEnu?: CostmapGeoTransform;
  /** 未乘回灌修正的原始结果，只用于点位对照 */
  odomToEnuRaw?: CostmapGeoTransform;
  enuToOdom?: CostmapGeoTransform;
  /** 建图过程中的修正记录 */
  mapCorrections?: {
    rebase?: CostmapGeoTransform;
    refeed?: CostmapGeoTransform;
  };
  state?: string;
  aligned?: boolean;
  geoRefTrusted?: boolean;
  geoRefQuality?: string;
}
