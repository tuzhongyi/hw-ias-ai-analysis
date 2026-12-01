/** 任务列表的查询条件，manager 的表单和 business 共用 */
export interface SystemTaskInspectionArgs {
  /** 代价地图：选了才拉任务 */
  costmapId?: string;
  /** 任务类型 */
  type?: number;
  /** 任务名称，支持 LIKE */
  name?: string;
}
