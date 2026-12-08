import { PathTool } from '../../../../../../common/tools/path-tool/path.tool';
import { SizeTool } from '../../../../../../common/tools/size-tool/size.tool';
import { Costmap2DMapPoint } from '../../costmap.model';

/**
 * 点位图层：把点位按 location-arrow 图标画到地图上，
 * 并把点位记下来给图例用
 */
export class CostmapMapAMapPointController {
  constructor(private map: AMap.Map) {}

  /** 画在地图上的点位 */
  private marks: AMap.Marker[] = [];

  /** 当前画出来的点位，给图例用。每次 load 覆盖 */
  readonly points: Costmap2DMapPoint[] = [];

  /** 图钉被点击，参数是画它的那个点位 */
  click?: (point: Costmap2DMapPoint) => void;
  /** 图钉被拖动，回传点位和新经纬度 */
  dragend?: (point: Costmap2DMapPoint, position: [number, number]) => void;
  /** 拖动过程中，回传点位和当前经纬度（实时调整用） */
  dragmove?: (point: Costmap2DMapPoint, position: [number, number]) => void;
  /** 拖动途径点箭头：回传点位和新朝向（度） */
  rotate?: (point: Costmap2DMapPoint, course: number) => void;
  /** 鼠标进入点位（途径点 / 图钉）：用来弹悬停信息窗 */
  over?: (point: Costmap2DMapPoint) => void;
  /** 鼠标离开点位 */
  out?: (point: Costmap2DMapPoint) => void;
  /** 拖拽允许落点的判断（落在 PGM 空地上才允许），不传则不限制 */
  free?: (position: [number, number]) => boolean;

  private _draggable = false;
  /** 是否允许拖动图钉（只对自带图标的途径点生效） */
  get draggable() {
    return this._draggable;
  }
  set draggable(value: boolean) {
    if (this._draggable === value) {
      return;
    }
    this._draggable = value;
    // 已经画出来的点位立即按新状态重建
    this.build();
  }

  load(points: Costmap2DMapPoint[]) {
    this.clear_marks();
    this.points.splice(0, this.points.length, ...points);
    this.build();
  }

  /**
   * 只同步点位坐标，不重建图钉（拖动图片 / 手柄时用）：
   * 正在被拖的点由鼠标控制，跳过
   */
  sync(points: Costmap2DMapPoint[]) {
    if (points.length !== this.marks.length) {
      this.load(points);
      return;
    }
    this.points.splice(0, this.points.length, ...points);
    for (let i = 0; i < points.length; i++) {
      let item = points[i];
      if (item.dragging) {
        continue;
      }
      let mark = this.marks[i];
      if (!mark) {
        continue;
      }
      mark.setPosition(item.position);
      // 方向也要同步：旋转图片时设备的箭头跟着转
      if (item.course != undefined) {
        mark.setAngle(item.course);
      }
    }
  }

  private build() {
    this.clear_marks();
    if (this.points.length == 0) {
      return;
    }

    // 自带图标（如 marker-red 这种图钉）会缩到 SizeTool 的小号点位尺寸
    let size = SizeTool.map.point.solid.get();

    // 图钉的尖端不在图片底部正中：marker-red 原图 51x70，尖端在左 26 / 右 25 /
    // 距底 9（原图 px）处。显示尺寸是原图的一半，偏移也按比例缩，
    // 图片和序号一起平移，让尖端正好落在点位坐标上。
    // 不用 transform：AMap 自己用 transform 定位 content，会被覆盖掉
    let scale = size[0] / 51;
    let dx = (51 / 2 - 26) * scale;
    let dy = 9 * scale;

    for (let item of this.points) {
      if (item.waypoint) {
        this.marks.push(this.waypoint(item));
        continue;
      }

      if (item.dot) {
        // 圆点手柄：图片中心 / 四角的调整点
        let content =
          `<div style="width:14px;height:14px;border-radius:50%;background:${item.color};` +
          `border:2px solid #FFFFFF;box-sizing:border-box;box-shadow:0 0 4px rgba(0,0,0,0.6);` +
          `cursor:${item.cursor ?? 'pointer'};"></div>`;
        let mark = new AMap.Marker({
          position: item.position,
          content: content,
          anchor: 'center',
          draggable: this._draggable,
          zIndex: 14,
          bubble: false,
        });
        this.binddrag(mark, item);
        this.marks.push(mark);
        continue;
      }

      if (item.icon) {
        let icon = item.selected ? PathTool.image.map.marker.blue : item.icon;
        // 自带图标的点位：用 content 画，名字（序号）直接叠在图标上
        let content =
          `<div style="position:relative;width:${size[0]}px;height:${size[1]}px;">` +
          `<img src="${icon}" style="position:absolute;left:${dx}px;top:${dy}px;width:${size[0]}px;height:${size[1]}px;display:block;" />` +
          `<span style="position:absolute;left:${dx}px;top:${dy}px;width:${size[0]}px;padding-top:5px;text-align:center;font-size:12px;line-height:1;font-weight:bold;color:#FFFFFF;">${item.name}</span>` +
          `</div>`;
        let mark = new AMap.Marker({
          position: item.position,
          content: content,
          anchor: 'bottom-center',
          draggable: this._draggable,
          zIndex: item.selected ? 13 : 12,
          // 不冒泡：点图钉是「选中」，不应该再触发地图 click 加点
          bubble: false,
        });
        mark.on('click', () => this.click?.(item));
        this.bindhover(mark, item);
        this.binddrag(mark, item);
        this.marks.push(mark);
        continue;
      }

      this.marks.push(
        new AMap.Marker({
          position: item.position,
          icon: PathTool.image.map.location.arrow,
          anchor: 'center',
          rotate: item.course ?? 0,
          zIndex: 12,
          bubble: true,
        }),
      );
    }
    this.map.add(this.marks);
  }

