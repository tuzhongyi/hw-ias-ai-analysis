import { Transform, Type } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { Transformer } from '../../transformer';
import { Costmap2DPoint } from './costmap-2d-point.model';
import { PoseActionExecution } from './pose-action-execution.model';

/**	InspectionTaskPoseExecution (巡查任务途径点执行情况)	*/
export class InspectionTaskPoseExecution implements IModel {
  /**	Int32	途径点ID，从1开始，按顺序经过	M	*/
  Id!: number;
  /**	String	途径点名称	O	*/
  Name?: string;
  /**	Costmap2DPoint	抵达时的位姿	O	*/
  @Type(() => Costmap2DPoint)
  ArrivedPose?: Costmap2DPoint;
  /**	DateTime	抵达时间	O	*/
  @Transform(Transformer.DateTime)
  ArrivedTime?: Date;
  /**	Int32	目标位姿状态	O	*/
  PoseState?: number;
  /**	PoseActionExecution[]	到达位姿后的行为	O	*/
  @Type(() => PoseActionExecution)
  Actions?: PoseActionExecution[];
  /**	String	描述内容	O	*/
  Description?: string;
}
