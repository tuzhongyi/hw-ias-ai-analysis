import { CostmapGeoReference } from './system-module-costmap-local.geo.model';

/** map_*.geo.json 的解析与校验，结构见 system-module-costmap-local.geo.model */
export class SystemModuleCostmapLocalGeoParse {
  static parse(text: string): CostmapGeoReference {
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      throw new Error('地理配准文件不是合法的 JSON');
    }
    if (!value || typeof value !== 'object') {
      throw new Error('地理配准文件内容无效');
    }

    let geo = value as CostmapGeoReference;
    if (!geo.origin && !geo.odomToEnu) {
      throw new Error('地理配准文件缺少 origin / odomToEnu');
    }
    if (geo.origin) {
      if (
        !Number.isFinite(geo.origin.lat) ||
        !Number.isFinite(geo.origin.lon)
      ) {
        throw new Error('地理配准文件的 origin 无效');
      }
    }
    if (geo.anchor?.pgm) {
      let { col, row } = geo.anchor.pgm;
      if (!Number.isFinite(col) || !Number.isFinite(row)) {
        throw new Error('地理配准文件的 anchor.pgm 无效');
      }
    }
    if (geo.odomToEnu) {
      let { yawDeg, tx, ty } = geo.odomToEnu;
      if (
        !Number.isFinite(yawDeg) ||
        !Number.isFinite(tx) ||
        !Number.isFinite(ty)
      ) {
        throw new Error('地理配准文件的 odomToEnu 无效');
      }
    }
    return geo;
  }
}
