import { Type } from 'class-transformer';
import { IIdNameModel } from '../../interface/model.interface';
import { HowellPoint } from '../point.model';

/**	Costmap2DFilter (2D代价地图过滤器)	*/
export class Costmap2DFilter implements IIdNameModel {
  /**	String	过滤器ID	M	*/
  Id!: string;
  /**	String	过滤器名称	M	*/
  Name!: string;
  /**	Int32	过滤器类型，Keepout，Speed，Zone	M	*/
  FilterType!: number;
  /**	Point[]	过滤区域坐标列表，相对于代价地图的世界坐标点位	M	*/
  @Type(() => HowellPoint)
  Polygon!: HowellPoint[];
  /**	Double	限速百分比，0-100。只有Speed类型需要这个参数	O	*/
  SpeedPercent?: number;
  /**	String	过滤器归属的代价地图ID	M	*/
  CostmapId!: string;
  /**	String	描述信息	O	*/
  Description?: string;
}
