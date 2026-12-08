import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { CostmapBusiness } from '../../../../../share/costmap/costmap.business';
import { CostmapComponent } from '../../../../../share/costmap/costmap.component';
import { Costmap2DMapPoint } from '../../../../../share/costmap/costmap.model';

/** 远程控制用的地图：代价地图 + 设备位置（共享地图自带的设备标记） */
@Component({
  selector: 'ias-system-module-costmap-control-map',
  imports: [CommonModule, CostmapComponent],
  templateUrl: './system-module-costmap-control-map.component.html',
  styleUrl: './system-module-costmap-control-map.component.less',
})
export class SystemModuleCostmapControlMapComponent implements OnChanges {
  /** 要显示的代价地图 */
  @Input() data?: Costmap2D;
  /** 设备当前位置标记（移动后更新） */
  @Input() point?: Costmap2DMapPoint;
  /** 把镜头移到这个经纬度（画中画切换后对准设备） */
  @Input() center?: [number, number];

  /** PGM 二进制，地图直接用它出图 */
  binary?: ArrayBuffer;
  loading = false;

  private id?: string;

  constructor(private business: CostmapBusiness) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data']) {
      this.load();
    }
  }

  /** 按 Id 取一次 PGM；重复的数据不重复拉 */
  private load() {
    let id = this.data?.Id;
    if (!id) {
      this.id = undefined;
      this.binary = undefined;
      this.loading = false;
      return;
    }
    if (this.id === id) {
      return;
    }
    this.id = id;
    this.loading = true;
    this.business
      .binary(id)
      .then((x) => {
        if (this.id === id) {
          this.binary = x;
        }
      })
      .catch((e) => {
        console.error('[costmap] 控制页地图图片加载失败', e);
      })
      .finally(() => {
        if (this.id === id) {
          this.loading = false;
        }
      });
  }
}
