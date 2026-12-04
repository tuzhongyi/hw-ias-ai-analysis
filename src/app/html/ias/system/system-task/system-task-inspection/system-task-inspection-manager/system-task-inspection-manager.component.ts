import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DateTimeControlComponent } from '../../../../../../common/components/date-time-control/date-time-control.component';
import { HowellSelectComponent } from '../../../../../../common/components/hw-select/select-control.component';
import { WindowConfirmComponent } from '../../../../../../common/components/window-confirm/window-confirm.component';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { InspectionTaskExecution } from '../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { GetInspectionTaskExecutionsParams } from '../../../../../../common/data-core/requests/services/ros2/inspection-task/ros2-inspection-task.params';
import { GeoTool } from '../../../../../../common/tools/geo-tool/geo.tool';
import { Costmap2DMapPoint } from '../../../../share/costmap/costmap.model';
import { WindowComponent } from '../../../../share/window/component/window.component';
import { SystemMainCardContainerComponent } from '../../../system-main/system-main-card/system-main-card-container/system-main-card-container.component';
import { SystemTaskInspectionBusiness } from '../business/system-task-inspection.business';
import { SystemTaskInspectionArgs } from '../business/system-task-inspection.model';
import { SystemTaskInspectionSource } from '../business/system-task-inspection.source';
import { SystemTaskInspectionDetailsManagerComponent } from '../system-task-inspection-details/system-task-inspection-details-manager/system-task-inspection-details-manager.component';
import { SystemTaskInspectionExecutionDetailComponent } from '../system-task-inspection-execution/system-task-inspection-execution-detail/system-task-inspection-execution-detail.component';
import { SystemTaskInspectionExecutionTableComponent } from '../system-task-inspection-execution/system-task-inspection-execution-table/system-task-inspection-execution-table.component';
import { SystemTaskInspectionMapComponent } from '../system-task-inspection-map/system-task-inspection-map.component';
import { SystemTaskInspectionTableComponent } from '../system-task-inspection-table/system-task-inspection-table.component';
import { SystemTaskInspectionManagerWindow } from './system-task-inspection-manager.window';

@Component({
  selector: 'ias-system-task-inspection-manager',
  imports: [
    CommonModule,
    FormsModule,
    WindowComponent,
    WindowConfirmComponent,
    DateTimeControlComponent,
    SystemTaskInspectionMapComponent,
    SystemTaskInspectionTableComponent,
    SystemTaskInspectionExecutionTableComponent,
    SystemTaskInspectionExecutionDetailComponent,
    SystemTaskInspectionDetailsManagerComponent,
    SystemMainCardContainerComponent,
    HowellSelectComponent,
  ],
  templateUrl: './system-task-inspection-manager.component.html',
  styleUrl: './system-task-inspection-manager.component.less',
  providers: [SystemTaskInspectionBusiness, SystemTaskInspectionSource],
})
export class SystemTaskInspectionManagerComponent implements OnInit {
  constructor(
    private business: SystemTaskInspectionBusiness,
    public source: SystemTaskInspectionSource,
    private toastr: ToastrService,
  ) {}

  /** 代价地图取数阶段 */
  loading = false;

  window = new SystemTaskInspectionManagerWindow();

  /** 选中任务后在地图上显示的途径点 */
  points: Costmap2DMapPoint[] = [];

  /** 任务列表请求序号：只认最后一次，防止旧结果覆盖新结果 */
  private taskRequest = 0;

  ngOnInit(): void {
    this.costmap.to.load();
  }

  costmap = {
    /** 可选的代价地图 */
    datas: [] as Costmap2D[],
    /** 取回来的代价地图信息，交给地图 */
    selected: undefined as Costmap2D | undefined,
    /** PGM 二进制，和 selected 配套，地图直接用它出图 */
    binary: undefined as ArrayBuffer | undefined,
    to: {
      load: () => {
        this.business.costmaps().then((x) => {
          this.costmap.datas = x;
          // 只有一张代价地图时直接选中，省一步操作
          if (x.length === 1) {
            this.task.table.args.costmapId = x[0].Id;
            this.load();
          }
        });
      },
    },
    on: {},
  };

