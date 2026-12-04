import { Transform, Type } from 'class-transformer';
import { IIdNameModel } from '../../interface/model.interface';
import { Transformer } from '../../transformer';
import { Costmap2DEnuOrigin } from './costmap-2d-enu-origin.model';
import { Costmap2DPoint } from './costmap-2d-point.model';

/**	Costmap2D (2D代价地图信息)	*/
export class Costmap2D implements IIdNameModel {
  /**	String	代价地图唯一ID	M	*/
  Id!: string;
  /**	String	代价地图名称	M	*/
  Name!: string;
  /**	Boolean	是否启动代价地图	M	*/
  Enabled!: boolean;
  /**	String	代价地图二进制数据的MD5	O	*/
  BinaryMD5?: string;
  /**	Double	单位：米，例如：一格 0.10 米。像素列号加 1	M	*/
  Resolution!: number;
  /**	Costmap2DPoint	图片左下角相对设备的偏移（米），X 向右、Y 向上；与 OriginEnu 对应，OriginEnu = Origin − BirthPoint	O	*/
  @Type(() => Costmap2DPoint)
  BirthPoint?: Costmap2DPoint;
  /**	Costmap2DPoint	图片左下角的经纬度：X 经度、Y 纬度、Z 海拔；Course 是图上方向（+Y）相对正北的顺时针角（0 = 上北），拖拽/缩放/旋转调的就是它	M	*/
  @Type(() => Costmap2DPoint)
  Origin!: Costmap2DPoint;
  /**	Costmap2DEnuOrigin	设备经纬度（GPS 系表示）：经纬度 + YawDeg	O	*/
  @Type(() => Costmap2DEnuOrigin)
  OriginEnu?: Costmap2DEnuOrigin;
  /**	Double	世界坐标系宽度，单位：像素	O	*/
  Width?: number;
  /**	Double	世界坐标系高度，单位：像素	O	*/
  Height?: number;
  /**	Int32	不把黑白对调。像素越黑越占，越白越空。写成 1 时反过来，白的才是障碍。默认：0	M	*/
  Negate!: number;
  /**	Double	障碍物阈值，先把像素换成 0 到 1 的占用概率。negate 为 0 时，概率是 (255 - 像素) / 255。概率高于 0.65 算障碍	M	*/
  OccupiedThresh!: number;
  /**	Double	空地阈值，低于 0.25 算空地，落在中间算未知	M	*/
  FreeThresh!: number;
  /**	Int32	代价地图模式。每个格子只保留三种结果：障碍、空地、未知，中间的灰度不再留给规划器。这张障碍场图只写了 0 和 254，所以格子不是障碍就是空地，没有未知区。目前只支持Trinary	M	*/
  Mode!: number;
  /**	Int32	导航倾向的基础策略。	M	*/
  NavStrategy!: number;
  /**	Double	导航重规划频率，单位：HZ	O	*/
  NavReplanHz?: number;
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
  /**	String	描述信息	O	*/
  Description?: string;
  /**	String[]	下发的自动导航设备ID	O	*/
  MobileDeviceIds?: string[];
}
