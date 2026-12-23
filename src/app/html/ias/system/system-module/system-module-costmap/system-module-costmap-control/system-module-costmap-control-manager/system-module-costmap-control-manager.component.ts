import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';
import { VideoPlayerContainerComponent } from '../../../../../../../common/components/video-player-container/video-player-container.component';
import { MobileDevice } from '../../../../../../../common/data-core/models/arm/mobile-device/mobile-device.model';
import { Ros2ControlTwist } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-twist.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SystemModuleCostmapControlBusiness } from '../business/system-module-costmap-control.business';
import { SystemModuleCostmapControlDeviceComponent } from '../system-module-costmap-control-device/system-module-costmap-control-device.component';
import { SystemModuleCostmapControlMapComponent } from '../system-module-costmap-control-map/system-module-costmap-control-map.component';
import { SystemModuleCostmapControlPipComponent } from '../system-module-costmap-control-pip/system-module-costmap-control-pip.component';
import { SystemModuleCostmapControlSettingComponent } from '../system-module-costmap-control-setting/system-module-costmap-control-setting.component';
import { SystemModuleCostmapControlSpeedComponent } from '../system-module-costmap-control-speed/system-module-costmap-control-speed.component';
import { SystemModuleCostmapControllerComponent } from '../system-module-costmap-controller/system-module-costmap-controller.component';
import { SystemModuleCostmapControlConnectionController } from './controllers/system-module-costmap-control-connection.controller';
import { SystemModuleCostmapControlMediaController } from './controllers/system-module-costmap-control-media.controller';
import { SystemModuleCostmapControlPositionController } from './controllers/system-module-costmap-control-position.controller';
import { SystemModuleCostmapControlVideoController } from './controllers/system-module-costmap-control-video.controller';

/**
 * 代价地图远程控制（协议 2.5.3 Ros2/Controls）：
 * 视频 / 地图双画面 + 键盘 / 按键遥控。
 * 连接、状态、设备位置、镜头、画面摆放分别放在 controllers 下的控制器里
 */
@Component({
  selector: 'ias-system-module-costmap-control-manager',
  imports: [
    CommonModule,
    VideoPlayerContainerComponent,
    SystemModuleCostmapControlMapComponent,
    SystemModuleCostmapControlPipComponent,
    SystemModuleCostmapControlDeviceComponent,
    SystemModuleCostmapControlSpeedComponent,
    SystemModuleCostmapControlSettingComponent,
    SystemModuleCostmapControllerComponent,
  ],
  templateUrl: './system-module-costmap-control-manager.component.html',
  styleUrl: './system-module-costmap-control-manager.component.less',
})
export class SystemModuleCostmapControlManagerComponent
  implements OnChanges, OnDestroy
{
  /** 要控制的代价地图 */
  @Input() data?: Costmap2D;
  /** 当前选择的设备（在右边设置里选） */
  @Input() deviceid?: string;
  /** 可选的执行设备（代价地图绑定的设备） */
  @Input() devices: MobileDevice[] = [];
  /**
   * 测试模式：没连设备也可以操作按键，发送内容只打印到控制台、不发给 WebSocket
   */
  @Input() test = true;
  /** 切换设备：抛给外面重新连接 */
  @Output() deviceidChange = new EventEmitter<string>();

  constructor(public business: SystemModuleCostmapControlBusiness) {}

  /** 远程连接 + 设备状态 */
  readonly connection = new SystemModuleCostmapControlConnectionController(
    this,
  );
  /** 设备位置 + 镜头跟随 */
  readonly position = new SystemModuleCostmapControlPositionController(this);
  /** 视频 / 地图在主画面和画中画之间摆放 */
  readonly media = new SystemModuleCostmapControlMediaController(this);
  /** 视频参数 */
  readonly video = new SystemModuleCostmapControlVideoController(this);

  /** 控制速度 */
  speed = {
    linear: 0.5,
    strafe: 0.3,
    angular: 0.8,
  };

  /** 控制设置 */
  setting = {
    /** 左右快捷键互换（A/D、←/→） */
    swap: false,
    /** 单次发送：按一下发一次，松手不停；关掉就是按住连发 */
    singleshot: false,
    /** 控制方式：false 按键、true 摇杆 */
    joystick: false,
    /** 跟随设备：设备位置变化时镜头跟着走 */
    follow: false,
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['deviceid']) {
      this.video.set();
      this.connection.reset();
      this.connection.connect();
    }
  }

  ngOnDestroy(): void {
    this.video.destroy();
    this.business.disconnect();
    this.business.destroy();
  }

  on = {
    move: (twist: Ros2ControlTwist) => {
      if (this.test) {
        // 测试模式：只打印，不发给服务器
        console.log('[costmap][test] move', {
          LinearX: twist.LinearX,
          LinearY: twist.LinearY,
          AngularZ: twist.AngularZ,
        });
        return;
      }
      this.business.move(twist);
    },
    /** 设置里换设备：抛给外面，输入变了会重新连接 */
    device: (id: string) => {
      this.deviceidChange.emit(id);
    },
    /** 设置里换视频通道：重新取流 */
    channel: (id: number) => {
      this.video.select(id);
    },
    /** 视频和地图互换 */
    swap: () => {
      this.media.swap();
    },
    /**
     * 点视频：只有视频在画中画里才切回主画面。
     * 画中画卡片用了毛玻璃（backdrop-filter 会新建层叠上下文），
     * 卡片里的透明点击层会被媒体压住，所以改成直接点媒体本身
     */
    videoswap: () => {
      if (this.media.swapped) {
        this.media.swap();
      }
    },
    /** 全屏 / 还原主画面 */
    full: () => {
      this.media.togglefull();
    },
    /** 全屏时画中画是否显示 */
    locked: (value: boolean) => {
      this.media.lock(value);
    },
    /** 跟随模式开关 */
    follow: (enabled: boolean) => {
      this.position.follow(enabled);
    },
    press: (e: MouseEvent) => {
      this.media.press(e);
    },
    /** 地图在画中画时：原地点击才切换，拖动地图不切 */
    release: (e: MouseEvent) => {
      this.media.release(e);
    },
  };
}
