import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { PGMPixels } from '../../../../../share/costmap/pgm.tool';

/** 选中的 PGM 原文件 */
export interface SystemModuleCostmapLocalSource {
  name: string;
  binary: ArrayBuffer;
  pgm: PGMPixels;
}

/** 本地加载的结果 */
export interface SystemModuleCostmapLocalLoaded {
  /** 转换出来的代价地图信息（不含图片，图片用下面的 binary） */
  data: Costmap2D;
  /** PGM 原始二进制，保存到服务端时原样提交 */
  binary: ArrayBuffer;
  /** 没有 geo.json、只有 map.yaml 时：位置未知，需要拖拽/旋转/缩放去摆放 */
  unlocated: boolean;
}
