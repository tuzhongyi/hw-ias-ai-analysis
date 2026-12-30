import { Subscription } from 'rxjs';
import { MobileDevice } from '../../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { PathTool } from '../../../../../../../../common/tools/path-tool/path.tool';
import { IASMapAMapInfoController } from '../../../../../../share/map/controller/amap/info/ias-map-amap-info.controller';
import { IIASMapAMapInfo } from '../../../../../../share/map/controller/amap/info/ias-map-amap-info.model';
import { IASMapAMapMarkerEvent } from '../../../../../../share/map/controller/amap/marker/ias-map-amap-marker.model';
import { SystemMainMapAMapDeviceMarkerController } from './system-main-map-amap-device-marker.controller';

export class SystemMainMapAMapDeviceMarkerLayerController {
  event = new IASMapAMapMarkerEvent<MobileDevice>();

  /** 悬停名称窗相对设备点的偏移：设备图标是中心锚点、半径 15px，贴近图标上方即可 */
  private static readonly INFO_OFFSET: [number, number] = [0, -30];

  constructor(
    private map: AMap.Map,
    private info: IASMapAMapInfoController,
    private subscription: Subscription,
    private path: PathTool,
  ) {
    this.layer = this.init(map);
  }
  private layer: AMap.LabelsLayer;
  private points: SystemMainMapAMapDeviceMarkerController[] = [];

  private init(map: AMap.Map) {
    let layer = new AMap.LabelsLayer({
      collision: false,
      allowCollision: false,
      zooms: [0, 50],
    });
    map.add(layer);
    return layer;
  }

  private regist(
    point: SystemMainMapAMapDeviceMarkerController,
    subscription: Subscription,
  ) {
    let sub1 = point.event.mouseover.subscribe((data) => {
      let info: IIASMapAMapInfo = {
        Name: data.Name,
      };
      if (data.Location) {
        info.Location = [
          data.Location.GCJ02.Longitude,
          data.Location.GCJ02.Latitude,
        ];
      }
      this.info.add(
        info,
        undefined,
        SystemMainMapAMapDeviceMarkerLayerController.INFO_OFFSET,
      );
      this.event.mouseover.emit(data);
    });
    subscription.add(sub1);
    let sub2 = point.event.mouseout.subscribe((data) => {
      this.info.remove();
      this.event.mouseout.emit(data);
    });
    subscription.add(sub2);
    let sub3 = point.event.click.subscribe((data) => {
      this.select(data);
      this.event.click.emit(data);
    });
    subscription.add(sub3);
    let sub4 = point.event.dblclick.subscribe((data) => {
      this.select(data);
      this.event.dblclick.emit(data);
    });
    subscription.add(sub4);
  }

  async load(datas: MobileDevice[]) {
    let markers = [];
    for (let i = 0; i < datas.length; i++) {
      const data = datas[i];
      if (data.Location) {
        let point = new SystemMainMapAMapDeviceMarkerController(
          data,
          this.path,
        );
        this.regist(point, this.subscription);
        markers.push(point.marker);
        this.points.push(point);
      }
    }
    this.layer.add(markers);
    return markers;
  }

  /**
   * 把一批设备的标记框进视野。按 Id 找图上已有的标记 ——
   * 没有坐标的设备本来就画不出标记，直接跳过
   */
  focus(datas: MobileDevice[]) {
    let markers: AMap.LabelMarker[] = [];
    datas.forEach((data) => {
      let point = this.points.find((x) => x.data.Id === data.Id);
      if (point) {
        markers.push(point.marker);
      }
    });
    if (markers.length == 0) return;
    this.map.setFitView(markers, false);
  }

  clear() {
    this.layer.clear();
    this.points = [];
  }

  mouseover(data: MobileDevice) {
    let info: IIASMapAMapInfo = {
      Name: data.Name,
    };
    if (data.Location) {
      info.Location = [
        data.Location.GCJ02.Longitude,
        data.Location.GCJ02.Latitude,
      ];
    }
    this.info.add(
      info,
      undefined,
      SystemMainMapAMapDeviceMarkerLayerController.INFO_OFFSET,
    );
    let point = this.points.find((x) => x.data.Id === data.Id);
    if (point) {
      point.hover();
    }
  }
  mouseout(data: MobileDevice) {
    this.info.remove();
    let point = this.points.find((x) => x.data.Id === data.Id);
    if (point) {
      point.out();
    }
  }

  select(data: MobileDevice) {
    this.blur();
    let point = this.points.find((x) => x.data.Id === data.Id);
    if (point) {
      point.select();
    }
  }

  blur() {
    this.points.forEach((x) => {
      if (x.selected) {
        x.blur();
      }
    });
  }
}
