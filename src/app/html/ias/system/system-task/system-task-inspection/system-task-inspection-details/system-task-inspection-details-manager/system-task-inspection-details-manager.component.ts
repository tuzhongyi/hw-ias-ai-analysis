import { CommonModule } from '@angular/common';
import {
  Component,
  DoCheck,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { SegmentWeekComponent } from '../../../../../../../common/components/segment/segment-week/segment-week.component';
import { WeekTimeSegment } from '../../../../../../../common/data-core/models/arm/analysis/segment/week-time-segment.model';
import { Costmap2DPoint } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d-point.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { InspectionTaskPose } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-pose.model';
import { InspectionTask } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { PoseAction } from '../../../../../../../common/data-core/models/arm/ros2/pose-action.model';
import { GeoTool } from '../../../../../../../common/tools/geo-tool/geo.tool';
import { PathTool } from '../../../../../../../common/tools/path-tool/path.tool';
import { Costmap2DMapPoint } from '../../../../../share/costmap/costmap.model';
import { SystemTaskInspectionBusiness } from '../../business/system-task-inspection.business';
import { SystemTaskInspectionMapComponent } from '../../system-task-inspection-map/system-task-inspection-map.component';
import { SystemTaskInspectionDetailsInfoComponent } from '../system-task-inspection-details-info/system-task-inspection-details-info.component';
import { SystemTaskInspectionDetailsPointsComponent } from '../system-task-inspection-details-points/system-task-inspection-details-points.component';

/**
 * 巡查任务详情（窗口内容）：左边地图点选途径点，右边任务信息 + 工作表。
 * 复制草稿、校验、保存都在这里
 */
@Component({
  selector: 'ias-system-task-inspection-details-manager',
  imports: [
    CommonModule,
    FormsModule,
    SegmentWeekComponent,
    SystemTaskInspectionDetailsInfoComponent,
    SystemTaskInspectionDetailsPointsComponent,
    SystemTaskInspectionMapComponent,
  ],
  templateUrl: './system-task-inspection-details-manager.component.html',
  styleUrl: './system-task-inspection-details-manager.component.less',
  providers: [SystemTaskInspectionBusiness],
})
export class SystemTaskInspectionDetailsManagerComponent
  implements OnInit, DoCheck
{
  /** 要编辑的任务；不传就是新增 */
  @Input() task?: InspectionTask;
  /** 当前代价地图：地图显示 + 点击坐标换算都要用 */
  @Input() costmap?: Costmap2D;
  /** 当前代价地图的 PGM 二进制，地图直接用它出图 */
  @Input() binary?: ArrayBuffer;
  /** 新增时任务归属的代价地图 */
  @Input() costmapId?: string;
  /** 可选的代价地图列表，详情表单里可以换 */
  @Input() costmaps: Costmap2D[] = [];
  @Output() ok = new EventEmitter<InspectionTask>();
  @Output() cancel = new EventEmitter<void>();

  constructor(
    private business: SystemTaskInspectionBusiness,
    private toastr: ToastrService,
  ) {}

  /** 草稿：复制一份自己改，取消时不会污染列表 */
  model = new InspectionTask();
  /** 地图上的途径点 marker，跟着草稿刷新 */
  markers: Costmap2DMapPoint[] = [];
  /** 途径点面板当前选中的下标 */
  index = 0;

  /** 地图当前显示的代价地图：表单里换代价地图时跟着换 */
  view?: Costmap2D;
  /** view 对应的 PGM 二进制 */
  viewbinary?: ArrayBuffer;

  private tasktype?: number;
  private viewid?: string;

  ngOnInit(): void {
    this.model = this.init();
    if (this.model.Schedule) {
      this.schedule.data = this.model.Schedule;
    }
    this.tasktype = this.model.TaskType;

    this.view = this.costmap;
    this.viewbinary = this.binary;
    this.viewid = this.model.CostmapId;
    // 任务归属的代价地图和外面选中的不是同一张（少见）：单独取一次
    if (this.costmap?.Id !== this.model.CostmapId) {
      this.change(this.model.CostmapId, false);
    }

    this.markers = this.refresh();
  }

  ngDoCheck(): void {
    // 详情里的类型下拉是直接改草稿的，这里补上「切成 1 只留一个途径点」
    if (this.model.TaskType !== this.tasktype) {
      this.tasktype = this.model.TaskType;
      if (this.model.TaskType == 1 && this.model.Poses.length > 1) {
        this.model.Poses.splice(1);
        this.reindex();
        this.clamp();
        this.markers = this.refresh();
      }
    }
    // 表单里换代价地图：地图跟着换，途径点按新的世界坐标系作废
    if (this.model.CostmapId !== this.viewid) {
      this.viewid = this.model.CostmapId;
      this.change(this.model.CostmapId, true);
    }
  }

  /**
   * 换地图：能复用外面传进来的那张就直接用，否则单独取信息和 PGM。
   * clear = true 表示作废旧途径点（它们属于旧地图的坐标系）
   */
  private async change(id?: string, clear = true) {
    if (!id) {
      return;
    }
    if (clear) {
      this.model.Poses = [];
      this.index = 0;
    }

    if (this.costmap?.Id === id) {
      this.view = this.costmap;
      this.viewbinary = this.binary;
      this.markers = this.refresh();
      return;
    }

    try {
      let loaded = await this.business.preview(id);
      // 取的这段时间里又换了，这批结果作废
      if (this.viewid !== id) {
        return;
      }
      this.view = loaded.data;
      this.viewbinary = loaded.binary;
      this.markers = this.refresh();
    } catch (e) {
      console.error('[inspection] 代价地图加载失败', e);
    }
  }

  /** 删除 / 裁剪后把选中下标收进有效范围 */
  private clamp() {
    if (this.index >= this.model.Poses.length) {
      this.index = Math.max(0, this.model.Poses.length - 1);
    }
  }

  /** 途径点 → 地图 marker */
  private refresh(): Costmap2DMapPoint[] {
    let anchor = GeoTool.costmap.anchor(this.view?.BirthPoint);
    if (!anchor) {
      return [];
    }
    return this.model.Poses.map((x, i) => {
      let position = GeoTool.costmap.toGeo(anchor, x.Pose.X, x.Pose.Y);
      // 选中的途径点换成蓝色 marker
      let selected = i === this.index;
      return {
        name: `${i + 1}`,
        color: selected ? '#1E90FF' : '#FF3300',
        position: position,
        course: x.Pose.Course ?? 0,
        icon: PathTool.image.map.marker.red,
        selected: selected,
      };
    });
  }

  /** 新增默认单一目的地（TaskType = 1） */
  private init(): InspectionTask {
    let model = new InspectionTask();
    model.TaskType = 1;
    model.Poses = [];

    if (this.task) {
      Object.assign(model, this.task);
      if (model.TaskType == undefined) {
        model.TaskType = 1;
      }
      model.Poses = (this.task.Poses ?? []).map((x) => {
        let pose = Object.assign(new InspectionTaskPose(), x);
        pose.Pose = Object.assign(new Costmap2DPoint(), x.Pose ?? {});
        // 旧任务的 Course 可能是空的，给个默认值，输入框才好显示
        pose.Pose.Course ??= 0;
        // 行为也要深拷贝：Order 是自动序号，按当前顺序从 1 重排
        pose.Actions = (x.Actions ?? []).map((a, i) => {
          let action = Object.assign(new PoseAction(), a);
          action.Order = i + 1;
          return action;
        });
        return pose;
      });
    } else {
      model.CostmapId = this.costmapId ?? '';
    }
    return model;
  }

  on = {
    /** 地图点击：经纬度 → 代价地图世界坐标，加/移动途径点 */
    clicked: (position: [number, number]) => {
      let anchor = GeoTool.costmap.anchor(this.view?.BirthPoint);
      if (!anchor) {
        return;
      }
      let local = GeoTool.costmap.toLocal(anchor, position);

      // 类型 1 = 单一目的地：只有一个途径点，再点就是挪位置
      if (this.model.TaskType == 1 && this.model.Poses.length > 0) {
        let pose = this.model.Poses[0];
        pose.Pose.X = local.x;
        pose.Pose.Y = local.y;
        pose.Pose.Course = 0;
      } else {
        let pose = new InspectionTaskPose();
        pose.Id = this.model.Poses.length + 1;
        pose.Name = `途径点${pose.Id}`;
        pose.Pose = new Costmap2DPoint();
        pose.Pose.X = local.x;
        pose.Pose.Y = local.y;
        pose.Pose.Course = 0;
        this.model.Poses.push(pose);
        // 新加的点直接选中
        this.index = this.model.Poses.length - 1;
      }
      this.markers = this.refresh();
    },
    /** 选中某个途径点：序号按钮和地图 marker 一起跟着变 */
    select: (index: number) => {
      this.index = index;
      this.markers = this.refresh();
    },
    /** 点击地图上的途径点：按点位对象找回下标再选中 */
    pointclicked: (point: Costmap2DMapPoint) => {
      let index = this.markers.indexOf(point);
      if (index < 0) {
        return;
      }
      this.on.select(index);
    },
    /** 删除某个途径点，Id 重新排 */
    remove: (index: number) => {
      this.model.Poses.splice(index, 1);
      this.reindex();
      this.clamp();
      this.markers = this.refresh();
    },
    ok: () => {
      let name = this.model.Name?.trim();
      if (!name) {
        this.toastr.warning('请输入任务名称');
        return;
      }
      if (!this.model.MobileDeviceId) {
        this.toastr.warning('请选择执行设备');
        return;
      }
      if (!this.model.CostmapId) {
        this.toastr.warning('请选择代价地图');
        return;
      }
      this.model.Name = name;
      this.reindex();
      if (this.model.ScheduleEnabled) {
        this.model.Schedule = this.schedule.data;
      }

      let promise = this.model.Id
        ? this.business.update(this.model)
        : this.business.create(this.model);

      promise
        .then((x) => {
          this.toastr.success(this.model.Id ? '保存成功' : '创建成功');
          this.ok.emit(x);
        })
        .catch((e) => {
          console.error('[inspection] 任务保存失败', e);
          this.toastr.error(this.model.Id ? '保存失败' : '创建失败');
        });
    },
    cancel: () => {
      this.cancel.emit();
    },
  };

  schedule = {
    data: new WeekTimeSegment(),
    enable: (enabled: boolean) => {
      this.model.ScheduleEnabled = enabled;
      if (enabled) {
        if (!this.model.Schedule) {
          this.model.Schedule = new WeekTimeSegment();
        }
      }
    },
    change: () => {
      this.model.Schedule = this.schedule.data;
    },
  };

  /** 途径点 Id 按顺序从 1 开始排 */
  private reindex() {
    this.model.Poses.forEach((x, i) => (x.Id = i + 1));
  }
}
