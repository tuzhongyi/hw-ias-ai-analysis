import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HowellSelectComponent } from '../../../../../../../common/components/hw-select/select-control.component';
import { InspectionTask } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { SystemTaskInspectionSource } from '../../business/system-task-inspection.source';

/** 巡查任务的表单：直接改传进来的草稿，校验和保存由 details-manager 负责 */
@Component({
  selector: 'ias-system-task-inspection-details-info',
  imports: [CommonModule, FormsModule, HowellSelectComponent],
  templateUrl: './system-task-inspection-details-info.component.html',
  styleUrl: './system-task-inspection-details-info.component.less',
  providers: [SystemTaskInspectionSource],
})
export class SystemTaskInspectionDetailsInfoComponent {
  @Input('data') data!: InspectionTask;

  constructor(public source: SystemTaskInspectionSource) {}
}
