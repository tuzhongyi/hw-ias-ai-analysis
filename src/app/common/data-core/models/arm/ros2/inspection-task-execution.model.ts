import { Transform, Type } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { Transformer } from '../../transformer';
import { InspectionTaskPoseExecution } from './inspection-task-pose-execution.model';

/**	InspectionTaskExecution (巡查任务执行情况)	*/
export class InspectionTaskExecution implements IModel {
  /**	String	执行情况唯一ID	M	*/
  Id!: string;
  /**	String	任务ID	M	*/
  TaskId!: string;
  /**	String	任务名称	M	*/
  TaskName!: string;
  /**	DateTime	开始时间	M	*/
  @Transform(Transformer.DateTime)
  BeginTime!: Date;
  /**	DateTime	结束时间	O	*/
  @Transform(Transformer.DateTime)
  EndTime?: Date;
  /**	String	代价地图ID	M	*/
  CostmapId!: string;
  /**	String	执行任务的设备ID	M	*/
  MobileDeviceId!: string;
  /**	InspectionTaskPoseExecution[]	途径点抵达情况，如果是单一目的该数值只有1项	M	*/
  @Type(() => InspectionTaskPoseExecution)
  Poses!: InspectionTaskPoseExecution[];
  /**	Int32	任务状态	O	*/
  TaskState?: number;
  /**	String	描述内容	O	*/
  Description?: string;
  /**	String	分组GUID，用于中心服务器区分来源	O	*/
  GroupGuid?: string;
  /**	String	分组名称	O	*/
  GroupName?: string;
  /**	String[]	所属分组列表	O	*/
  GroupGuids?: string[];
}
