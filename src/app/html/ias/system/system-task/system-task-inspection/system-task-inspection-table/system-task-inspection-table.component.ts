import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { EnumNameValue } from '../../../../../../common/data-core/models/capabilities/enum-name-value.model';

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
  /** 任务类型枚举，用来把 TaskType 显示成名字 */
  @Input() types: EnumNameValue<number>[] = [];
  @Output() selectedChange = new EventEmitter<InspectionTask | undefined>();
  @Output() modify = new EventEmitter<InspectionTask>();
  @Output() delete = new EventEmitter<InspectionTask>();

  widths = ['65px', 'auto', '120px', '70px', '70px'];

  /** 任务类型显示名，枚举还没取回来时先显示值 */
  typename(item: InspectionTask) {
    let type = this.types.find((x) => x.Value === item.TaskType);
    return type?.Name ?? item.TaskType;
  }

  /** 途径点数量 */
  posenum(item: InspectionTask) {
    return item.Poses?.length ?? 0;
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
}
