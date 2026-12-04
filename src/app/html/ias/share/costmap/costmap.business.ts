import { Injectable } from '@angular/core';
import { Costmap2D } from '../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { ArmRos2RequestService } from '../../../../common/data-core/requests/services/ros2/ros2.service';
import { ObjectTool } from '../../../../common/tools/object-tool/object.tool';

/** 从服务端加载回来的代价地图：信息 + PGM 二进制 */
export interface CostmapLoaded {
  data: Costmap2D;
  binary: ArrayBuffer;
}

/**
 * 代价地图的服务端读写：列表、预览、增删改，
 * 以及 BirthPoint 的 WGS84 / GCJ02 转换。
 * 系统模块和任务模块共用，不依赖任何页面
 */
@Injectable({
  providedIn: 'root',
})
export class CostmapBusiness {
  constructor(private service: ArmRos2RequestService) {}

  /**
   * 最近预览过的代价地图：一张 PGM 动辄几十 MB，
   * 列表里点来点去没必要每次都重新下载
   */
  private cache = new Map<string, CostmapLoaded>();

  /** 可选的代价地图 */
  costmaps(): Promise<Costmap2D[]> {
    return this.service.costmap.all();
  }

  /** 增：创建代价地图（json + map 二进制 PGM） */
  create(data: Costmap2D, map: ArrayBuffer) {
    this.cache.clear();
    return this.service.costmap.create(this.to.payload(data), map);
  }

  /** 改 */
  update(data: Costmap2D) {
    this.cache.clear();
    return this.service.costmap.update(this.to.payload(data));
  }

  /** 删 */
  delete(id: string) {
    this.cache.delete(id);
    return this.service.costmap.delete(id);
  }

  /**
   * 加载：信息和 PGM 是两个接口，但 id 已知，可以并发取，
   * 省掉一次串行等待（PGM 通常几十 MB，串行时等于白等一次往返）
   */
  async load(id: string): Promise<CostmapLoaded> {
    let start = performance.now();
    let [data, binary] = await Promise.all([
      this.service.costmap.get(id),
      this.service.costmap.binary.data(id),
    ]);
    console.debug(
      `[costmap] 下载 ${(performance.now() - start).toFixed(0)}ms，PGM ${(
        binary.byteLength / 1048576
      ).toFixed(1)}MB`,
    );
    return { data, binary };
  }

  /**
   * 服务端 → 内存：GPS 与坐标系的转换由 OriginEnu 上的 @Transform 完成，
   * BirthPoint 现在是地图米制坐标，不再需要额外处理。
   * 方法保留是为了调用方保持不变
   */
  localize(data: Costmap2D): Costmap2D {
    return data;
  }

  /**
   * 选中列表里的一张代价地图：信息和 PGM 分开返回。
   * 地图组件直接吃二进制，不做 base64 转来转去（只有创建时才需要原始二进制）
   */
  async preview(id: string): Promise<CostmapLoaded> {
    let cached = this.cache.get(id);
    if (cached) {
      return cached;
    }

    let loaded = await this.load(id);
    let result: CostmapLoaded = {
      data: this.localize(loaded.data),
      binary: loaded.binary,
    };
    this.cache.set(id, result);
    // 只留最近两张，别把几十 MB 的二进制全攒着
    if (this.cache.size > 2) {
      let first = this.cache.keys().next().value;
      if (first !== undefined) {
        this.cache.delete(first);
      }
    }
    return result;
  }

  /** 只取 PGM 二进制，给只拿到列表数据的地图用（比如详情页） */
  async binary(id: string): Promise<ArrayBuffer> {
    let cached = this.cache.get(id);
    if (cached) {
      return cached.binary;
    }
    return this.service.costmap.binary.data(id);
  }

  private to = {
    /**
     * 提交给服务端的副本：
     * BinaryMD5 在协议里是二进制数据的 MD5，页面不再拿它存图片，清掉由服务端按二进制算。
     * GPS 坐标的 GCJ02 → WGS84 由 OriginEnu 上的 @Transform 完成
     */
    payload: (data: Costmap2D): Costmap2D => {
      let payload = ObjectTool.serialize(data, Costmap2D);
      payload.BinaryMD5 = undefined;
      return payload;
    },
  };
}
