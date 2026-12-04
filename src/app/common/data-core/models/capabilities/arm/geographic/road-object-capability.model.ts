import { Type } from 'class-transformer';
import { IModel } from '../../../interface/model.interface';
import { EnumNameValue } from '../../enum-name-value.model';

/**	RoadObjectCapability (道路固件能力)	*/
export class RoadObjectCapability implements IModel {
  /**	EnumNameValue[]	道路固件类型	M	*/
  @Type(() => EnumNameValue<number>)
  ObjectTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	道路部件事件类型	M	R */
  @Type(() => EnumNameValue<number>)
  EventTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	图片采集方案	M	R */
  @Type(() => EnumNameValue<number>)
  ImageSamplingPlans!: EnumNameValue<number>[];
  /**	EnumNameValue[]	道路部件状态	M	R */
  @Type(() => EnumNameValue<number>)
  ObjectStates!: EnumNameValue<number>[];
  /**	Int32	最小的部件消失次数	M	R */
  MinDisappearTimes!: number;
  /**	EnumNameValue[]	线段道路部件类型	M	R */
  @Type(() => EnumNameValue<number>)
  LineObjectTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	点道路部件类型	M	R */
  @Type(() => EnumNameValue<number>)
  PointObjectTypes!: EnumNameValue<number>[];
}
