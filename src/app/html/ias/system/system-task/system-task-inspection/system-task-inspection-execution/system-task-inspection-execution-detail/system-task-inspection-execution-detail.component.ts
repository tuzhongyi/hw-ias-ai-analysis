import { CommonModule } from '@angular/common';
import {
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { VideoPlayerContainerComponent } from '../../../../../../../common/components/video-player-container/video-player-container.component';
import { PlaybackArgs } from '../../../../../../../common/components/video-player-container/video-player-container.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { InspectionTaskExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { GeoTool } from '../../../../../../../common/tools/geo-tool/geo.tool';
import { Costmap2DMapPoint } from '../../../../../share/costmap/costmap.model';
import { SystemTaskInspectionMapComponent } from '../../system-task-inspection-map/system-task-inspection-map.component';

/**
 * 单次执行情况的回看：左边设备录像（按 MobileDeviceId 取），
 * 右边代价地图 + 本次执行各途径点的抵达位置
 */
@Component({
  selector: 'ias-system-task-inspection-execution-detail',
  imports: [
    CommonModule,
    VideoPlayerContainerComponent,
    SystemTaskInspectionMapComponent,
  ],
  templateUrl: './system-task-inspection-execution-detail.component.html',
  styleUrl: './system-task-inspection-execution-detail.component.less',
})
export class SystemTaskInspectionExecutionDetailComponent
  implements OnInit, OnChanges
{
  /** 要回看的执行记录 */
  @Input() data?: InspectionTaskExecution;
  /** 执行任务所在的代价地图 */
  @Input() costmap?: Costmap2D;
  /** 代价地图的 PGM 二进制 */
  @Input() binary?: ArrayBuffer;

  /** 设备录像参数：执行时间段 */
  args?: PlaybackArgs;
  /** 抵达情况（抵达位置 = 途径点终点） */
  markers: Costmap2DMapPoint[] = [];

  ngOnInit(): void {
    this.load();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['costmap']) {
      this.load();
    }
  }

  private load() {
    this.args = this.convert();
    this.markers = this.points();
  }

  private convert(): PlaybackArgs | undefined {
    let data = this.data;
    if (!data?.MobileDeviceId || !data.BeginTime) {
      return undefined;
    }
    let args = new PlaybackArgs();
    args.deviceId = data.MobileDeviceId;
    args.channelId = 1;
    let begin = data.BeginTime;
    // 没有结束时间时按开始后 15 分钟回看
    let end = data.EndTime ?? new Date(begin.getTime() + 15 * 60 * 1000);
    args.duration = { begin, end };
    return args;
  }

  private points(): Costmap2DMapPoint[] {
    if (!this.data || !this.costmap) {
      return [];
    }
    return (this.data.Poses ?? [])
      .filter((x) => !!x.ArrivedPose)
      .map((x) => {
        let pose = x.ArrivedPose!;
        return {
          name: `${x.Id}`,
          color: '#1E90FF',
          position: GeoTool.costmap.toGeo(this.costmap, pose.X, pose.Y) ?? [
            0, 0,
          ],
          course: pose.Course ?? 0,
          waypoint: true,
        };
      });
  }
}
