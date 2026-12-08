/** 执行记录表格的查找参数：要加 / 减查询条件只改这里 */
export class SystemTaskInspectionExecutionTableArgs {
  /** 任务 Id */
  taskId?: string;
  /** 查哪一天 */
  date: Date = new Date();
}
