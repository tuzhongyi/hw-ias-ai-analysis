import { Injectable } from '@angular/core';
import { CapabilityManager } from '../capability.manager';
import { LocalCapability } from '../enums/enum-capability';
import { SourceAnalysisLLMManager } from './source-analysis-llm.manager';
import { SourceAnalysisServerManager } from './source-analysis-server.manager';
import { SourceAnalysisShopManager } from './source-analysis-shop.manager';
import { SourceDeviceManager } from './source-device.manager';
import { SourceEventManager } from './source-event.manager';
import { SourceRoadAreaManager } from './source-road-area.manager';
import { SourceRoadObjectManager } from './source-road-object.manager';
import { SourceRoadPointManager } from './source-road-point.manager';
import { SourceRoadSectionManager } from './source-road-section.manager';
import { SourceRos2CostmapManager } from './source-ros2-costmap.manager';
import { SourceRos2InspectionTaskManager } from './source-ros2-inspection-task.manager';
import { SourceSecurityManager } from './source-security.manager';

@Injectable({
  providedIn: 'root',
})
export class SourceManager {
  security: SourceSecurityManager;
  event: SourceEventManager;
  device: SourceDeviceManager;
  analysis: {
    server: SourceAnalysisServerManager;
    shop: SourceAnalysisShopManager;
    llm: SourceAnalysisLLMManager;
  };
  local = new LocalCapability();
  road: {
    section: SourceRoadSectionManager;
    object: SourceRoadObjectManager;
    area: SourceRoadAreaManager;
    point: SourceRoadPointManager;
  };
  ros2: {
    costmap: SourceRos2CostmapManager;
    inspection: {
      task: SourceRos2InspectionTaskManager;
    };
  };
  constructor(capability: CapabilityManager) {
    this.analysis = {
      server: new SourceAnalysisServerManager(capability),
      shop: new SourceAnalysisShopManager(capability),
      llm: new SourceAnalysisLLMManager(capability),
    };
    this.security = new SourceSecurityManager(capability);
    this.event = new SourceEventManager(capability);
    this.device = new SourceDeviceManager(capability);
    this.road = {
      section: new SourceRoadSectionManager(capability),
      object: new SourceRoadObjectManager(capability),
      point: new SourceRoadPointManager(capability),
      area: new SourceRoadAreaManager(capability),
    };
    this.ros2 = {
      costmap: new SourceRos2CostmapManager(capability),
      inspection: {
        task: new SourceRos2InspectionTaskManager(capability),
      },
    };
  }
}
