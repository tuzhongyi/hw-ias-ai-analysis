import { AbstractUrl } from '../../abstract.url';

export class Ros2CostmapFilterUrl extends AbstractUrl {
  constructor(base: string) {
    super(`${base}/Filters`);
  }

  /** 协议 2.5.1.9 过滤层二进制数据，仅在 filter(costmapId) 下有效 */
  binary = {
    data: (type: number) => {
      return `${this.item(type)}/BinaryData`;
    },
  };
}
