import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { GpsTaskSampleRecord } from '../../../../../common/data-core/models/arm/analysis/llm/gps-task-sample-record.model';
import { MobileEventRecord } from '../../../../../common/data-core/models/arm/event/mobile-event-record.model';
import { MobileDevice } from '../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { SystemMainCardDeviceRouteStatisticComponent } from '../system-main-card/system-main-card-device-route-statistic/system-main-card-device-route-statistic/system-main-card-device-route-statistic.component';
import { SystemMainCardDeviceStateComponent } from '../system-main-card/system-main-card-device-state/system-main-card-device-state.component';
import { SystemMainCardEventChartBarRoadObjectComponent } from '../system-main-card/system-main-card-event-chart/system-main-card-event-chart-bar-roadobject/system-main-card-event-chart-bar-roadobject.component';
import { SystemMainCardEventChartLineRealtimeComponent } from '../system-main-card/system-main-card-event-chart/system-main-card-event-chart-line-realtime/system-main-card-event-chart-line-realtime.component';
import { SystemMainCardEventChartLineRoadObjectComponent } from '../system-main-card/system-main-card-event-chart/system-main-card-event-chart-line-roadobject/system-main-card-event-chart-line-roadobject.component';
import { SystemMainCardEventChartLineSampleComponent } from '../system-main-card/system-main-card-event-chart/system-main-card-event-chart-line-sample/system-main-card-event-chart-line-sample.component';
import { SystemMainCardEventChartLineShopComponent } from '../system-main-card/system-main-card-event-chart/system-main-card-event-chart-line-shop/system-main-card-event-chart-line-shop.component';
import { SystemMainCardEventRealtimeStatisticComponent } from '../system-main-card/system-main-card-event-realtime-statistic/system-main-card-event-realtime-statistic/system-main-card-event-realtime-statistic.component';
import { SystemMainCardEventTableComponent } from '../system-main-card/system-main-card-event-table/system-main-card-event-table.component';
import { SystemMainCardShopStatisticComponent } from '../system-main-card/system-main-card-shop-statistic/system-main-card-shop-statistic.component';
import { SystemMainCardStatisticEventRoadObjectComponent } from '../system-main-card/system-main-card-statistic-event-road-object/system-main-card-statistic-event-road-object/system-main-card-statistic-event-road-object.component';
import { SystemMainCardStatisticEventShopComponent } from '../system-main-card/system-main-card-statistic-event-shop/system-main-card-statistic-event-shop/system-main-card-statistic-event-shop.component';
import { SystemMainCardStatisticEventComponent } from '../system-main-card/system-main-card-statistic-event/system-main-card-statistic-event/system-main-card-statistic-event.component';
import { SystemMainCardStatisticNumberDivisionListComponent } from '../system-main-card/system-main-card-statistic-number-division/system-main-card-statistic-number-division-list/system-main-card-statistic-number-division-list.component';
import { SystemMainCardStatisticNumberComponent } from '../system-main-card/system-main-card-statistic-number/system-main-card-statistic-number/system-main-card-statistic-number.component';
import { SystemMainManagerCard } from '../system-main-manager/card/system-main-manager.card';
import { SystemMainManagerPanel } from '../system-main-manager/panel/system-main-manager.panel';
import { SyatemMainMapNavigation } from '../system-main-map-navigation/system-main-map-navigation.model';

@Component({
  selector: 'ias-system-main-manager-card',
  imports: [
    CommonModule,

    SystemMainCardStatisticNumberComponent,
    SystemMainCardStatisticNumberDivisionListComponent,
    SystemMainCardDeviceStateComponent,
    SystemMainCardShopStatisticComponent,
    SystemMainCardEventRealtimeStatisticComponent,
    SystemMainCardDeviceRouteStatisticComponent,
    SystemMainCardEventTableComponent,
    SystemMainCardStatisticEventComponent,
    SystemMainCardStatisticEventShopComponent,
    SystemMainCardStatisticEventRoadObjectComponent,
    SystemMainCardEventChartLineRealtimeComponent,
    SystemMainCardEventChartLineShopComponent,
    SystemMainCardEventChartLineSampleComponent,

    SystemMainCardEventChartLineRoadObjectComponent,
    SystemMainCardEventChartBarRoadObjectComponent,
  ],
  templateUrl: './system-main-manager-card.component.html',
  styleUrl: './system-main-manager-card.component.less',
})
export class SystemMainManagerCardComponent {
  @Input() panel!: SystemMainManagerPanel;
  @Input() card!: SystemMainManagerCard;
  @Input() load!: EventEmitter<void>;
  @Input() devices: MobileDevice[] = [];
  @Input() shops: MobileEventRecord[] = [];
  @Input() realtimes: MobileEventRecord[] = [];
  @Input() samples: GpsTaskSampleRecord[] = [];
  /** 设备状态列表点某台设备：交给主页面地图定位 */
  @Output() deviceposition = new EventEmitter<MobileDevice>();
  Navigation = SyatemMainMapNavigation;
}
