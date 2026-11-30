import { PromiseValue } from '../../../../view-models/value.promise';
import { EnumNameValue } from '../../../models/capabilities/enum-name-value.model';
import { CapabilityManager } from '../capability.manager';

export class SourceRos2CostmapManager {
  CostmapModes = new PromiseValue<EnumNameValue<number>[]>();
  CostmapFilterTypes = new PromiseValue<EnumNameValue<number>[]>();
  NavStrategies = new PromiseValue<EnumNameValue<number>[]>();

  constructor(private capability: CapabilityManager) {
    this.init();
  }

  private init() {
    this.capability.ros2.costmap.get().then((x) => {
      if (x.CostmapModes) {
        this.CostmapModes.set(x.CostmapModes);
      }
      if (x.CostmapFilterTypes) {
        this.CostmapFilterTypes.set(x.CostmapFilterTypes);
      }
      if (x.NavStrategies) {
        this.NavStrategies.set(x.NavStrategies);
      }
    });
  }
}
