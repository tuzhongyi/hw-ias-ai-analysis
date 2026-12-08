import { Transform, Type } from 'class-transformer';
import { IIdNameModel } from '../../interface/model.interface';
import { Transformer } from '../../transformer';
import { WeekTimeSegment } from '../analysis/segment/week-time-segment.model';
import { InspectionTaskPose } from './inspection-task-pose.model';

/**	InspectionTask (巡查任务)	*/
export class InspectionTask implements IIdNameModel {
  /**	String	唯一ID	M	*/
  Id!: string;
  /**	String	任务名称	M	*/
  Name!: string;
  /**	Int32	任务类型，单一目的地或预定义路线	O	*/
  TaskType?: number;
  /**	Boolean	是否一次性任务，默认：false	M	*/
  OnceTime?: boolean;
  /**	Boolean	是否启用工作表，暂时不启用	O	*/
  ScheduleEnabled?: boolean;
  /**	WeekTimeSegment	布防工作表	O	*/
  @Type(() => WeekTimeSegment)
  Schedule?: WeekTimeSegment;
  /**	String	代价地图ID	M	*/
  CostmapId!: string;
  /**	String	执行任务的设备ID	M	*/
  MobileDeviceId!: string;
  /**	InspectionTaskPose[]	途径点，如果是单一目的该数值只有1项	M	*/
  @Type(() => InspectionTaskPose)
  Poses!: InspectionTaskPose[];
  /**	String	描述内容	O	*/
  Description?: string;
  /**	DateTime	创建时间	M	*/
  @Transform(Transformer.DateTime)
  CreationTime!: Date;
  /**	DateTime	更新时间	M	*/
  @Transform(Transformer.DateTime)
  UpdateTime!: Date;
  /**	String	分组GUID，用于中心服务器区分来源	O	*/
  GroupGuid?: string;
  /**	String	分组名称	O	*/
  GroupName?: string;
  /**	String[]	所属分组列表	O	*/
  GroupGuids?: string[];
}
