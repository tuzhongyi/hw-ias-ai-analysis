import { instanceToPlain } from 'class-transformer';

import { ObjectTool } from '../../../../../tools/object-tool/object.tool';
import { ServiceTool } from '../../../../../tools/service-tool/service.tool';
import { InspectionTaskExecution } from '../../../../models/arm/ros2/inspection-task-execution.model';
import { InspectionTask } from '../../../../models/arm/ros2/inspection-task.model';
import { InspectionTaskCapability } from '../../../../models/capabilities/arm/ros2/inspection-task-capability.model';
import { PagedList } from '../../../../models/interface/page-list.model';
import { HowellResponse } from '../../../../models/response';
import { ArmRos2Url } from '../../../../urls/arm/ros2/ros2.url';
import { HowellHttpClient } from '../../../howell-http.client';
import { HowellResponseProcess } from '../../../service-process';
import {
  GetInspectionTaskExecutionsParams,
  GetInspectionTasksParams,
} from './ros2-inspection-task.params';

/** 协议 2.5.2 Ros2/InspectionTasks (巡查任务) */
export class ArmRos2InspectionTaskRequestService {
  constructor(private http: HowellHttpClient) {}

  async get(id: string) {
    let url = ArmRos2Url.inspectionTask.item(id);
    return this.http.get<HowellResponse<InspectionTask>>(url).then((x) => {
      return HowellResponseProcess.item(x, InspectionTask);
    });
  }

  async create(data: InspectionTask) {
    let url = ArmRos2Url.inspectionTask.basic();
    let _data = ObjectTool.serialize(data, InspectionTask);
    let plain = instanceToPlain(_data);
    return this.http
      .post<HowellResponse<InspectionTask>, any>(url, plain)
      .then((x) => {
        return HowellResponseProcess.item(x, InspectionTask);
      });
  }

  async update(data: InspectionTask) {
    let url = ArmRos2Url.inspectionTask.item(data.Id);
    let _data = ObjectTool.serialize(data, InspectionTask);
    let plain = instanceToPlain(_data);
    return this.http
      .put<any, HowellResponse<InspectionTask>>(url, plain)
      .then((x) => {
        return HowellResponseProcess.item(x, InspectionTask);
      });
  }

  async delete(id: string) {
    let url = ArmRos2Url.inspectionTask.item(id);
    return this.http.delete<HowellResponse<InspectionTask>>(url).then((x) => {
      return HowellResponseProcess.item(x, InspectionTask);
    });
  }

  async list(
    params: GetInspectionTasksParams = new GetInspectionTasksParams(),
  ): Promise<PagedList<InspectionTask>> {
    let url = ArmRos2Url.inspectionTask.list();
    let plain = instanceToPlain(params);
    return this.http
      .post<HowellResponse<PagedList<InspectionTask>>, any>(url, plain)
      .then((x) => {
        let paged = HowellResponseProcess.paged(x, InspectionTask);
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

  async all(params: GetInspectionTasksParams = new GetInspectionTasksParams()) {
    return ServiceTool.all((p) => {
      return this.list(p);
    }, params);
  }

  async capability() {
    let url = ArmRos2Url.inspectionTask.capability();
    return this.http
      .get<HowellResponse<InspectionTaskCapability>>(url)
      .then((x) => {
        return HowellResponseProcess.item(x, InspectionTaskCapability);
      });
  }

  /** 协议 2.5.2.5 执行巡查任务，返回执行中的任务 */
  async execute(id: string) {
    let url = ArmRos2Url.inspectionTask.execute(id);
    return this.http.post<HowellResponse<InspectionTask>>(url).then((x) => {
      return HowellResponseProcess.item(x, InspectionTask);
    });
  }

  /** 协议 2.5.2.6 ~ 2.5.2.7 巡查任务执行情况 */
  execution = {
    get: async (id: string) => {
      let url = ArmRos2Url.inspectionTask.execution(id);
      return this.http
        .get<HowellResponse<InspectionTaskExecution>>(url)
        .then((x) => {
          return HowellResponseProcess.item(x, InspectionTaskExecution);
        });
    },
    list: async (
      params: GetInspectionTaskExecutionsParams,
    ): Promise<PagedList<InspectionTaskExecution>> => {
      // 协议里写的是 GET + 请求体，浏览器（XHR）发不出带 body 的 GET，
      // 这里跟其它 List 接口一样用 POST
      let url = ArmRos2Url.inspectionTask.executions();
      let plain = instanceToPlain(params);
      return this.http
        .post<HowellResponse<PagedList<InspectionTaskExecution>>, any>(
          url,
          plain,
        )
        .then((x) => {
          let paged = HowellResponseProcess.paged(x, InspectionTaskExecution);
          if (
            paged.Page.PageCount > 0 &&
            paged.Page.PageIndex > paged.Page.PageCount
          ) {
            params.PageIndex = paged.Page.PageCount;
            return this.execution.list(params);
          }
          return paged;
        });
    },
  };
}
