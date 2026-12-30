import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { GpsTaskSampleRecord } from '../../../../../common/data-core/models/arm/analysis/llm/gps-task-sample-record.model';
import { MobileEventRecord } from '../../../../../common/data-core/models/arm/event/mobile-event-record.model';
import { MobileDevice } from '../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { RoadObject } from '../../../../../common/data-core/models/arm/geographic/road-object.model';
import { ShopRegistration } from '../../../../../common/data-core/models/arm/geographic/shop-registration.model';
import { EnumNameValue } from '../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { GlobalStorage } from '../../../../../common/storage/global.storage';
import { DateTimeTool } from '../../../../../common/tools/date-time-tool/datetime.tool';
import { ObjectTool } from '../../../../../common/tools/object-tool/object.tool';
import { wait } from '../../../../../common/tools/wait';
import { SystemMapPanelDetailsRoadObjectComponent } from '../../system-map/system-map-panel-details-road-object/system-map-panel-details-road-object.component';
import { SystemMapPanelDetailsShopRegistrationComponent } from '../../system-map/system-map-panel-details-shop-registration/system-map-panel-details-shop-registration.component';
import { SystemMapStatisticComponent } from '../../system-map/system-map-statistic/system-map-statistic.component';
import { SystemMainManagerCardComponent } from '../system-main-manager-card/system-main-manager-card.component';
import { SystemMainManagerWindow } from '../system-main-manager-window/controller/system-main-manager.window';
import { SystemMainManagerWindowComponent } from '../system-main-manager-window/system-main-manager-window.component';
import { SystemMainMapHeatmapFilterComponent } from '../system-main-map-heatmap/system-main-map-heatmap-filter/system-main-map-heatmap-filter.component';
import { SystemMainMapHeatmapSettingsComponent } from '../system-main-map-heatmap/system-main-map-heatmap-settings/system-main-map-heatmap-settings.component';
import { SystemMainMapNavigationComponent } from '../system-main-map-navigation/system-main-map-navigation.component';
import {
  EventMode,
  SyatemMainMapNavigation,
} from '../system-main-map-navigation/system-main-map-navigation.model';
import { SystemMainMapStateRoadObjectComponent } from '../system-main-map-state/system-main-map-state-road-object/system-main-map-state-road-object.component';
import { SystemMainMapStateShopComponent } from '../system-main-map-state/system-main-map-state-shop/system-main-map-state-shop.component';
import { SystemMainMapComponent } from '../system-main-map/system-main-map.component';
import { SystemMainPanelShopRegistrationTableManagerComponent } from '../system-main-panel/system-main-panel-shop-registration/system-main-panel-shop-registration-table-manager/system-main-panel-shop-registration-table-manager.component';
import { SystemMainManagerRoadObjectArgs } from './business/road-object/system-main-manager-road-object.model';
import { SystemMainManagerBusiness } from './business/system-main-manager.business';
import { SystemMainManagerShopArgs } from './business/system-main-manager.model';
import { SystemMainManagerCard } from './card/system-main-manager.card';
import { SystemMainManagerMapController } from './controller/system-main-manager-map.controller';
import { SystemMainManagerPanel } from './panel/system-main-manager.panel';

@Component({
  selector: 'ias-system-main-manager',
  imports: [
    CommonModule,
    FormsModule,
    SystemMainPanelShopRegistrationTableManagerComponent,
    SystemMainMapComponent,
    SystemMapPanelDetailsShopRegistrationComponent,
    SystemMainManagerWindowComponent,
    SystemMainMapNavigationComponent,
    SystemMainMapHeatmapFilterComponent,
    SystemMainMapHeatmapSettingsComponent,
    SystemMainMapStateShopComponent,
    SystemMainMapStateRoadObjectComponent,
    SystemMapStatisticComponent,
    SystemMainManagerCardComponent,
    SystemMapPanelDetailsRoadObjectComponent,
  ],
  templateUrl: './system-main-manager.component.html',
  styleUrl: './system-main-manager.component.less',
  providers: [SystemMainManagerBusiness],
})
export class SystemMainManagerComponent implements OnInit, OnDestroy {
  constructor(
    public business: SystemMainManagerBusiness,
    public toastr: ToastrService,
    public global: GlobalStorage,
  ) {
    this.window = new SystemMainManagerWindow();
  }

  EventMode = EventMode;
  Navigation = SyatemMainMapNavigation;

  window: SystemMainManagerWindow;
  load = new EventEmitter<void>();
  card = new SystemMainManagerCard(this);
  panel = new SystemMainManagerPanel(this);
  duration = DateTimeTool.all.day(new Date());

  map = new SystemMainManagerMapController(this);
  private timer?: any;

  ngOnInit(): void {
    wait(() => {
      return !this.global.display.loading;
    }).then(() => {
      this.loading();
      this.panel.navigation.change(SyatemMainMapNavigation.realtime, true);
      this.timer = setInterval(() => {
        this.loading();
        /**
         * 卡片都带 [load] 输入，这里是 60 秒一次的统一刷新信号。
         * 只放在定时器里：卡片自己 ngOnInit 都会先取一次数，
         * 初始化时再 emit 会让每张卡在首屏各发两遍请求
         */
        this.load.emit();
      }, 60 * 1000);
    });
  }
  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private loading(): void {
    if (this.global.display.map.shop) {
      this.init.shop();
    }
    this.init.device();
    this.init.realtime();
    this.init.sample();
    this.init.road.object();
  }

