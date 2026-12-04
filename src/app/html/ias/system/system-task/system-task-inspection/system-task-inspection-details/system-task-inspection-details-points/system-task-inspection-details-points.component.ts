import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngleControlComponent } from '../../../../../../../common/components/angle-control/angle-control.component';
import { WindowViewModel } from '../../../../../../../common/components/window-control/window.model';
import { InspectionTaskPose } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-pose.model';
import { PoseAction } from '../../../../../../../common/data-core/models/arm/ros2/pose-action.model';
import { WheelInputNumberDirective } from '../../../../../../../common/directives/wheel-input-number/wheel-input-number.directive';
import { WindowComponent } from '../../../../../share/window/component/window.component';
import { SystemTaskInspectionSource } from '../../business/system-task-inspection.source';

/**
 * 巡查任务的途径点信息：直接改传进来的 datas[ index ]；删除途径点往外抛
 */
@Component({
  selector: 'ias-system-task-inspection-details-points',
  imports: [
    CommonModule,
    FormsModule,
    WindowComponent,
    AngleControlComponent,
    WheelInputNumberDirective,
  ],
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

  /** 方向选择窗口用的当前朝向，绑定到弹出的罗盘 */
  get angle(): number {
    return this.selected?.Pose?.Course ?? 0;
  }
  set angle(value: number) {
    let pose = this.selected;
    if (pose) {
      pose.Pose.Course = value;
    }
  }

  /** 选择方向（0 为正北）的弹窗 */
  window = {
    course: new CourseWindow(),
  };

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
    /** 打开罗盘选方向 */
    course: () => {
      this.window.course.show = true;
    },
  };
}

class CourseWindow extends WindowViewModel {
  style = {
    width: '400px',
    height: '400px',
  };
  title = '请选择方向（0 为地图 +X）';
}
