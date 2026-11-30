import { Type } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { Costmap2DPoint } from './costmap-2d-point.model';
import { PoseAction } from './pose-action.model';

/**	InspectionTaskPose (巡查任务途径点信息)	*/
export class InspectionTaskPose implements IModel {
  /**	Int32	途径点ID，从1开始，按顺序经过	M	*/
  Id!: number;
  /**	String	途径点名称	O	*/
  Name?: string;
  /**	Costmap2DPoint	目标位姿	M	*/
  @Type(() => Costmap2DPoint)
  Pose!: Costmap2DPoint;
  /**	PoseAction[]	到达位姿后的行为	O	*/
  @Type(() => PoseAction)
  Actions?: PoseAction[];
}
