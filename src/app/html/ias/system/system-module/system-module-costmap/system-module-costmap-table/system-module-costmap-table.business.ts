import { Injectable } from '@angular/core';
import { GetCostmapsParams } from '../../../../../../common/data-core/requests/services/ros2/costmap/ros2-costmap.params';
import { ArmRos2RequestService } from '../../../../../../common/data-core/requests/services/ros2/ros2.service';
import { SystemModuleCostmapTableArgs } from './system-module-costmap-table.model';

@Injectable()
export class SystemModuleCostmapTableBusiness {
  constructor(private service: ArmRos2RequestService) {}

  async load(args: SystemModuleCostmapTableArgs) {
    let datas = await this.data(args);
    return datas;
  }

  private data(args: SystemModuleCostmapTableArgs) {
    let params = new GetCostmapsParams();
    params.Name = args.name;
    return this.service.costmap.all(params);
  }
}
