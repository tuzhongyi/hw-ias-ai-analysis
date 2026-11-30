import { Injectable } from '@angular/core';
import { AnalysisServerCapability } from '../../models/arm/analysis/analysis-server-capability.model';
import { DeviceCapability } from '../../models/capabilities/arm/device-capability.model';
import { NetworkCapability } from '../../models/capabilities/arm/network-capability.model';
import { SecurityCapability } from '../../models/capabilities/arm/security-capability.model';

import { PromiseValue } from '../../../view-models/value.promise';
import { AnalysisShopCapability } from '../../models/arm/analysis/analysis-shop-capability.model';
import { AnalysisLLMCapability } from '../../models/arm/analysis/llm/analysis-llm-capability.model';
import { EventCapability } from '../../models/capabilities/arm/event/event-capability.model';
import { RoadAreaCapability } from '../../models/capabilities/arm/geographic/road-area-capability.model';
import { RoadObjectCapability } from '../../models/capabilities/arm/geographic/road-object-capability.model';
import { RoadPointCapability } from '../../models/capabilities/arm/geographic/road-point-capability.model';
import { RoadSectionCapability } from '../../models/capabilities/arm/geographic/road-section-capability.model';
import { CostmapCapability } from '../../models/capabilities/arm/ros2/costmap-capability.model';
import { InspectionTaskCapability } from '../../models/capabilities/arm/ros2/inspection-task-capability.model';
import { ArmAnalysisRequestService } from '../services/analysis/analysis.service';
import { ArmGeographicRequestService } from '../services/geographic/geographic.service';
import { ArmRos2RequestService } from '../services/ros2/ros2.service';
import { ArmSystemRequestService } from '../services/system/system.service';

@Injectable({
  providedIn: 'root',
})
export class CapabilityManager {
  analysis = {
    server: new PromiseValue<AnalysisServerCapability>(),
    shop: new PromiseValue<AnalysisShopCapability>(),
    llm: new PromiseValue<AnalysisLLMCapability>(),
  };
  device = new PromiseValue<DeviceCapability>();
  security = new PromiseValue<SecurityCapability>();
  network = new PromiseValue<NetworkCapability>();
  event = new PromiseValue<EventCapability>();
  road = {
    section: new PromiseValue<RoadSectionCapability>(),
    point: new PromiseValue<RoadPointCapability>(),
    object: new PromiseValue<RoadObjectCapability>(),
    area: new PromiseValue<RoadAreaCapability>(),
  };
  ros2 = {
    costmap: new PromiseValue<CostmapCapability>(),
    inspection: {
      task: new PromiseValue<InspectionTaskCapability>(),
    },
  };

  // inputproxy = new PromiseValue<InputProxyCapability>();

  constructor(
    system: ArmSystemRequestService,
    analysis: ArmAnalysisRequestService,
    geo: ArmGeographicRequestService,
    ros2: ArmRos2RequestService,
  ) {
    this.service = {
      system,
      analysis,
      geo,
      ros2,
    };
    this.init();
  }

  private service: {
    system: ArmSystemRequestService;
    analysis: ArmAnalysisRequestService;
    geo: ArmGeographicRequestService;
    ros2: ArmRos2RequestService;
  };

  private init() {
    this.service.system.capability().then((x) => {
      this.device.set(x);
    });
    this.service.system.security.capability().then((x) => {
      this.security.set(x);
    });
    this.service.system.network.capability().then((x) => {
      this.network.set(x);
    });
    this.service.system.event.capability().then((x) => {
      this.event.set(x);
    });
    // this.service.system.input.proxy.capability().then((x) => {
    //   this.inputproxy.set(x);
    // });
    this.service.analysis.server.capability().then((x) => {
      this.analysis.server.set(x);
    });
    this.service.analysis.shop.capability().then((x) => {
      this.analysis.shop.set(x);
    });
    this.service.analysis.llm.capability().then((x) => {
      this.analysis.llm.set(x);
    });
    this.service.geo.road.section.capability().then((x) => {
      this.road.section.set(x);
    });
    this.service.geo.road.point.capability().then((x) => {
      this.road.point.set(x);
    });
    this.service.geo.road.object.capability().then((x) => {
      this.road.object.set(x);
    });
    this.service.geo.road.area.capability().then((x) => {
      this.road.area.set(x);
    });
    this.service.ros2.costmap.capability().then((x) => {
      this.ros2.costmap.set(x);
    });
    this.service.ros2.inspection.task.capability().then((x) => {
      this.ros2.inspection.task.set(x);
    });
  }
}