  private init = {
    shop: () => {
      this.shop.load();
    },
    device: () => {
      this.device.load();
    },
    realtime: () => {
      this.realtime.load();
    },
    sample: () => {
      this.gps.task.load();
    },
    road: {
      object: () => {
        this.road.object.load();
      },
    },
  };

  gps = {
    task: {
      datas: [] as GpsTaskSampleRecord[],
      load: () => {
        this.business.sample.load(this.duration).then((x) => {
          this.gps.task.datas = x;
          this.map.data.sample = x;
        });
      },
      on: {
        // loaded: (datas: MobileEventRecord[]) => {
        //   this.realtime.datas = datas.filter((x) => !x.Assignment?.Assigned);
        // },
        position: (data: GpsTaskSampleRecord) => {
          if (!data.Location) {
            this.toastr.warning('位置为空，无法定位');
            return;
          }
          this.map.moveto.emit(data);
        },
        details: (data: GpsTaskSampleRecord) => {
          // this.window.details.data = data;
          // this.window.details.show = true;
        },
      },
    },
  };

  realtime = {
    datas: [] as MobileEventRecord[],
    load: () => {
      this.business.mobile.load(this.duration, EventMode.realtime).then((x) => {
        this.realtime.datas = x;
        this.map.data.realtime = x.filter((y) => !y.Assignment?.Assigned);
        this.map.data.timeout = x.filter(
          (y) => !y.Assignment?.Assigned && y.IsTimeout,
        );
      });
    },
    on: {
      // loaded: (datas: MobileEventRecord[]) => {
      //   this.realtime.datas = datas.filter((x) => !x.Assignment?.Assigned);
      // },
      position: (data: MobileEventRecord) => {
        if (!data.Location) {
          this.toastr.warning('位置为空，无法定位');
          return;
        }
        this.map.moveto.emit(data);
      },
      details: (data: MobileEventRecord) => {
        this.window.details.mobile.open(data, this.realtime.datas);
      },
    },
  };

  device = {
    load: () => {
      this.business.device
        .load()
        .then((x) => {
          this.map.data.device = x;
        })
        .catch((e) => {
          console.error('[main] 设备加载失败', e);
        });
    },
    /**
     * 卡片点「在线 / 离线」：把这批设备交给地图去框视野。
     * 用 map.data.device 里的同一批对象筛，别重新建 —— 地图上的标记是按
     * 这批数据画的，换了对象就对不上了。
     * 口径和卡片一致：OnlineStatus 不是 0（含 undefined）都算离线，
     * 否则卡片上的离线数会和点进去框出来的标记数对不上
     */
    focus: (status: number) => {
      let datas = (this.map.data.device ?? []).filter((x) => {
        return status === 0 ? x.OnlineStatus === 0 : x.OnlineStatus !== 0;
      });
      this.map.device.focus.emit(datas);
    },
    /** 设备状态列表点某台设备：地图定位到它并选中标记 */
    locate: (device: MobileDevice) => {
      if (!device.Location) {
        this.toastr.warning('位置为空，无法定位');
        return;
      }
      this.map.device.locate.emit(device);
    },
  };

  shop = {
    data: {
      registration: [] as ShopRegistration[],
      record: [] as MobileEventRecord[],
    },
    selected: undefined as ShopRegistration | undefined,
    args: new SystemMainManagerShopArgs(),
    load: () => {
      this.business.shop.load(this.shop.args).then((x) => {
        this.shop.data.registration = x;
        this.map.data.shop = x;
        this.map.on.shop.filter(this.shop.args.states!);
      });
      this.business.mobile.load(this.duration, EventMode.shop).then((x) => {
        this.shop.data.record = x;
      });
    },
    search: (args: SystemMainManagerShopArgs) => {
      this.shop.args = args;
      this.shop.load();
    },
  };

  table = {
    on: {
      details: (item: ShopRegistration) => {
        this.map.on.shop.details(item);
      },
      position: (item: ShopRegistration) => {
        if (!item.Location) {
          this.toastr.warning('位置为空，无法定位');
          return;
        }
        this.map.select.emit(item);
      },
      item: {
        over: (item: ShopRegistration) => {
          this.map.over.emit(item);
        },
        out: (item: ShopRegistration) => {
          this.map.out.emit(item);
        },
      },
    },
  };

  alarm = {
    on: {
      video: async (data: MobileEventRecord) => {
        this.window.video.record.title =
          ObjectTool.model.MobileEventRecord.get.name(data);
        this.window.video.record.channels =
          data.Resources?.map((x) => {
            let channel = new EnumNameValue<number>();
            channel.Name = x.ResourceName;
            channel.Value = x.PositionNo ?? 0;
            return channel;
          }) ?? [];

        this.window.video.record.data = data;
        this.window.video.record.show = true;
      },
      details: (data: MobileEventRecord) => {
        this.window.details.mobile.open(data, this.alarm.list(data));
      },
    },
    /** 地图告警分实时、超时两层，翻页只在点中的那一层里走 */
    list: (data: MobileEventRecord): MobileEventRecord[] => {
      if (this.map.data.timeout.includes(data)) {
        return this.map.data.timeout;
      }
      if (this.map.data.realtime.includes(data)) {
        return this.map.data.realtime;
      }
      return [];
    },
  };

  road = {
    object: {
      datas: [] as RoadObject[],
      args: new SystemMainManagerRoadObjectArgs(),
      load: () => {
        this.business.road.object.load(this.road.object.args).then((x) => {
          this.road.object.datas = x;
          this.map.data.road.object = x;
          this.map.on.road.object.filter(this.road.object.args.states!);
        });
      },
    },
  };
}
