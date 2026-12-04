import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { PGMTool } from '../../../../../share/costmap/pgm.tool';
import { SystemModuleCostmapLocalGeoBusiness } from './geo/system-module-costmap-local.geo.business';
import { CostmapGeoReference } from './geo/system-module-costmap-local.geo.model';
import { SystemModuleCostmapLocalGeoParse } from './geo/system-module-costmap-local.geo.parse';
import {
  SystemModuleCostmapLocalLoaded,
  SystemModuleCostmapLocalSource,
} from './system-module-costmap-local.model';
import { SystemModuleCostmapLocalYamlBusiness } from './yaml/system-module-costmap-local.yaml.business';
import { SystemModuleCostmapLocalYaml } from './yaml/system-module-costmap-local.yaml.model';
import { SystemModuleCostmapLocalYamlParse } from './yaml/system-module-costmap-local.yaml.parse';

/**
 * 本地代价地图：用选中的 PGM +（map_*.geo.json 或 map.yaml）拼出一份 Costmap2D，
 * 点「加载」就能在地图上看，点「保存」还能直接建到服务端。
 *
 * geo / yaml 的解析和转换分别放在 geo、yaml 两个文件夹里；
 * 这里只负责收文件、拼公共字段，再按有没有 geo.json 分发。
 */
export class SystemModuleCostmapLocal {
  private source?: SystemModuleCostmapLocalSource;
  private geo?: CostmapGeoReference;
  private yaml?: SystemModuleCostmapLocalYaml;

  private geobusiness = new SystemModuleCostmapLocalGeoBusiness();
  private yamlbusiness = new SystemModuleCostmapLocalYamlBusiness();

  /**
   * 加载选中的文件，返回转换出来的代价地图。
   * 一次可以选 PGM + geo.json / map.yaml（顺序无所谓），只选其中一个也行：
   * 先选 PGM 用默认位姿，之后再补配准文件会与上次的结果合并。
   */
  async load(
    files: File[],
    /** 管理页地图的当前中心：没有 geo.json 时图片就摆在这里 */
    center?: [number, number],
  ): Promise<SystemModuleCostmapLocalLoaded | undefined> {
    for (let file of files) {
      let name = file.name.toLowerCase();
      if (name.endsWith('.pgm')) {
        await this.upload_pgm(file);
      } else if (name.endsWith('.json')) {
        await this.upload_geo(file);
      } else if (name.endsWith('.yaml') || name.endsWith('.yml')) {
        await this.upload_yaml(file);
      }
    }
    return this.build(center);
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
      this.geo = SystemModuleCostmapLocalGeoParse.parse(text);
    } catch (e) {
      console.error('[costmap] 地理配准文件解析失败', e);
    }
  }

  private async upload_yaml(file: File) {
    let text = await file.text();
    try {
      this.yaml = SystemModuleCostmapLocalYamlParse.parse(text);
    } catch (e) {
      console.error('[costmap] map.yaml 解析失败', e);
    }
  }

  private build(
    center?: [number, number],
  ): SystemModuleCostmapLocalLoaded | undefined {
    if (!this.source) {
      return undefined;
    }
    return {
      data: this.simulate(this.source, center, this.geo),
      binary: this.source.binary,
      // 没有 geo.json：图片位置可调整
      unlocated: !this.geo,
    };
  }

  /**
   * 用 PGM 拼一份 Costmap2D（只有信息，图片二进制单独返回）：
   * - Resolution / Negate / 阈值：优先用 map.yaml，其次用默认值
   * - Width / Height：像素数
   * - Origin / BirthPoint / OriginEnu：具体摆放交给 geo / yaml 各自的 business
   */
  private simulate(
    source: SystemModuleCostmapLocalSource,
    center?: [number, number],
    geo?: CostmapGeoReference,
  ): Costmap2D {
    let yaml = this.yaml;
    // 分辨率描述的是选中的这张 PGM：yaml 是它的配套文件，优先用 yaml；没有再用 geo
    let resolution = yaml?.resolution ?? geo?.anchor?.pgm?.resolutionM ?? 0.1;
    let pgm = source.pgm;

    let data = new Costmap2D();
    data.Id = '';
    data.Name = geo?.name ?? source.name.replace(/\.pgm$/i, '');
    data.Enabled = true;
    data.Resolution = resolution;
    data.Negate = yaml?.negate ?? 0;
    data.OccupiedThresh = yaml?.occupied_thresh ?? 0.65;
    data.FreeThresh = yaml?.free_thresh ?? 0.25;
    data.Mode = 1;
    // NavigationStrategy 枚举只有 1 室内 / 2 室外 / 3 复合，没有 0
    data.NavStrategy = 1;
    data.NavReplanHz = 1;
    data.CreationTime = new Date();
    data.UpdateTime = new Date();

    // 协议：Width / Height 是像素数
    data.Width = pgm.width;
    data.Height = pgm.height;

    if (geo) {
      // geo.json：Origin / BirthPoint / OriginEnu 都由 geo 推算
      this.geobusiness.convert(data, geo);
    } else {
      // 只有 map.yaml：Origin 存管理页中心的经纬度，设备点位由 yaml 的偏移反推
      this.yamlbusiness.convert(data, yaml, center);
    }

    return data;
  }
}
