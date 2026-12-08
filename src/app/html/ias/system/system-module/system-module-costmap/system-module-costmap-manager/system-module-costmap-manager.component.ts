import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { UploadControlComponent } from '../../../../../../common/components/upload-control/upload-control.component';
import {
  FileReadType,
  UploadControlFile,
} from '../../../../../../common/components/upload-control/upload-control.model';
import { WindowConfirmComponent } from '../../../../../../common/components/window-confirm/window-confirm.component';
import { MobileDevice } from '../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { CostmapBusiness } from '../../../../share/costmap/costmap.business';
import { CostmapComponent } from '../../../../share/costmap/costmap.component';
import { WindowComponent } from '../../../../share/window/component/window.component';
import { SystemModuleCostmapLocal } from '../business/local/system-module-costmap-local.business';
import { SystemModuleCostmapControlBusiness } from '../system-module-costmap-control/business/system-module-costmap-control.business';
import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control/system-module-costmap-control-manager/system-module-costmap-control-manager.component';
import { SystemModuleCostmapDetailsManagerComponent } from '../system-module-costmap-details/system-module-costmap-details-manager/system-module-costmap-details-manager.component';
import { SystemModuleCostmapTableComponent } from '../system-module-costmap-table/system-module-costmap-table.component';
import { SystemModuleCostmapTableArgs } from '../system-module-costmap-table/system-module-costmap-table.model';
import { SystemModuleCostmapManagerWindow } from './system-module-costmap-manager.window';

@Component({
  selector: 'ias-system-module-costmap-manager',
  imports: [
    CommonModule,
    FormsModule,
    UploadControlComponent,
    WindowComponent,
    WindowConfirmComponent,
    SystemModuleCostmapTableComponent,
    CostmapComponent,
    SystemModuleCostmapDetailsManagerComponent,
    SystemModuleCostmapControlManagerComponent,
  ],
  templateUrl: './system-module-costmap-manager.component.html',
  styleUrl: './system-module-costmap-manager.component.less',
  providers: [SystemModuleCostmapControlBusiness],
})
export class SystemModuleCostmapManagerComponent {
  @Input() iswindow = false;
  @Input() operable = true;

  /** 当前显示在地图上的代价地图 */
  data?: Costmap2D;
  /** 对应的 PGM 二进制，直接交给地图 */
  binary?: ArrayBuffer;
  /** 取信息 + PGM 的阶段；渲染阶段由地图组件自己管 */
  loading = false;

  /** 页面上那张地图的当前视野（由 ias-costmap 的 viewchange 输出更新） */
  mapview?: { center: [number, number]; zoom: number };

  constructor(
    private business: CostmapBusiness,
    private controlbusiness: SystemModuleCostmapControlBusiness,
    private toastr: ToastrService,
  ) {}

  window = new SystemModuleCostmapManagerWindow();

