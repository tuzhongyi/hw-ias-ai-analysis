import { Type } from 'class-transformer';
import { IModel } from '../../../interface/model.interface';
import { EnumNameValue } from '../../enum-name-value.model';

/**	CostmapCapability (代价地图能力)	*/
export class CostmapCapability implements IModel {
  /**	EnumNameValue[]	代价地图模式	M	R */
  @Type(() => EnumNameValue<number>)
  CostmapModes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	代价地图过滤层类型	M	R */
  @Type(() => EnumNameValue<number>)
  CostmapFilterTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	导航策略	M	R */
  @Type(() => EnumNameValue<number>)
  NavStrategies!: EnumNameValue<number>[];
  /**	Int32	禁止区域占据像素值：默认：0	M	R */
  KeepoutOccupiedPixel!: number;
  /**	Int32	禁止区域未知像素值，默认：128	M	R */
  KeepoutUnknownPixel!: number;
  /**	Double	禁止区域占据阈值，默认：0.65	M	R */
  KeepoutOccupiedThresh!: number;
  /**	Double	禁止区域空闲阈值，默认：0.25	M	R */
  KeepoutFreeThresh!: number;
  /**	Double	限速和分区掩膜使用 scale，阈值拉满，亮度线性对应 0 到 100。默认：1.0	M	R */
  ScaleOccupiedThresh!: number;
  /**	Double	限速和分区掩膜使用 scale，阈值拉满，亮度线性对应 0 到 100。默认：0.0	M	R */
  ScaleFreeThresh!: number;
  /**	Int32	圈外不限速，scale 模式下栅格值必须是 0。默认：255	M	R */
  SpeedClearPixel!: number;
  /**	Int32	圈内像素值。分区圈内要让 BinaryFilter 越过默认阈值 50，栅格值取 100。默认：0	M	R */
  ZoneInsidePixel!: number;
  /**	Int32	圈外像素值。默认：255	M	R */
  ZoneOutsidePixel!: number;
  /**	Double	二进制反转阈值：默认：50.0	M	R */
  BinaryFlipThresh!: number;
}
