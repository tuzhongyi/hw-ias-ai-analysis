import { IModel } from '../../interface/model.interface';

/**	Costmap2DPoint (2D代价地图坐标点)	*/
export class Costmap2DPoint implements IModel {
  /**	Double	Origin 里是经度；BirthPoint 里是向右的偏移，单位：米	M	*/
  X!: number;
  /**	Double	Origin 里是纬度；BirthPoint 里是向上的偏移，单位：米	M	*/
  Y!: number;
  /**	Double	保留	O	*/
  Z?: number;
  /**	Double	方位角，相对地图 +X 轴，单位：度，0：表示沿地图 +X 方向	O	*/
  Course?: number;
}
