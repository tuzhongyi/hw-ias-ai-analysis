import {
  PagedDurationParams,
  PagedParams,
} from '../../../../models/interface/params.interface';

export class GetInspectionTasksParams extends PagedParams {
  /**	String[]	ID列表	O	*/
  Ids?: string[];
  /**	String	名称，支持LIKE	O	*/
  Name?: string;
  /**	Int32	任务类型	O	*/
  TaskType?: number;
  /**	String	代价地图ID	O	*/
  CostmapId?: string;
  /**	String	移动设备ID	O	*/
  MobileDeviceId?: string;
  /**	String	升序属性，不区分大小写	O	*/
  Asc?: string;
  /**	String	降序属性，不区分大小写	O	*/
  Desc?: string;
}

/**	GetInspectionTaskExecutionsParams 执行情况列表参数（BeginTime / EndTime 必填） */
export class GetInspectionTaskExecutionsParams extends PagedDurationParams {
  /**	String[]	ID列表	O	*/
  Ids?: string[];
  /**	String	任务名称，支持LIKE	O	*/
  TaskName?: string;
  /**	String	任务ID	O	*/
  TaskId?: string;
  /**	Int32	任务状态	O	*/
  TaskState?: number;
  /**	String	代价地图ID	O	*/
  CostmapId?: string;
  /**	String	移动设备ID	O	*/
  MobileDeviceId?: string;
  /**	String	升序属性，不区分大小写	O	*/
  Asc?: string;
  /**	String	降序属性，不区分大小写	O	*/
  Desc?: string;
}
