import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngleControlComponent } from '../../../../../../../common/components/angle-control/angle-control.component';
import { HowellSelectComponent } from '../../../../../../../common/components/hw-select/select-control.component';
import { SelectMultipleComponent } from '../../../../../../../common/components/select-multiple/select-multiple.component';
import { WindowViewModel } from '../../../../../../../common/components/window-control/window.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { TextSpaceBetweenDirective } from '../../../../../../../common/directives/text-space-between/text-space-between.directive';
import { WheelInputNumberDirective } from '../../../../../../../common/directives/wheel-input-number/wheel-input-number.directive';
import { WindowComponent } from '../../../../../share/window/component/window.component';
import { SystemModuleCostmapSource } from '../../business/system-module-costmap.source';
import { SystemModuleCostmapDetailsInfoModel } from './system-module-costmap-details-info.model';

/**
 * 代价地图的属性表单：直接改传进来的那个 Costmap2D，
 * 界面值 ↔ 模型值的换算都在 SystemModuleCostmapDetailsInfoModel 里
 */
@Component({
  selector: 'ias-system-module-costmap-details-info',
  imports: [
    CommonModule,
    FormsModule,
    TextSpaceBetweenDirective,
    HowellSelectComponent,
    SelectMultipleComponent,
    WindowComponent,
    AngleControlComponent,
    WheelInputNumberDirective,
  ],
  templateUrl: './system-module-costmap-details-info.component.html',
  styleUrl: './system-module-costmap-details-info.component.less',
  providers: [SystemModuleCostmapSource],
})
export class SystemModuleCostmapDetailsInfoComponent implements OnChanges {
  @Input('data') data = new Costmap2D();

  model: SystemModuleCostmapDetailsInfoModel;

  constructor(public source: SystemModuleCostmapSource) {
    this.model = new SystemModuleCostmapDetailsInfoModel(
      this.data,
      this.source,
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    // data 换了一条，模型要跟着换，否则还在改上一个对象
    if (changes['data']) {
      this.model = new SystemModuleCostmapDetailsInfoModel(
        this.data,
        this.source,
      );
    }
  }

  /** 方向选择（0 为正北）的弹窗，三个偏航共用 */
  window = {
    course: new CourseWindow(),
  };
  /** 弹窗当前在改哪一个偏航 */
  private coursetarget: 'birth' | 'origin' | 'enu' = 'birth';

  /* 输入框统一用 number，模型里的空值按 0 显示 */

  get birthCourse(): number {
    return this.model.birthCourse ?? 0;
  }
  set birthCourse(value: number) {
    this.model.birthCourse = value;
  }

  get originCourse(): number {
    return this.model.originCourse ?? 0;
  }
  set originCourse(value: number) {
    this.model.originCourse = value;
  }

  /**
   * ENU 的偏航存的是 YawDeg（正东为 0、逆时针），
   * 界面上和其它偏航一样按「0 为正北、顺时针」显示，写回时再换算
   */
  get enuCourse(): number {
    let yaw = this.model.enuYaw ?? 0;
    return (360 - (yaw % 360)) % 360;
  }
  set enuCourse(value: number) {
    this.model.enuYaw = (360 - (value % 360)) % 360;
  }

  /** 弹窗里罗盘的值：按当前目标换算 */
  get angle(): number {
    switch (this.coursetarget) {
      case 'origin':
        return this.originCourse;
      case 'enu':
        return this.enuCourse;
      default:
        return this.birthCourse;
    }
  }
  set angle(value: number) {
    switch (this.coursetarget) {
      case 'origin':
        this.originCourse = value;
        break;
      case 'enu':
        this.enuCourse = value;
        break;
      default:
        this.birthCourse = value;
        break;
    }
  }

  on = {
    course: (target: 'birth' | 'origin' | 'enu') => {
      this.coursetarget = target;
      this.window.course.show = true;
    },
  };
}

class CourseWindow extends WindowViewModel {
  style = {
    width: '400px',
    height: '400px',
  };
  title = '请选择方向（0为正北）';
}
