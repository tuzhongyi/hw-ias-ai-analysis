import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InspectionTaskPose } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-pose.model';
import { PoseAction } from '../../../../../../../common/data-core/models/arm/ros2/pose-action.model';
import { SystemTaskInspectionSource } from '../../business/system-task-inspection.source';

/**
 * 巡查任务的途径点信息：直接改传进来的 datas[ index ]；删除途径点往外抛
 */
@Component({
  selector: 'ias-system-task-inspection-details-points',
  imports: [CommonModule, FormsModule],
  templateUrl: './system-task-inspection-details-points.component.html',
  styleUrl: './system-task-inspection-details-points.component.less',
  providers: [SystemTaskInspectionSource],
})
export class SystemTaskInspectionDetailsPointsComponent {
  @Input() datas: InspectionTaskPose[] = [];
  /** 当前选中的途径点下标，由外面维护 */
  @Input() index = 0;
  /** 要删除的途径点下标，由外面从数据里摘掉 */
  @Output() delete = new EventEmitter<number>();

  constructor(public source: SystemTaskInspectionSource) {}

  get selected(): InspectionTaskPose | undefined {
    return this.datas[this.index];
  }

  get actions(): PoseAction[] {
    return this.selected?.Actions ?? [];
  }

  on = {
    remove: () => {
      this.delete.emit(this.index);
    },
    add: () => {
      let pose = this.selected;
      if (!pose) {
        return;
      }
      if (!pose.Actions) {
        pose.Actions = [];
      }
      let action = new PoseAction();
      action.ActionType = this.source.actions[0]?.Value ?? 1;
      action.Duration = 0;
      action.Order = pose.Actions.length + 1;
      pose.Actions.push(action);
    },
    removeaction: (index: number) => {
      let pose = this.selected;
      if (!pose?.Actions) {
        return;
      }
      pose.Actions.splice(index, 1);
      pose.Actions.forEach((x, i) => (x.Order = i + 1));
    },
  };
}
