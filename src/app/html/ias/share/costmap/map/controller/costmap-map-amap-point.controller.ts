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

  load(points: Costmap2DMapPoint[]) {
    this.clear();
    this.points.splice(0, this.points.length, ...points);
    if (points.length == 0) {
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

    for (let item of points) {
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
          zIndex: item.selected ? 13 : 12,
          // 不冒泡：点图钉是「选中」，不应该再触发地图 click 加点
          bubble: false,
        });
        mark.on('click', () => this.click?.(item));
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

  clear() {
    if (this.marks.length) {
      this.map.remove(this.marks);
      this.marks = [];
    }
    this.points.length = 0;
  }
}
