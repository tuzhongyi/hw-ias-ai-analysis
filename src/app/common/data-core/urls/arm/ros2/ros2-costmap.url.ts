import { AbstractUrl } from '../../abstract.url';
import { Ros2CostmapFilterUrl } from './ros2-costmap-filter.url';

/** 协议 2.5.1 Ros2/Costmaps (代价地图) */
export class Ros2CostmapUrl extends AbstractUrl {
  constructor(base: string) {
    super(`${base}/Costmaps`);
  }

  capability() {
    return `${this.basic()}/Capability`;
  }

  binary = {
    data: (id: string) => {
      return `${this.item(id)}/BinaryData`;
    },
  };

  filter(id?: string) {
    let url = this.basic();
    if (id) {
      url = this.item(id);
    }
    return new Ros2CostmapFilterUrl(url);
  }
}
