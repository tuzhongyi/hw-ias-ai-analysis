import { CommonModule } from '@angular/common';
import { Component, DoCheck, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HowellSelectComponent } from '../../../../../../../common/components/hw-select/select-control.component';
import { MobileDevice } from '../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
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
export class SystemTaskInspectionDetailsInfoComponent implements DoCheck {
  @Input('data') data!: InspectionTask;
  /** 可选的代价地图，任务归属哪张地图在这里改 */
  @Input() costmaps: Costmap2D[] = [];
  /** 详情地图当前显示的那张（数据全，优先用它找绑定的设备） */
  @Input() costmap?: Costmap2D;

  constructor(public source: SystemTaskInspectionSource) {}

  /**
   * 执行设备：只列当前代价地图绑定的设备；
   * 地图没绑设备（或还没取到）就不筛，避免下拉变空
   */
  get devices(): MobileDevice[] {
    let ids = this.costmap?.Id === this.data?.CostmapId
      ? this.costmap?.MobileDeviceIds
      : this.costmaps.find((x) => x.Id === this.data?.CostmapId)
          ?.MobileDeviceIds;
    if (!ids || ids.length == 0) {
      return this.source.devices;
    }
    return this.source.devices.filter((x) => ids.includes(x.Id));
  }

  ngDoCheck(): void {
    // 换了代价地图后，原来选的设备可能不在新地图里，回落到第一个
    let devices = this.devices;
    if (devices.length == 0) {
      return;
    }
    if (!devices.some((x) => x.Id === this.data.MobileDeviceId)) {
      this.data.MobileDeviceId = devices[0].Id;
    }
  }
}
