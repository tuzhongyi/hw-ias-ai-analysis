import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HowellSelectComponent } from '../../../../../../../common/components/hw-select/select-control.component';
import { SelectMultipleComponent } from '../../../../../../../common/components/select-multiple/select-multiple.component';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { TextSpaceBetweenDirective } from '../../../../../../../common/directives/text-space-between/text-space-between.directive';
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
}
