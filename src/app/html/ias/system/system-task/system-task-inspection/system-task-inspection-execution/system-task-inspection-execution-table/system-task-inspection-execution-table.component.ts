import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { Language } from '../../../../../../../common/tools/language-tool/language';
import { SystemTaskInspectionExecutionTableBusiness } from './system-task-inspection-execution-table.business';
import { SystemTaskInspectionExecutionTableArgs } from './system-task-inspection-execution-table.model';
import { SystemTaskInspectionExecutionTableSource } from './system-task-inspection-execution-table.source';

/**
 * 执行情况列表：自己按查找参数取数，选中一条通知外面
 */
@Component({
  selector: 'ias-system-task-inspection-execution-table',
  imports: [CommonModule],
  templateUrl: './system-task-inspection-execution-table.component.html',
  styleUrl: './system-task-inspection-execution-table.component.less',
  providers: [
    SystemTaskInspectionExecutionTableBusiness,
    SystemTaskInspectionExecutionTableSource,
  ],
})
export class SystemTaskInspectionExecutionTableComponent implements OnChanges {
  /** 查找参数（任务 + 日期），换新对象就重新加载 */
  @Input() args = new SystemTaskInspectionExecutionTableArgs();
  /** 选中的执行记录 */
  @Output() selectedChange = new EventEmitter<
    InspectionTaskExecution | undefined
  >();
  /** 一次查找完成：把查到的执行记录抛给上层 */
  @Output() loaded = new EventEmitter<InspectionTaskExecution[]>();

  datas: InspectionTaskExecution[] = [];
  selected?: InspectionTaskExecution;
  loading = false;

  constructor(
    private business: SystemTaskInspectionExecutionTableBusiness,
    public source: SystemTaskInspectionExecutionTableSource,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['args']) {
      this.load();
    }
  }

  Language = Language;

  widths = ['65px', 'auto', 'auto', '80px'];

  statetext(item: InspectionTaskExecution) {
    let state = this.source.states.find((x) => x.Value === item.TaskState);
    return state?.Name ?? item.TaskState ?? '';
  }

  /** 点一条就打开回看，重复点同一条也再发一次 */
  onselect(item: InspectionTaskExecution) {
    this.selected = item;
    this.selectedChange.emit(item);
  }

  /** 按当前查找参数取一次执行记录 */
  private async load() {
    this.selected = undefined;
    let args = this.args;
    if (!args?.taskId) {
      this.datas = [];
      this.loaded.emit(this.datas);
      return;
    }
    this.loading = true;
    try {
      this.datas = await this.business.executions(args.taskId, args.date);
    } catch (e) {
      console.error('[inspection] 执行记录加载失败', e);
      this.datas = [];
    } finally {
      this.loading = false;
      this.loaded.emit(this.datas);
    }
  }
}
