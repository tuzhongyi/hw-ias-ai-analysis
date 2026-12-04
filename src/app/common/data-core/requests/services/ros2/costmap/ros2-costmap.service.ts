import { instanceToPlain } from 'class-transformer';

import { ObjectTool } from '../../../../../tools/object-tool/object.tool';
import { ServiceTool } from '../../../../../tools/service-tool/service.tool';
import { Costmap2D } from '../../../../models/arm/ros2/costmap-2d.model';
import { CostmapCapability } from '../../../../models/capabilities/arm/ros2/costmap-capability.model';
import { PagedList } from '../../../../models/interface/page-list.model';
import { HowellResponse } from '../../../../models/response';
import { ArmRos2Url } from '../../../../urls/arm/ros2/ros2.url';
import { HowellHttpClient } from '../../../howell-http.client';
import { HowellResponseProcess } from '../../../service-process';
import { ArmRos2CostmapControlRequestService } from './control/ros2-costmap-control.service';
import { ArmRos2CostmapFilterRequestService } from './filter/ros2-costmap-filter.service';
import { GetCostmapsParams } from './ros2-costmap.params';

/** 协议 2.5.1 Ros2/Costmaps (代价地图) */
export class ArmRos2CostmapRequestService {
  constructor(private http: HowellHttpClient) {}

  async get(id: string) {
    let url = ArmRos2Url.costmap.item(id);
    return this.http.get<HowellResponse<Costmap2D>>(url).then((x) => {
      let item = HowellResponseProcess.item(x, Costmap2D);
      console.log('[costmap] 读取', {
        Origin: item.Origin,
        BirthPoint: item.BirthPoint,
        OriginEnu: item.OriginEnu,
      });
      return item;
    });
  }

  /** 创建代价地图（Form-Data：json + map 二进制 PGM） */
  async create(data: Costmap2D, map: ArrayBuffer) {
    let url = ArmRos2Url.costmap.basic();
    let form = this.convert(data, map);
    return this.http
      .post<HowellResponse<Costmap2D>, any>(url, form)
      .then((x) => {
        return HowellResponseProcess.item(x, Costmap2D);
      });
  }

  private convert(data: Costmap2D, map: ArrayBuffer): FormData {
    let form = new FormData();

    let _data = ObjectTool.serialize(data, Costmap2D);
    let plain: Record<string, any> = instanceToPlain(_data);
    console.log('[costmap] 提交', {
      Origin: plain['Origin'],
      BirthPoint: plain['BirthPoint'],
      OriginEnu: plain['OriginEnu'],
    });
    form.append('json', JSON.stringify(plain));

    let blob = new Blob([map]);
    form.append('map', blob);

    return form;
  }

  async update(data: Costmap2D) {
    let url = ArmRos2Url.costmap.item(data.Id);
    let _data = ObjectTool.serialize(data, Costmap2D);
    let plain = instanceToPlain(_data);
    return this.http
      .put<any, HowellResponse<Costmap2D>>(url, plain)
      .then((x) => {
        return HowellResponseProcess.item(x, Costmap2D);
      });
  }

  async delete(id: string) {
    let url = ArmRos2Url.costmap.item(id);
    return this.http.delete<HowellResponse<Costmap2D>>(url).then((x) => {
      return HowellResponseProcess.item(x, Costmap2D);
    });
  }

  async list(params: GetCostmapsParams): Promise<PagedList<Costmap2D>> {
    let url = ArmRos2Url.costmap.list();
    let plain = instanceToPlain(params);
    return this.http
      .post<HowellResponse<PagedList<Costmap2D>>, any>(url, plain)
      .then((x) => {
        let paged = HowellResponseProcess.paged(x, Costmap2D);
        if (
          paged.Page.PageCount > 0 &&
          paged.Page.PageIndex > paged.Page.PageCount
        ) {
          params.PageIndex = paged.Page.PageCount;
          return this.list(params);
        }
        return paged;
      });
  }

  async all(params: GetCostmapsParams = new GetCostmapsParams()) {
    return ServiceTool.all((p) => {
      return this.list(p);
    }, params);
  }

  async capability() {
    let url = ArmRos2Url.costmap.capability();
    return this.http.get<HowellResponse<CostmapCapability>>(url).then((x) => {
      return HowellResponseProcess.item(x, CostmapCapability);
    });
  }

  /** 获取代价地图二进制数据（PGM） */

  binary = {
    data: async (id: string) => {
      let url = ArmRos2Url.costmap.binary.data(id);
      return this.http.buffer(url);
    },
  };

  /** 协议 2.5.3 直接控制（WebSocket） */
  private _control?: ArmRos2CostmapControlRequestService;
  public get control(): ArmRos2CostmapControlRequestService {
    if (!this._control) {
      this._control = new ArmRos2CostmapControlRequestService();
    }
    return this._control;
  }

  private _filter?: ArmRos2CostmapFilterRequestService;
  public get filter(): ArmRos2CostmapFilterRequestService {
    if (!this._filter) {
      this._filter = new ArmRos2CostmapFilterRequestService(this.http);
    }
    return this._filter;
  }
}
