import { IModel } from '../../interface/model.interface';

/**	PoseAction (抵达目的地后的行为)	*/
export class PoseAction implements IModel {
  /**	Int32	行为类型	M	*/
  ActionType!: number;
  /**	Double	持续时长，单位：秒	O	*/
  Duration?: number;
  /**	Int32	行为顺序，默认有顺序的行为，从1开始依次执行。如果没有编列顺序则可能同时执行	O	*/
  Order?: number;
  /**	String	对应不同行为类型的JSON字符串参数，暂时保留	O	*/
  ActionParams?: string;
}