  task = {
    /** 任务列表：筛选条件和选中项都挂在 table 上 */
    table: {
      args: {} as SystemTaskInspectionArgs,
      datas: [] as InspectionTask[],
      selected: undefined as InspectionTask | undefined,

      /** 任务列表面板：默认显示，「查找」用来刷新，点关闭可以收起 */
      show: true,

      to: {
        load: async () => {
          if (!this.task.table.args.costmapId) {
            return;
          }
          // 连续切地图 / 反复查找时，只认最后一次请求的结果
          let request = ++this.taskRequest;
          try {
            let datas = await this.business.tasks(this.task.table.args);
            if (request !== this.taskRequest) {
              return;
            }
            this.task.table.datas = datas;
            this.task.table.selected = undefined;
            this.points = [];
          } catch (e) {
            console.error('[inspection] 任务列表加载失败', e);
          }
        },
        search: async () => {
          if (!this.task.table.args.costmapId) {
            return;
          }
          this.task.table.show = true;
          await this.task.table.to.load();
        },
        /** 收起任务列表面板：选中项一起清掉，地图保持不动 */
        close: () => {
          this.task.table.show = false;
          this.task.table.on.select(undefined);
        },
      },
      on: {
        /** 选中一行：地图上把这条任务的途径点标出来 */
        select: (item: InspectionTask | undefined) => {
          this.task.table.selected = item;
          this.points = this.markers(item);
        },
        /** 删除任务：先弹框确认 */
        delete: {
          confirm: (item: InspectionTask) => {
            this.window.confirm.data = item;
            this.window.confirm.show = true;
          },
          ok: async () => {
            let item = this.window.confirm.data;
            if (!item) {
              return;
            }
            try {
              await this.business.delete(item.Id);
              this.window.confirm.show = false;
              this.window.confirm.data = undefined;
              // 删掉的是正在显示的那条，地图上的途径点一起清掉
              if (this.task.table.selected?.Id === item.Id) {
                this.task.table.on.select(undefined);
              }
              await this.task.table.to.load();
              this.toastr.success('删除成功');
            } catch (e) {
              console.error('[inspection] 任务删除失败', e);
              this.toastr.error('删除失败');
            }
          },
          cancel: () => {
            this.window.confirm.show = false;
            this.window.confirm.data = undefined;
          },
        },
      },
    },

    /** 执行情况：双击任务或点执行按钮进入，收起任务列表，换成执行记录 */
    execution: {
      task: undefined as InspectionTask | undefined,
      datas: [] as InspectionTaskExecution[],
      selected: undefined as InspectionTaskExecution | undefined,
      show: false,
      /** 查哪一天的执行记录 */
      date: new Date(),
      loading: false,
      to: {
        open: async (item: InspectionTask) => {
          if (!this.costmap.selected) {
            return;
          }
          this.task.execution.task = item;
          this.task.execution.show = true;
          this.task.execution.date = new Date();
          this.task.execution.datas = [];
          this.task.execution.selected = undefined;
          // 隐藏任务列表，顺便清掉任务的选中和地图上的任务途径点
          this.task.table.show = false;
          this.task.table.on.select(undefined);
          await this.task.execution.to.load();
        },
        load: async () => {
          let task = this.task.execution.task;
          if (!task) {
            return;
          }
          let begin = new Date(this.task.execution.date);
          begin.setHours(0, 0, 0, 0);
          let end = new Date(this.task.execution.date);
          end.setHours(23, 59, 59, 999);

          let params = new GetInspectionTaskExecutionsParams();
          params.TaskId = task.Id;
          params.BeginTime = begin;
          params.EndTime = end;

          this.task.execution.loading = true;
          try {
            this.task.execution.datas = await this.business.executions(params);
            this.task.execution.selected = undefined;
          } catch (e) {
            console.error('[inspection] 执行情况加载失败', e);
          } finally {
            this.task.execution.loading = false;
          }
        },
        /** 返回任务列表 */
        back: () => {
          this.task.execution.to.close();
          this.task.table.show = true;
        },
        close: () => {
          this.task.execution.show = false;
          this.task.execution.task = undefined;
          this.task.execution.selected = undefined;
          this.task.execution.on.detail.close();
        },
      },
      on: {
        /** 选中一条执行记录：弹窗回看录像 + 抵达情况 */
        select: (item?: InspectionTaskExecution) => {
          this.task.execution.selected = item;
          if (item) {
            this.task.execution.on.detail.open(item);
          }
        },
        detail: {
          open: (item: InspectionTaskExecution) => {
            this.window.execution.data = item;
            this.window.execution.show = true;
          },
          close: () => {
            this.window.execution.show = false;
            this.window.execution.data = undefined;
          },
        },
      },
    },

    /** 详情窗：新增 / 编辑任务（复制、校验、保存都在详情里） */
    details: {
      to: {
        open: (data?: InspectionTask) => {
          if (!data && !this.task.table.args.costmapId) {
            return;
          }
          this.window.details.data = data;
          this.window.details.costmapId = this.task.table.args.costmapId;
          this.window.details.binary = this.costmap.binary;
          this.window.details.show = true;
        },
        close: () => {
          this.window.details.show = false;
          this.window.details.data = undefined;
        },
      },
      on: {
        ok: async (item: InspectionTask) => {
          this.task.details.to.close();
          // 建完直接刷新列表，并选中刚保存的那条
          await this.task.table.to.search();
          let data = this.task.table.datas.find((x) => x.Id === item.Id);
          if (data) {
            this.task.table.on.select(data);
          }
        },
        cancel: () => {
          this.task.details.to.close();
        },
      },
    },
  };

  /** 任务的途径点 → 地图上的点位（和详情页里用的是同一套换算） */
  private markers(item?: InspectionTask): Costmap2DMapPoint[] {
    if (!item) {
      return [];
    }
    return (item.Poses ?? []).map((x, i) => {
      return {
        name: `${i + 1}`,
        color: '#1E90FF',
        position: GeoTool.costmap.toGeo(
          this.costmap.selected,
          x.Pose.X,
          x.Pose.Y,
        ) ?? [0, 0],
        course: x.Pose.Course ?? 0,
        waypoint: true,
      };
    });
  }

  protected async load() {
    this.costmap.selected = undefined;
    this.costmap.binary = undefined;
    this.task.details.to.close();
    this.task.execution.to.close();
    this.task.table.datas = [];
    this.task.table.selected = undefined;
    this.points = [];

    let id = this.task.table.args.costmapId;
    if (!id) {
      return;
    }

    this.loading = true;
    // 任务列表和代价地图互不依赖，一起发请求，别等几十 MB 的 PGM 下完再查列表
    let tasks = this.task.table.to.search();
    try {
      let loaded = await this.business.preview(id);
      this.costmap.selected = loaded.data;
      this.costmap.binary = loaded.binary;
    } catch (e) {
      console.error('[inspection] 代价地图加载失败', e);
    } finally {
      this.loading = false;
    }
    await tasks;
  }
}
