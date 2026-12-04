import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { EnumNameValue } from '../../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { Language } from '../../../../../../../common/tools/language-tool/language';

/** 执行情况列表：选中一条给外面用 */
@Component({
  selector: 'ias-system-task-inspection-execution-table',
  imports: [CommonModule],
  templateUrl: './system-task-inspection-execution-table.component.html',
  styleUrl: './system-task-inspection-execution-table.component.less',
})
export class SystemTaskInspectionExecutionTableComponent {
  @Input() datas: InspectionTaskExecution[] = [];
  @Input() selected?: InspectionTaskExecution;
  /** 任务状态枚举，用来把 TaskState 显示成名字 */
  @Input() states: EnumNameValue<number>[] = [];
  @Output() selectedChange = new EventEmitter<
    InspectionTaskExecution | undefined
  >();

  Language = Language;

  widths = ['50px', 'auto', 'auto', '80px'];

  statetext(item: InspectionTaskExecution) {
    let state = this.states.find((x) => x.Value === item.TaskState);
    return state?.Name ?? (item.TaskState ?? '');
  }

  /** 点一条就打开回看，重复点同一条也再发一次 */
  onselect(item: InspectionTaskExecution) {
    this.selected = item;
    this.selectedChange.emit(item);
  }
}
