import { CommonModule } from '@angular/common';
import {
  ApplicationRef,
  Component,
  NgZone,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { HowellSelectComponent } from '../../../../../../common/components/hw-select/select-control.component';
import { WindowConfirmComponent } from '../../../../../../common/components/window-confirm/window-confirm.component';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { InspectionTaskExecution } from '../../../../../../common/data-core/models/arm/ros2/inspection-task-execution.model';
import { InspectionTaskPoseExecution } from '../../../../../../common/data-core/models/arm/ros2/inspection-task-pose-execution.model';
import { InspectionTask } from '../../../../../../common/data-core/models/arm/ros2/inspection-task.model';
import { GeoTool } from '../../../../../../common/tools/geo-tool/geo.tool';
import { ComponentTool } from '../../../../../../common/tools/component-tool/component.tool';
import {
  Costmap2DMapPoint,
  Costmap2DMapPointInfo,
} from '../../../../share/costmap/costmap.model';
import { PictureListComponent } from '../../../../share/picture/picture-list/picture-list.component';
import { WindowComponent } from '../../../../share/window/component/window.component';
import { SystemMainCardContainerComponent } from '../../../system-main/system-main-card/system-main-card-container/system-main-card-container.component';
import { SystemModuleCostmapControlBusiness } from '../../../system-module/system-module-costmap/system-module-costmap-control/business/system-module-costmap-control.business';
import { SystemModuleCostmapControlManagerComponent } from '../../../system-module/system-module-costmap/system-module-costmap-control/system-module-costmap-control-manager/system-module-costmap-control-manager.component';
import { SystemTaskInspectionBusiness } from '../business/system-task-inspection.business';
import { SystemTaskInspectionArgs } from '../business/system-task-inspection.model';
import { SystemTaskInspectionSource } from '../business/system-task-inspection.source';
import { SystemTaskInspectionDetailsManagerComponent } from '../system-task-inspection-details/system-task-inspection-details-manager/system-task-inspection-details-manager.component';
import { SystemTaskInspectionExecutionManagerComponent } from '../system-task-inspection-execution/system-task-inspection-execution-manager/system-task-inspection-execution-manager.component';
import { SystemTaskInspectionExecutionPoseInfoComponent } from '../system-task-inspection-execution/system-task-inspection-execution-pose-info/system-task-inspection-execution-pose-info.component';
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
    SystemTaskInspectionMapComponent,
    SystemTaskInspectionTableComponent,
    SystemTaskInspectionExecutionManagerComponent,
    SystemTaskInspectionDetailsManagerComponent,
    SystemModuleCostmapControlManagerComponent,
    SystemMainCardContainerComponent,
    HowellSelectComponent,
    PictureListComponent,
  ],
  templateUrl: './system-task-inspection-manager.component.html',
  styleUrl: './system-task-inspection-manager.component.less',
  providers: [
    SystemTaskInspectionBusiness,
    SystemTaskInspectionSource,
    SystemModuleCostmapControlBusiness,
  ],
})
export class SystemTaskInspectionManagerComponent implements OnInit {
  constructor(
    private business: SystemTaskInspectionBusiness,
    private controlbusiness: SystemModuleCostmapControlBusiness,
    public source: SystemTaskInspectionSource,
    private toastr: ToastrService,
    private tool: ComponentTool,
    private appref: ApplicationRef,
    private ngzone: NgZone,
  ) {}

  /** 代价地图取数阶段 */
  loading = false;

  window = new SystemTaskInspectionManagerWindow();

  /** 选中任务后在地图上显示的途径点 */
  points: Costmap2DMapPoint[] = [];

  /** 确认框：按当前动作（删除 / 执行）分派 */
  confirm = {
    ok: () => {
      if (this.window.confirm.action === 'execute') {
        this.task.table.on.execute.ok();
      } else {
        this.task.table.on.delete.ok();
      }
    },
    cancel: () => {
      if (this.window.confirm.action === 'execute') {
        this.task.table.on.execute.cancel();
      } else {
        this.task.table.on.delete.cancel();
      }
    },
  };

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

