import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control-manager.component';

/**
 * 视频 / 地图互换：两个是同一个实例，用 .pip class 在主画面和画中画卡片之间切位置，
 * 不搬 DOM（视频不会重连、地图不会重建）
 */
export class SystemModuleCostmapControlMediaController {
  /** 视频和地图是否互换：false 时背景视频、画中画地图 */
  swapped = false;
  /** 主画面全屏：收起右边栏，只保留主画面 + 状态 + 按键 */
  full = false;
  /** 全屏时画中画是否显示（画中画卡片上的锁定按钮） */
  locked = false;
  /**
   * 刚切换完的几帧：两块画面先藏起来再显示。
   * 视频 / 地图是合成层，位置和尺寸切换后可能晚一帧才更新，
   * 不藏的话会看到内容先出现在主画面左上角（旧尺寸 / 旧位置）再跳过去
   */
  switching = false;
  /**
   * 视频藏得久一点：iframe 里的播放器重新适配尺寸比地图画布慢，
   * 只藏几帧的话恢复时它还没铺满，会再闪一下
   */
  videoswitching = false;

  /** 地图画中画按下时的位置，用来区分「点击」和「拖动地图」 */
  private pressedat?: { x: number; y: number };

  constructor(private that: SystemModuleCostmapControlManagerComponent) {}

  /** 全屏 / 还原主画面 */
  togglefull() {
    this.full = !this.full;
  }

  /** 锁定 / 解锁画中画（全屏时是否显示） */
  lock(value: boolean) {
    this.locked = value;
  }

  /** 视频 / 地图互换；切完把镜头移到设备位置 */
  swap() {
    this.switching = true;
    this.videoswitching = true;
    this.swapped = !this.swapped;
    this.that.position.centerondevice(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.switching = false;
        });
      });
    });
    window.setTimeout(() => {
      this.videoswitching = false;
    }, 300);
  }

  press(e: MouseEvent) {
    this.pressedat = { x: e.clientX, y: e.clientY };
  }

  /** 地图在画中画时：原地点击才切换，拖动地图不切 */
  release(e: MouseEvent) {
    let press = this.pressedat;
    this.pressedat = undefined;
    if (!press || this.swapped) {
      return;
    }
    let distance = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if (distance > 4) {
      return;
    }
    this.swap();
  }
}
