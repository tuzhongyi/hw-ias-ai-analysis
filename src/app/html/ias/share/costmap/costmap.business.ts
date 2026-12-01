import { Injectable } from '@angular/core';
import { Costmap2DPoint } from '../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { ArmRos2RequestService } from '../../../../common/data-core/requests/services/ros2/ros2.service';
import { GeoTool } from '../../../../common/tools/geo-tool/geo.tool';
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

  /** 可选的代价地图 */
  costmaps(): Promise<Costmap2D[]> {
    return this.service.costmap.all();
  }

  /** 增：创建代价地图（json + map 二进制 PGM） */
  create(data: Costmap2D, map: ArrayBuffer) {
    return this.service.costmap.create(this.to.payload(data), map);
  }

  /** 改 */
  update(data: Costmap2D) {
    return this.service.costmap.update(this.to.payload(data));
  }

  /** 删 */
  delete(id: string) {
    return this.service.costmap.delete(id);
  }

  /**
   * 加载：先取信息，再取 PGM。
   * 协议里二进制是单独一个接口（BinaryData），没法跟信息一起拿
   */
  async load(id: string): Promise<CostmapLoaded> {
    let data = await this.service.costmap.get(id);
    let binary = await this.service.costmap.binary.data(id);
    return { data, binary };
  }

  /**
   * 服务端 → 内存：BirthPoint 的经纬度从 WGS84 转成 GCJ02。
   * 会换掉 BirthPoint 的引用，不会改到调用方手里那份数据
   */
  localize(data: Costmap2D): Costmap2D {
    if (data.BirthPoint) {
      let birth = Object.assign(new Costmap2DPoint(), data.BirthPoint);
      let point = this.to.geo.gcj02(birth.X, birth.Y);
      birth.X = point[0];
      birth.Y = point[1];
      data.BirthPoint = birth;
    }
    return data;
  }

  /**
   * 选中列表里的一张代价地图，返回直接能交给地图的 Costmap2D。
   * 地图那边把 BinaryMD5 当 base64 的 PGM 数据解析，所以这里把
   * BinaryData 拉回来的二进制转成 base64 塞进去
   */
  async preview(id: string): Promise<Costmap2D> {
    let { data, binary } = await this.load(id);
    data.BinaryMD5 = this.to.convert(binary);
    return this.localize(data);
  }

  /** 只取 PGM 并转成 base64，给只拿到列表数据的地图用（比如详情页） */
  async base64(id: string): Promise<string> {
    let binary = await this.service.costmap.binary.data(id);
    return this.to.convert(binary);
  }

  private to = {
    /** ArrayBuffer → base64；分块拼接，避免几千万字符的长字符串相加 */
    convert: (binary: ArrayBuffer): string => {
      let bytes = new Uint8Array(binary);
      let chunks: string[] = [];
      let size = 8192;
      for (let i = 0; i < bytes.length; i += size) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + size)));
      }
      return window.btoa(chunks.join(''));
    },
    /**
     * 提交给服务端的副本：
     * - BinaryMD5 在页面上存的是 base64 的 PGM，协议里它是二进制数据的 MD5，清掉由服务端算
     * - BirthPoint 的经纬度在内存里是 GCJ02，提交前转回 WGS84
     */
    payload: (data: Costmap2D): Costmap2D => {
      let payload = ObjectTool.serialize(data, Costmap2D);
      payload.BinaryMD5 = undefined;
      // serialize 只复制顶层字段，BirthPoint 还是同一个对象，改之前先复制一份
      if (payload.BirthPoint) {
        let birth = Object.assign(new Costmap2DPoint(), payload.BirthPoint);
        let point = this.to.geo.wgs84(birth.X, birth.Y);
        birth.X = point[0];
        birth.Y = point[1];
        payload.BirthPoint = birth;
      }
      return payload;
    },
    geo: {
      /** GCJ02 → WGS84（内存 → 服务端） */
      wgs84: (longitude: number, latitude: number): [number, number] => {
        let x = longitude - GeoTool.point.offset.longitude;
        let y = latitude - GeoTool.point.offset.latitude;
        return GeoTool.point.convert.gcj02.to.wgs84(x, y);
      },

      /** WGS84 → GCJ02（服务端 → 内存），与 Costmap2DEnuOrigin 的 @Transform 一致 */
      gcj02: (longitude: number, latitude: number): [number, number] => {
        let position = GeoTool.point.convert.wgs84.to.gcj02(
          longitude,
          latitude,
        );
        return [
          position[0] + GeoTool.point.offset.longitude,
          position[1] + GeoTool.point.offset.latitude,
        ];
      },
    },
  };
}
