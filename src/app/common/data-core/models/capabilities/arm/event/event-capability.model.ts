import { Type } from 'class-transformer';
import { IModel } from '../../../interface/model.interface';
import { EnumNameValue } from '../../enum-name-value.model';

/**	EventCapability (事件能力)	*/
export class EventCapability implements IModel {
  /**	EnumNameValue[]	资源类型	O	*/
  @Type(() => EnumNameValue<number>)
  ResourceTypes?: EnumNameValue<number>[];
  /**	EnumNameValue[]	事件类型	O	*/
  @Type(() => EnumNameValue<number>)
  EventTypes?: EnumNameValue<number>[];
  /**	EnumNameValue[]	触发类型	O	*/
  @Type(() => EnumNameValue<number>)
  TriggerTypes?: EnumNameValue<number>[];
  /**	EnumNameValue[]	突发情况分类	O	*/
  @Type(() => EnumNameValue<number>)
  EmergencyTypes?: EnumNameValue<number>[];
  /**	EnumNameValue[]	实时事件类型	O	R	*/
  @Type(() => EnumNameValue<number>)
  LiveEventTypes?: EnumNameValue<number>[];
}