  /**
   * 途径点：圆形序号 + 指向偏航方向的箭头。
   * 可拖拽时，按住箭头拖动可以旋转（调整偏航）
   */
  private waypoint(item: Costmap2DMapPoint): AMap.Marker {
    let color = item.selected ? '#FF3300' : item.color || '#1E90FF';
    let course = item.course ?? 0;

    let element = document.createElement('div');
    element.style.cssText = 'position:relative;width:32px;height:32px;';

    // 箭头：整块跟着朝向转，箭头画在圆点上方
    let arrow = document.createElement('div');
    arrow.style.cssText =
      'position:absolute;left:0;top:0;width:32px;height:32px;' +
      `transform:rotate(${course}deg);`;
    let handle = document.createElement('div');
    handle.style.cssText =
      'position:absolute;left:50%;top:-10px;transform:translateX(-50%);' +
      'width:24px;height:24px;';
    handle.innerHTML =
      `<div style="position:absolute;left:50%;top:8px;transform:translateX(-50%);` +
      'width:0;height:0;border-left:7px solid transparent;' +
      `border-right:7px solid transparent;border-bottom:14px solid ${color};"></div>`;
    arrow.appendChild(handle);
    element.appendChild(arrow);

    // 圆点 + 序号
    let dot = document.createElement('div');
    dot.style.cssText =
      'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
      'width:22px;height:22px;border-radius:50%;box-sizing:border-box;' +
      `background:${color};border:2px solid #FFFFFF;` +
      'display:flex;align-items:center;justify-content:center;' +
      'color:#FFFFFF;font-size:12px;line-height:1;font-weight:bold;' +
      'box-shadow:0 0 4px rgba(0,0,0,0.6);';
    dot.textContent = `${item.name}`;
    element.appendChild(dot);

    if (this._draggable) {
      handle.style.cursor = 'grab';
      this.bindrotate(handle, element, arrow, item);
    }

    let mark = new AMap.Marker({
      position: item.position,
      content: element,
      anchor: 'center',
      draggable: this._draggable,
      zIndex: item.selected ? 13 : 12,
      bubble: false,
    });
    mark.on('click', () => this.click?.(item));
    this.bindhover(mark, item);
    this.binddrag(mark, item);
    return mark;
  }

  /** 悬停：通知外面把这个点位的信息窗打开 / 关掉 */
  private bindhover(mark: AMap.Marker, item: Costmap2DMapPoint) {
    mark.on('mouseover', () => this.over?.(item));
    mark.on('mouseout', () => this.out?.(item));
  }

  /** 按住箭头拖动：绕着圆点算方位角，实时转箭头并回传新朝向 */
  private bindrotate(
    handle: HTMLElement,
    element: HTMLElement,
    arrow: HTMLElement,
    item: Costmap2DMapPoint,
  ) {
    handle.addEventListener('mousedown', (e: MouseEvent) => {
      // 不要触发地图拖动 / marker 拖动
      e.preventDefault();
      e.stopPropagation();

      let rect = element.getBoundingClientRect();
      let cx = rect.left + rect.width / 2;
      let cy = rect.top + rect.height / 2;

      let move = (event: MouseEvent) => {
        let course =
          (Math.atan2(event.clientX - cx, cy - event.clientY) * 180) / Math.PI;
        course = (course + 360) % 360;
        arrow.style.transform = `rotate(${course}deg)`;
        item.course = course;
        this.rotate?.(item, course);
      };
      let up = () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  }

  /**
   * 绑定拖动：落在不可通行的位置（障碍 / 未知 / 图片外）就退回上一个合法位置。
   * 带 unconstrained 的点位（整图摆放手柄）不受限制
   */
  private binddrag(mark: AMap.Marker, item: Costmap2DMapPoint) {
    let valid: [number, number] = [...item.position];
    let allow = (position: [number, number]) =>
      item.unconstrained || !this.free || this.free(position);

    mark.on('dragging', (e: any) => {
      if (!e?.lnglat) {
        return;
      }
      let position: [number, number] = [e.lnglat.getLng(), e.lnglat.getLat()];
      if (allow(position)) {
        valid = position;
        this.dragmove?.(item, position);
      } else {
        mark.setPosition(valid);
      }
    });
    mark.on('dragend', (e: any) => {
      if (!e?.lnglat) {
        mark.setPosition(valid);
        return;
      }
      let position: [number, number] = [e.lnglat.getLng(), e.lnglat.getLat()];
      if (!allow(position)) {
        mark.setPosition(valid);
        return;
      }
      this.dragend?.(item, position);
    });
  }

  clear() {
    this.clear_marks();
    this.points.length = 0;
  }

  private clear_marks() {
    if (this.marks.length) {
      this.map.remove(this.marks);
      this.marks = [];
    }
  }
}
