import { IModel } from '../../interface/model.interface';

/**	Costmap2DPoint (2D代价地图坐标点)	*/
export class Costmap2DPoint implements IModel {
  /**	Double	X轴世界坐标	M	*/
  X!: number;
  /**	Double	Y轴世界坐标	M	*/
  Y!: number;
  /**	Double	保留	O	*/
  Z?: number;
  /**	Double	图的偏航，相对于正北，单位：度，0：表示不旋转	O	*/
  Course?: number;
}
