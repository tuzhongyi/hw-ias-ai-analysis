import { Transform } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { Transformer } from '../../transformer';

/**	Costmap2DEnuOrigin (2D代价地图Enu原始坐标)	*/
export class Costmap2DEnuOrigin implements IModel {
  /**	Double	维度，x 向北	M	*/
  @Transform(Transformer.Latitude)
  Latitude!: number;
  /**	Double	经度，y 向东	M	*/
  @Transform(Transformer.Longitude)
  Longitude!: number;
  /**	Double	海拔，保留	O	*/
  Altitude?: number;
  /**	Double	设备坐标的 GPS 航向，通常相对正北；与 BirthPoint.Course（相对地图 +X）描述同一点朝向	O	*/
  YawDeg?: number;
  /**	Double	X轴偏差值（保留）	O	*/
  Tx?: number;
  /**	Double	Y轴偏差值（保留）	O	*/
  Ty?: number;
}
