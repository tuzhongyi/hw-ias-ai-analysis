import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { SystemTaskInspectionSource } from '../business/system-task-inspection.source';

/** 任务列表：选中一行给外面用，编辑 / 删除往外抛 */
@Component({
  selector: 'ias-system-task-inspection-table',
  imports: [CommonModule],
  templateUrl: './system-task-inspection-table.component.html',
  styleUrl: './system-task-inspection-table.component.less',
})
export class SystemTaskInspectionTableComponent {
  @Input() datas: InspectionTask[] = [];
  @Input() selected?: InspectionTask;

  @Output() selectedChange = new EventEmitter<InspectionTask | undefined>();
  @Output() modify = new EventEmitter<InspectionTask>();
  @Output() delete = new EventEmitter<InspectionTask>();
  @Output() execute = new EventEmitter<InspectionTask>();
  @Output() execution = new EventEmitter<InspectionTask>();

  constructor(private source: SystemTaskInspectionSource) {}

  widths = ['65px', 'auto', '100px', '120px'];

  /** 任务类型显示名，枚举还没取回来时先显示值 */
  typename(item: InspectionTask) {
    let type = this.source.types.find((x) => x.Value === item.TaskType);
    return type?.Name ?? item.TaskType;
  }

  onselect(item: InspectionTask) {
    this.selected = this.selected === item ? undefined : item;
    this.selectedChange.emit(this.selected);
  }

  /** 操作列按钮不冒泡到行上，免得点编辑/删除顺带切换选中 */
  onmodify(item: InspectionTask, e: Event) {
    e.stopPropagation();
    this.modify.emit(item);
  }

  ondelete(item: InspectionTask, e: Event) {
    e.stopPropagation();
    this.delete.emit(item);
  }

  onexecute(item: InspectionTask, e: Event) {
    e.stopPropagation();
    this.execute.emit(item);
  }

  onexecution(item: InspectionTask, e: Event) {
    e.stopPropagation();
    this.execution.emit(item);
  }
}
