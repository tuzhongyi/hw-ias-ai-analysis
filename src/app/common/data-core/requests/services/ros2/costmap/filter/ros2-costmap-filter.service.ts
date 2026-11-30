import { instanceToPlain } from 'class-transformer';

import { ObjectTool } from '../../../../../../tools/object-tool/object.tool';
import { ServiceTool } from '../../../../../../tools/service-tool/service.tool';
import { Costmap2DFilter } from '../../../../../models/arm/ros2/costmap-2d-filter.model';
import { PagedList } from '../../../../../models/interface/page-list.model';
import { HowellResponse } from '../../../../../models/response';
import { ArmRos2Url } from '../../../../../urls/arm/ros2/ros2.url';
import { HowellHttpClient } from '../../../../howell-http.client';
import { HowellResponseProcess } from '../../../../service-process';
import { GetCostmapFiltersParams } from '../ros2-costmap.params';

/** 协议 2.5.1.6 ~ 2.5.1.9 代价地图过滤层 */
export class ArmRos2CostmapFilterRequestService {
  constructor(private http: HowellHttpClient) {}

  async get(id: string) {
    let url = ArmRos2Url.costmap.filter().item(id);
    return this.http.get<HowellResponse<Costmap2DFilter>>(url).then((x) => {
      return HowellResponseProcess.item(x, Costmap2DFilter);
    });
  }

  async create(data: Costmap2DFilter) {
    let url = ArmRos2Url.costmap.filter().basic();
    let _data = ObjectTool.serialize(data, Costmap2DFilter);
    let plain = instanceToPlain(_data);
    return this.http
      .post<HowellResponse<Costmap2DFilter>, any>(url, plain)
      .then((x) => {
        return HowellResponseProcess.item(x, Costmap2DFilter);
      });
  }

  async update(data: Costmap2DFilter) {
    let url = ArmRos2Url.costmap.filter().item(data.Id);
    let _data = ObjectTool.serialize(data, Costmap2DFilter);
    let plain = instanceToPlain(_data);
    return this.http
      .put<any, HowellResponse<Costmap2DFilter>>(url, plain)
      .then((x) => {
        return HowellResponseProcess.item(x, Costmap2DFilter);
      });
  }

  async delete(id: string) {
    let url = ArmRos2Url.costmap.filter().item(id);
    return this.http.delete<HowellResponse<Costmap2DFilter>>(url).then((x) => {
      return HowellResponseProcess.item(x, Costmap2DFilter);
    });
  }

  async list(
    params: GetCostmapFiltersParams,
  ): Promise<PagedList<Costmap2DFilter>> {
    let url = ArmRos2Url.costmap.filter().list();
    let plain = instanceToPlain(params);
    return this.http
      .post<HowellResponse<PagedList<Costmap2DFilter>>, any>(url, plain)
      .then((x) => {
        let paged = HowellResponseProcess.paged(x, Costmap2DFilter);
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

  async all(params: GetCostmapFiltersParams): Promise<Costmap2DFilter[]> {
    return ServiceTool.all((p) => {
      return this.list(p);
    }, params);
  }

  binary = {
    /** 获取过滤层二进制数据（PGM）；未设置该类型的区域时服务端返回 404 */
    data: async (costmapId: string, filterType: number) => {
      let url = ArmRos2Url.costmap.filter(costmapId).binary.data(filterType);
      return this.http.buffer(url);
    },
  };
}
