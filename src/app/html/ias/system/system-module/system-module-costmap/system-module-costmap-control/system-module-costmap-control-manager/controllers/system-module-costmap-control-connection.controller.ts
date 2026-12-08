import { Ros2ControlCommandType } from '../../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-command-type.enum';
import { Ros2ControlFrame } from '../../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-frame.model';
import {
  Ros2ControlStatusTool,
  Ros2PowerStatus,
  Ros2SportStatus,
} from '../../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-status.model';
import { SystemModuleCostmapControlManagerComponent } from '../system-module-costmap-control-manager.component';

type ConnectionState = 'closed' | 'connecting' | 'open' | 'error';

/**
 * 远程控制连接（协议 2.5.3）：WebSocket 状态 + 三类状态查询的响应解析。
 * 状态字段协议暂未定义，先按假定结构解析，对不上就展示原始数据
 */
export class SystemModuleCostmapControlConnectionController {
  state: ConnectionState = 'closed';

  /** 三类状态查询的最新响应 */
  status = {
    sport: undefined as Ros2ControlFrame | undefined,
    system: undefined as Ros2ControlFrame | undefined,
    power: undefined as Ros2ControlFrame | undefined,
  };

  constructor(private that: SystemModuleCostmapControlManagerComponent) {}

  /** 连当前选中的设备；没有设备就断开 */
  connect() {
    let business = this.that.business;
    let deviceid = this.that.deviceid;
    if (!deviceid) {
      business.disconnect();
      this.state = 'closed';
      return;
    }
    this.state = 'connecting';

    business.on.open = () => {
      this.state = 'open';
    };
    business.on.close = () => {
      this.state = 'closed';
    };
    business.on.error = () => {
      this.state = 'error';
    };
    business.on.message = (frame) => this.receive(frame);
    business.on.position = (position, course) => {
      this.that.position.at(position, course);
    };

    business.connect(deviceid);
  }

  /** 换设备 / 重连前清掉上一次的状态和位置 */
  reset() {
    this.status = {
      sport: undefined,
      system: undefined,
      power: undefined,
    };
    this.that.position.reset();
  }

  get text() {
    switch (this.state) {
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

  get items(): { name: string; value: string }[] {
    let sport = this.sport();
    let power = this.power();
    return [
      {
        name: '运动状态',
        value: sport
          ? `X ${sport.X.toFixed(2)}m / Y ${sport.Y.toFixed(
              2,
            )}m / 偏航 ${sport.Yaw.toFixed(1)}° / 速度 ${sport.LinearX.toFixed(
              2,
            )}·${sport.LinearY.toFixed(2)} / 转向 ${sport.AngularZ.toFixed(2)}`
          : this.raw(this.status.sport),
      },
      {
        name: '电量状态',
        value: power
          ? `${power.Battery}% · ${power.Voltage.toFixed(1)}V`
          : this.raw(this.status.power),
      },
      { name: '系统状态', value: this.raw(this.status.system) },
    ];
  }

  /** 运动状态：按假定结构解析，字段对不上就回退原始数据 */
  private sport(): Ros2SportStatus | undefined {
    let frame = this.status.sport;
    if (!frame) {
      return undefined;
    }
    let status = Ros2ControlStatusTool.sport(frame.body);
    if (!status || !Ros2ControlStatusTool.plausible(status)) {
      return undefined;
    }
    return status;
  }

  /** 电量状态：按假定结构解析 */
  private power(): Ros2PowerStatus | undefined {
    let frame = this.status.power;
    return frame ? Ros2ControlStatusTool.power(frame.body) : undefined;
  }

  private raw(frame?: Ros2ControlFrame): string {
    return frame ? frame.text || frame.hex || '-' : '暂无数据';
  }

  private receive(frame: Ros2ControlFrame) {
    switch (frame.command) {
      case Ros2ControlCommandType.GetSportStatus:
        this.status.sport = frame;
        this.that.position.sport(this.sport());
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
