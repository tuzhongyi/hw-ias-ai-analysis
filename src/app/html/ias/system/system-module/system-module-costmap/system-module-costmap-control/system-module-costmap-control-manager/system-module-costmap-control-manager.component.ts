import { CommonModule } from '@angular/common';
import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Ros2ControlCommandType } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-command-type.enum';
import { Ros2ControlFrame } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-frame.model';
import { Ros2ControlTwist } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-twist.model';
import { Costmap2D } from '../../../../../../../common/data-core/models/arm/ros2/costmap-2d.model';
import { SystemModuleCostmapControlBusiness } from '../business/system-module-costmap-control.business';
import { SystemModuleCostmapControllerComponent } from '../system-module-costmap-controller/system-module-costmap-controller.component';

type ConnectionState = 'closed' | 'connecting' | 'open' | 'error';

/**
 * 代价地图远程控制（协议 2.5.3 Ros2/Controls）：
 * 背景视频 / 画中画地图先占位，当前实现键盘控制和设备状态（状态字段协议未定义，先展示原始数据）
 */
@Component({
  selector: 'ias-system-module-costmap-control-manager',
  imports: [CommonModule, FormsModule, SystemModuleCostmapControllerComponent],
  templateUrl: './system-module-costmap-control-manager.component.html',
  styleUrl: './system-module-costmap-control-manager.component.less',
})
export class SystemModuleCostmapControlManagerComponent
  implements OnChanges, OnDestroy
{
  /** 要控制的代价地图 */
  @Input() data?: Costmap2D;
  /** 当前选择的设备（在窗口标题栏里选） */
  @Input() deviceid?: string;

  constructor(private business: SystemModuleCostmapControlBusiness) {}

  connection: ConnectionState = 'closed';

  /** 三类状态查询的最新响应 */
  status = {
    sport: undefined as Ros2ControlFrame | undefined,
    system: undefined as Ros2ControlFrame | undefined,
    power: undefined as Ros2ControlFrame | undefined,
  };

  /** 视频和地图是否互换：false 时背景视频、画中画地图 */
  swapped = false;

  /** 控制速度 */
  speed = {
    linear: 0.5,
    strafe: 0.3,
    angular: 0.8,
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['deviceid']) {
      this.reset();
      this.connect();
    }
  }

  ngOnDestroy(): void {
    this.business.disconnect();
  }

  get connectiontext() {
    switch (this.connection) {
      case 'connecting':
        return '连接中…';
      case 'open':
        return '已连接';
      case 'error':
        return '连接失败';
      default:
        return '未连接';
    }
  }

  get statusitems() {
    return [
      { name: '运动状态', frame: this.status.sport },
      { name: '系统状态', frame: this.status.system },
      { name: '电量状态', frame: this.status.power },
    ];
  }

  on = {
    move: (twist: Ros2ControlTwist) => {
      this.business.move(twist);
    },
    /** 点画中画：视频和地图互换 */
    swap: () => {
      this.swapped = !this.swapped;
    },
  };

  private reset() {
    this.status = {
      sport: undefined,
      system: undefined,
      power: undefined,
    };
  }

  private connect() {
    if (!this.deviceid) {
      this.business.disconnect();
      this.connection = 'closed';
      return;
    }
    this.connection = 'connecting';

    this.business.on.open = () => {
      this.connection = 'open';
    };
    this.business.on.close = () => {
      this.connection = 'closed';
    };
    this.business.on.error = () => {
      this.connection = 'error';
    };
    this.business.on.message = (frame) => this.receive(frame);

    this.business.connect(this.deviceid);
  }

  private receive(frame: Ros2ControlFrame) {
    switch (frame.command) {
      case Ros2ControlCommandType.GetSportStatus:
        this.status.sport = frame;
        break;
      case Ros2ControlCommandType.GetSystemStatus:
        this.status.system = frame;
        break;
      case Ros2ControlCommandType.GetPowerStatus:
        this.status.power = frame;
        break;
      default:
        break;
    }
  }
}
