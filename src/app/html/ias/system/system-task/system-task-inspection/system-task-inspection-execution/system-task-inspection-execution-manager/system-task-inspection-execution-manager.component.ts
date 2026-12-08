import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DateTimeControlComponent } from '../../../../../../../common/components/date-time-control/date-time-control.component';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { InspectionTask } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { SystemMainCardContainerComponent } from '../../../../system-main/system-main-card/system-main-card-container/system-main-card-container.component';
import { SystemTaskInspectionExecutionTableComponent } from '../system-task-inspection-execution-table/system-task-inspection-execution-table.component';
import { SystemTaskInspectionExecutionTableArgs } from '../system-task-inspection-execution-table/system-task-inspection-execution-table.model';

/**
 * 执行记录：任务某一天的执行记录列表。
 * 选中一条把执行情况抛给上层，上层的代价地图据此画到达的途径点
 */
@Component({
  selector: 'ias-system-task-inspection-execution-manager',
  imports: [
    CommonModule,
    FormsModule,
    DateTimeControlComponent,
    SystemMainCardContainerComponent,
    SystemTaskInspectionExecutionTableComponent,
  ],
  templateUrl: './system-task-inspection-execution-manager.component.html',
  styleUrl: './system-task-inspection-execution-manager.component.less',
})
export class SystemTaskInspectionExecutionManagerComponent implements OnChanges {
  /** 要查执行记录的任务 */
  @Input() task?: InspectionTask;
  /** 选中的执行情况：换一条 / 清空时抛给上层，地图据此画到达的途径点 */
  @Output() loaded = new EventEmitter<InspectionTaskExecution | undefined>();
  /** 返回任务列表 */
  @Output() back = new EventEmitter<void>();

  /** 表格的查找参数：换新对象表格就重新加载 */
  args = new SystemTaskInspectionExecutionTableArgs();

  ngOnChanges(changes: SimpleChanges): void {
    // 换了一个任务：日期回到今天
    if (changes['task']) {
      this.args = this.searchargs();
    }
  }

  on = {
    /** 「查找」：按当前日期重新查一次，旧的执行情况先清掉 */
    search: () => {
      this.args = this.searchargs(this.args.date);
      this.loaded.emit(undefined);
    },
    /** 日期变了：直接用新日期重新查 */
    date: (date: Date) => {
      this.args = this.searchargs(date);
      this.loaded.emit(undefined);
    },
    /** 选中一条执行记录：把执行情况抛给上层 */
    select: (item?: InspectionTaskExecution) => {
      this.loaded.emit(item);
    },
  };

  /** 组装查找参数（换新对象，表格才会重新加载） */
  private searchargs(date = new Date()) {
    let args = new SystemTaskInspectionExecutionTableArgs();
    args.taskId = this.task?.Id;
    args.date = date;
    return args;
  }
}