  /** 远程控制窗：设备选择放在窗口标题栏右侧 */
  control = {
    devices: [] as MobileDevice[],
    deviceid: undefined as string | undefined,
    open: (item: Costmap2D) => {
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

  onsearch() {
    this.table.load.emit(this.table.args);
  }

  table = {
    args: new SystemModuleCostmapTableArgs(),
    load: new EventEmitter<SystemModuleCostmapTableArgs>(),
    datas: [] as Costmap2D[],
    selected: undefined as Costmap2D | undefined,
    /** 刷新后要自动选中的 Id（新建成功后用） */
    pending: undefined as string | undefined,
    onload: (x: Costmap2D[]) => {
      this.table.datas = x;
      let id = this.table.pending;
      this.table.pending = undefined;
      if (id) {
        let item = x.find((y) => y.Id === id);
        if (item) {
          this.table.onselect(item);
        } else {
          console.warn('[costmap] 新建的记录没在列表里找到', id);
        }
      }
    },
    /** 每次选中都重新取一遍信息和 PGM，地图跟着重新加载 */
    onselect: (item?: Costmap2D) => {
      this.table.selected = item;
      if (item) {
        // loading 由地图渲染完的 loaded 事件收尾
        this.loading = true;
        this.business
          .preview(item.Id)
          .then((x) => {
            this.data = x.data;
            this.binary = x.binary;
          })
          .catch((e) => {
            console.error('[costmap] 代价地图加载失败', e);
            this.loading = false;
          });
      } else {
        this.data = undefined;
        this.binary = undefined;
        this.loading = false;
      }
    },
  };

  /**
   * 本地加载：PGM + geo.json / map.yaml 可以一起选，也可以只选其中一个（与上次的结果合并）。
   * upload-control 是每个文件回调一次，所以先把这一批文件攒齐再一起交给 business
   */
  upload = {
    accept: '.pgm,.json,.yaml,.yml',
    type: FileReadType.ArrayBuffer,
    files: [] as File[],
    timer: undefined as number | undefined,
    do: (file: UploadControlFile) => {
      if (file.data instanceof ArrayBuffer) {
        this.upload.files.push(new File([file.data], file.filename));
      }
      window.clearTimeout(this.upload.timer);
      // 同一批文件的读盘回调前后脚到，稍等一下凑齐再加载
      this.upload.timer = window.setTimeout(() => this.load(), 300);
    },
  };

  /** 本地文件 → Costmap2D（在 business.local 里），然后打开详情页去新建 */
  private async load() {
    let files = this.upload.files;
    this.upload.files = [];
    if (files.length == 0) {
      return;
    }

    // 每次加载都用一个新实例，避免上一批选过的 geo.json / yaml 残留
    let local = new SystemModuleCostmapLocal();
    let loaded = await local.load(files, this.mapview?.center);
    if (!loaded) {
      return;
    }
    this.edit.create(loaded.data, loaded.binary, loaded.unlocated);
  }

  /** 详情页：本地加载出来的是「新建」，表格里点编辑的是「修改」 */
  edit = {
    create: (
      data: Costmap2D,
      binary: ArrayBuffer,
      unlocated: boolean,
    ) => {
      // 不传 viewport：详情按图片自己的位置 fit（yaml 的图中心已经摆在管理页中心，
      // 小图也不会因为沿用了管理页的缩放而离得太远）
      this.window.details.viewport = undefined;
      this.window.details.creating = true;
      this.window.details.data = data;
      this.window.details.binary = binary;
      this.window.details.adjustable = unlocated;
      this.window.details.show = true;
    },
    open: (item: Costmap2D) => {
      // 编辑已有代价地图：按它自己的位置定位
      let open = (data: Costmap2D) => {
        this.window.details.viewport = undefined;
        this.window.details.creating = false;
        this.window.details.data = data;
        this.window.details.binary = undefined;
        // 编辑已有代价地图也可以调图：拖动 / 缩放 / 旋转 PGM 后重新保存
        this.window.details.adjustable = true;
        this.window.details.show = true;
      };
      // 详情用管理页地图那份数据（按 id 取全量），保证设备位置和地图上一致
      if (this.data?.Id === item.Id) {
        open(this.data);
        return;
      }
      this.business
        .preview(item.Id)
        .then((x) => open(x.data))
        .catch((e) => {
          console.error('[costmap] 代价地图加载失败', e);
          open(item);
        });
    },
    ok: (item: Costmap2D) => {
      let creating = this.window.details.creating;
      this.edit.close();
      if (creating) {
        // 刷新后选中刚建好的那条，地图走表格选中的那套逻辑
        this.table.pending = item.Id;
      } else if (this.table.selected?.Id === item.Id) {
        this.table.onselect(item);
      }
      this.table.load.emit(this.table.args);
    },
    cancel: () => {
      this.edit.close();
    },
    close: () => {
      this.window.details.show = false;
      this.window.details.data = undefined;
      this.window.details.binary = undefined;
      this.window.details.creating = false;
    },
  };

  delete = {
    confirm: (item: Costmap2D) => {
      this.window.confirm.data = item;
      this.window.confirm.show = true;
    },
    ok: () => {
      let item = this.window.confirm.data;
      if (!item) {
        return;
      }
      this.business
        .delete(item.Id)
        .then(() => {
          this.window.confirm.show = false;
          this.window.confirm.data = undefined;
          // 删掉的是当前正在显示的那条，把地图上的图片一起清掉
          if (this.table.selected?.Id === item.Id) {
            this.table.selected = undefined;
            this.data = undefined;
            this.binary = undefined;
            this.loading = false;
          }
          this.table.load.emit(this.table.args);
          this.toastr.success('删除成功');
        })
        .catch((e) => {
          console.error('[costmap] 代价地图删除失败', e);
          this.toastr.error('删除失败');
        });
    },
    cancel: () => {
      this.window.confirm.show = false;
      this.window.confirm.data = undefined;
    },
  };
}
