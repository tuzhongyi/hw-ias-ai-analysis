import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChange,
  SimpleChanges,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { Costmap2D } from '../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SystemModuleCostmapTableBusiness } from './system-module-costmap-table.business';
import { SystemModuleCostmapTableArgs } from './system-module-costmap-table.model';

@Component({
  selector: 'ias-system-module-costmap-table',
  imports: [CommonModule],
  templateUrl: './system-module-costmap-table.component.html',
  styleUrl: './system-module-costmap-table.component.less',
  providers: [SystemModuleCostmapTableBusiness],
})
export class SystemModuleCostmapTableComponent
  implements OnInit, OnChanges, OnDestroy
{
  @Input() operable = true;
  @Input() args = new SystemModuleCostmapTableArgs();
  @Input('load') _load?: EventEmitter<SystemModuleCostmapTableArgs>;
  @Input() selected?: Costmap2D;
  @Output() selectedChange = new EventEmitter<Costmap2D | undefined>();
  @Output() loaded = new EventEmitter<Costmap2D[]>();
  @Output() error = new EventEmitter<Error>();
  @Output() modify = new EventEmitter<Costmap2D>();
  @Output() delete = new EventEmitter<Costmap2D>();
  @Output() control = new EventEmitter<Costmap2D>();

  datas: Costmap2D[] = [];

  widths = ['65px', 'auto', '100px'];
  private subscription = new Subscription();

  constructor(private business: SystemModuleCostmapTableBusiness) {}

  private change = {
    operable: (simple: SimpleChange) => {
      if (simple) {
        if (!this.operable) {
          this.widths = ['65px', 'auto', '0px'];
        }
      }
    },
  };

  ngOnChanges(changes: SimpleChanges): void {
    this.change.operable(changes['operable']);
  }

  ngOnInit(): void {
    if (this._load) {
      let sub = this._load.subscribe(() => {
        this.load(this.args);
      });
      this.subscription.add(sub);
    }
    this.load(this.args);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private load(args: SystemModuleCostmapTableArgs) {
    this.business
      .load(args)
      .then((x) => {
        this.datas = x;
        this.loaded.emit(x);
      })
      .catch((e) => {
        this.error.emit(e);
      });
  }

  /** 点一行就是「要看这张图」，重复点同一行也再发一次，地图会重新加载 */
  onselect(item: Costmap2D) {
    this.selected = item;
    this.selectedChange.emit(item);
  }

  /** 操作列按钮不冒泡到行上，免得点编辑/删除顺带把地图刷一遍 */
  onmodify(item: Costmap2D, e: Event) {
    e.stopPropagation();
    this.modify.emit(item);
  }

  ondelete(item: Costmap2D, e: Event) {
    e.stopPropagation();
    this.delete.emit(item);
  }

  oncontrol(item: Costmap2D, e: Event) {
    e.stopPropagation();
    // 没有绑定设备时不能下发控制
    if (!item.MobileDeviceIds?.length) {
      return;
    }
    this.control.emit(item);
  }
}