  /** 远程控制窗：对当前选中的代价地图做设备控制（和代价地图管理页同一个组件） */
  control = {
    /** 可选的执行设备（代价地图绑定的设备） */
    devices: [] as MobileDevice[],
    /** 当前选择的设备，切换后控制页会重新连接 */
    deviceid: undefined as string | undefined,
    open: () => {
      let item = this.costmap.selected;
      if (!item) {
        return;
      }
      this.window.control.data = item;
      this.window.control.show = true;
      this.control.load(item);
    },
    load: (item: Costmap2D) => {
      this.control.devices = [];
      this.control.deviceid = undefined;
      this.controlbusiness.devices().then((x) => {
        let ids = item.MobileDeviceIds ?? [];
        this.control.devices = x.filter((d) => ids.includes(d.Id));
        this.control.deviceid = this.control.devices[0]?.Id;
      });
    },
    select: (id: string) => {
      this.control.deviceid = id;
    },
    close: () => {
      this.window.control.show = false;
      this.window.control.data = undefined;
      this.control.devices = [];
      this.control.deviceid = undefined;
    },
  };

  task = {
    /** 任务列表：筛选条件和选中项都挂在 table 上 */
    table: {
      args: {} as SystemTaskInspectionArgs,
      datas: [] as InspectionTask[],
      selected: undefined as InspectionTask | undefined,

      /**
       * 任务列表面板：默认隐藏，选好代价地图（包括自动选中唯一一张）后滑入；
       * 「查找」用来刷新，点关闭可以收起
       */
      show: false,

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
            this.window.confirm.action = 'delete';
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
        /** 执行任务：先弹框确认，确认后调执行接口 */
        execute: {
          confirm: (item: InspectionTask) => {
            this.window.confirm.action = 'execute';
            this.window.confirm.data = item;
            this.window.confirm.show = true;
          },
          ok: async () => {
            let item = this.window.confirm.data;
            if (!item) {
              return;
            }
            try {
              await this.business.execute(item.Id);
              this.window.confirm.show = false;
              this.window.confirm.data = undefined;
              this.toastr.success('任务开始执行');
            } catch (e) {
              console.error('[inspection] 任务执行失败', e);
              this.toastr.error('执行失败');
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
      show: false,
      to: {
        open: (item: InspectionTask) => {
          if (!this.costmap.selected) {
            return;
          }
          this.task.execution.task = item;
          this.task.execution.show = true;
          // 隐藏任务列表，顺便清掉任务的选中和地图上的任务途径点
          this.task.table.show = false;
          this.task.table.on.select(undefined);
        },
        /** 返回任务列表 */
        back: () => {
          this.task.execution.to.close();
          this.task.table.show = true;
        },
        close: () => {
          this.task.execution.show = false;
          this.task.execution.task = undefined;
          // 执行情况的途径点跟着收掉
          this.points = [];
        },
      },
      on: {
        /** 执行记录选中 / 清空：把这次执行的到达途径点画到地图上 */
        loaded: (item?: InspectionTaskExecution) => {
          this.points = this.executionmarkers(item);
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

  /**
   * 地图点位的悬停信息窗：执行情况的途径点带 data，生成行为名称 / 详情窗；
   * 任务途径点没有 data，不弹
   */
  pointinfo = (
    point: Costmap2DMapPoint,
  ): Costmap2DMapPointInfo | undefined => {
    let pose = point.data as InspectionTaskPoseExecution | undefined;
    if (!pose) {
      return undefined;
    }
    let component =
      this.tool.create<SystemTaskInspectionExecutionPoseInfoComponent>(
        SystemTaskInspectionExecutionPoseInfoComponent,
        {
          data: pose,
          actions: this.source.actions,
          states: this.source.actionstates,
        },
      );
    // 信息窗里点照片：用窗口显示大图。信息窗是地图事件里动态建的，
    // 用 ngZone.run 保证窗口状态变化能触发渲染
    component.instance.picture.subscribe((x) => {
      this.ngzone.run(() => this.window.picture.open(x));
    });
    return {
      content: this.tool.get.html(component),
      destroy: () => {
        this.appref.detachView(component.hostView);
        component.destroy();
      },
    };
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

  /** 执行情况 → 地图上的到达途径点（带执行数据，悬停时看行为） */
  private executionmarkers(item?: InspectionTaskExecution): Costmap2DMapPoint[] {
    if (!item || !this.costmap.selected) {
      return [];
    }
    return (item.Poses ?? [])
      .filter((x) => !!x.ArrivedPose)
      .map((x) => {
        let pose = x.ArrivedPose!;
        return {
          name: `${x.Id}`,
          color: '#1E90FF',
          position: GeoTool.costmap.toGeo(
            this.costmap.selected,
            pose.X,
            pose.Y,
          ) ?? [0, 0],
          course: pose.Course ?? 0,
          waypoint: true,
          data: x,
        };
      });
  }

  protected async load() {
    this.costmap.selected = undefined;
    this.costmap.binary = undefined;
    // 换代价地图：控制窗连的是旧图，一起关掉
    this.control.close();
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
