import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SystemModuleCostmapBusiness } from '../../business/system-module-costmap.business';
import { SystemModuleCostmapDetailsInfoComponent } from '../system-module-costmap-details-info/system-module-costmap-details-info.component';
import { SystemModuleCostmapDetailsMapComponent } from '../system-module-costmap-details-map/system-module-costmap-details-map.component';

@Component({
  selector: 'ias-system-module-costmap-details-manager',
  imports: [
    CommonModule,
    FormsModule,
    SystemModuleCostmapDetailsInfoComponent,
    SystemModuleCostmapDetailsMapComponent,
  ],
  templateUrl: './system-module-costmap-details-manager.component.html',
  styleUrl: './system-module-costmap-details-manager.component.less',
  providers: [SystemModuleCostmapBusiness],
})
export class SystemModuleCostmapDetailsManagerComponent implements OnInit {
  /** 代价地图：新建时是本地转换出来的，编辑时是列表里的那条 */
  @Input() data?: Costmap2D;
  /** 新建时提交的 PGM 原始二进制 */
  @Input() binary?: ArrayBuffer;
  /** true 走创建，false 走修改 */
  @Input() creating = false;
  @Output() ok = new EventEmitter<Costmap2D>();
  @Output() cancel = new EventEmitter<void>();

  constructor(
    private business: SystemModuleCostmapBusiness,
    private toastr: ToastrService,
  ) {}

  /** 改的是副本，取消时不会污染外面那条 */
  model = new Costmap2D();
  /** 给地图用的数据：model 的副本 + PGM（base64） */
  view?: Costmap2D;

  async ngOnInit() {
    if (!this.data) {
      return;
    }
    this.model = Object.assign(new Costmap2D(), this.data);
    if (!this.creating) {
      // 列表里来的 BirthPoint 是服务端的 WGS84，转成内存用的 GCJ02；
      // 本地加载出来的已经是 GCJ02，不能再转一次
      this.business.localize(this.model);
    }

    if (this.creating) {
      // 本地加载的数据里已经带着 base64 的 PGM，直接给地图
      this.view = Object.assign(new Costmap2D(), this.model);
      return;
    }

    // 列表里只有 MD5，没有图片数据；地图要的是 base64 的 PGM，单独取一次。
    // 取回来放 view 里，不动 model，免得把用户已经改的内容覆盖掉
    try {
      let binary = await this.business.base64(this.data.Id);
      this.view = Object.assign(new Costmap2D(), this.model, {
        BinaryMD5: binary,
      });
    } catch (e) {
      console.error('[costmap] 代价地图图片加载失败', e);
    }
  }

  on = {
    ok: () => {
      let name = this.model.Name?.trim();
      if (!name) {
        this.toastr.warning('请输入名称');
        return;
      }
      this.model.Name = name;

      let promise: Promise<Costmap2D>;
      if (this.creating) {
        if (!this.binary) {
          this.toastr.error('缺少 PGM 数据，请重新加载');
          return;
        }
        promise = this.business.create(this.model, this.binary);
      } else {
        promise = this.business.update(this.model);
      }

      promise
        .then((x) => {
          this.toastr.success(this.creating ? '创建成功' : '保存成功');
          this.ok.emit(x);
        })
        .catch((e) => {
          console.error('[costmap] 代价地图保存失败', e);
          this.toastr.error(this.creating ? '创建失败' : '保存失败');
        });
    },
    cancel: () => {
      this.cancel.emit();
    },
  };
}
