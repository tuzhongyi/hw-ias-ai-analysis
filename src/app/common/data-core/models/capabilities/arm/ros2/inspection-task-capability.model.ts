import { Type } from 'class-transformer';
import { IModel } from '../../../interface/model.interface';
import { EnumNameValue } from '../../enum-name-value.model';

/**	InspectionTaskCapability (巡查任务能力)	*/
export class InspectionTaskCapability implements IModel {
  /**	EnumNameValue[]	巡查任务类型	M	R */
  @Type(() => EnumNameValue<number>)
  InspectionTaskTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	位姿行为类型	M	R */
  @Type(() => EnumNameValue<number>)
  PoseActionTypes!: EnumNameValue<number>[];
  /**	EnumNameValue[]	巡查任务状态	M	R */
  @Type(() => EnumNameValue<number>)
  InspectionTaskStates!: EnumNameValue<number>[];
  /**	EnumNameValue[]	巡查任务途径点状态	M	R */
  @Type(() => EnumNameValue<number>)
  InspectionTaskPoseState!: EnumNameValue<number>[];
  /**	EnumNameValue[]	巡查任务途径点行为状态	M	R */
  @Type(() => EnumNameValue<number>)
  PoseActionStates!: EnumNameValue<number>[];
  /**	EnumNameValue[]	附件类型	M	R */
  @Type(() => EnumNameValue<number>)
  AttachmentTypes!: EnumNameValue<number>[];
}
