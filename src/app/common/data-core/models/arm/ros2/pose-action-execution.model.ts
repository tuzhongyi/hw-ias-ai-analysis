import { Type } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { Attachment } from './attachment.model';

/**	PoseActionExecution (抵达目的地后的行为执行结果)	*/
export class PoseActionExecution implements IModel {
  /**	Int32	行为类型	M	*/
  ActionType!: number;
  /**	Double	持续时长，单位：秒	O	*/
  Duration?: number;
  /**	Int32	行为顺序，默认有顺序的行为，从1开始依次执行	O	*/
  Order?: number;
  /**	String	对应不同行为类型的JSON字符串参数，暂时保留	O	*/
  ActionParams?: string;
  /**	Int32	行为执行状态	O	*/
  ActionState?: number;
  /**	String	行为执行读数（协议里就写成 ResportData）	O	*/
  ResportData?: string;
  /**	String	描述内容	O	*/
  Description?: string;
  /**	Attachment[]	附件数据列表	O	*/
  @Type(() => Attachment)
  Attachments?: Attachment[];
}
