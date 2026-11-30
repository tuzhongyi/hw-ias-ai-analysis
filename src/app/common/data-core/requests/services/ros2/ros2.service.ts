import { Injectable } from '@angular/core';
import { HowellHttpClient } from '../../howell-http.client';
import { ArmRos2CostmapRequestService } from './costmap/ros2-costmap.service';
import { ArmRos2InspectionTaskRequestService } from './inspection-task/ros2-inspection-task.service';

@Injectable({
  providedIn: 'root',
})
export class ArmRos2RequestService {
  constructor(private http: HowellHttpClient) {}

  private _costmap?: ArmRos2CostmapRequestService;
  public get costmap(): ArmRos2CostmapRequestService {
    if (!this._costmap) {
      this._costmap = new ArmRos2CostmapRequestService(this.http);
    }
    return this._costmap;
  }

  private _inspection?: { task: ArmRos2InspectionTaskRequestService };
  public get inspection(): { task: ArmRos2InspectionTaskRequestService } {
    if (!this._inspection) {
      this._inspection = {
        task: new ArmRos2InspectionTaskRequestService(this.http),
      };
    }
    return this._inspection;
  }
}
