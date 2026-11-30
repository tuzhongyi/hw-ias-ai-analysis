import { AbstractUrl } from '../../abstract.url';

/** 协议 2.5.2 Ros2/InspectionTasks (巡查任务) */
export class Ros2InspectionTaskUrl extends AbstractUrl {
  constructor(base: string) {
    super(`${base}/InspectionTasks`);
  }

  capability() {
    return `${this.basic()}/Capability`;
  }

  /** 协议 2.5.2.5 执行巡查任务 */
  execute(id: string) {
    return `${this.item(id)}/Execute`;
  }

  /** 协议 2.5.2.6 单条执行情况 Ros2/InspectionTasks/Executions/<ID> */
  execution(id: string) {
    return `${this.basic()}/Executions/${id}`;
  }

  /** 协议 2.5.2.7 执行情况列表 Ros2/InspectionTasks/Executions/List */
  executions() {
    return `${this.basic()}/Executions/List`;
  }
}
