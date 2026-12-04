import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { Ros2ControlTwist } from '../../../../../../../common/data-core/models/arm/ros2/control/ros2-control-twist.model';

/** 方向类型：前后左右是平移，turnleft / turnright 是转向 */
type ControlDirection =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'turnleft'
  | 'turnright';

/**
 * 键盘 / 按钮控制：W/S 前后、A/D 左右横移、Q/E 左转右转，
 * 按住（键盘或按钮）时按 100ms 间隔持续发 Twist，全部松开后发一次 0 停下
 */
@Component({
  selector: 'ias-system-module-costmap-controller',
  imports: [CommonModule],
  templateUrl: './system-module-costmap-controller.component.html',
  styleUrl: './system-module-costmap-controller.component.less',
})
export class SystemModuleCostmapControllerComponent implements OnInit, OnDestroy {
  /** 未连接设备时不可操作 */
  @Input() disabled = false;
  /** 线速度 m/s */
  @Input() linear = 0.5;
  /** 角速度 rad/s */
  @Input() angular = 0.8;
  /** 横移速度 m/s */
  @Input() strafe = 0.3;
  @Output() move = new EventEmitter<Ros2ControlTwist>();

  pressed: Record<ControlDirection, boolean> = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    turnleft: false,
    turnright: false,
  };

  private timer?: number;
  /** 上一次是否已经发过非零速度 */
  private moving = false;

  ngOnInit(): void {
    window.addEventListener('keydown', this.on.keydown);
    window.addEventListener('keyup', this.on.keyup);
    window.addEventListener('blur', this.on.blur);
  }

  ngOnDestroy(): void {
    window.removeEventListener('keydown', this.on.keydown);
    window.removeEventListener('keyup', this.on.keyup);
    window.removeEventListener('blur', this.on.blur);
    this.stop();
  }

  /** 当前按键对应的速度 */
  get twist(): Ros2ControlTwist {
    let forward = (this.pressed.forward ? 1 : 0) - (this.pressed.backward ? 1 : 0);
    let side = (this.pressed.left ? 1 : 0) - (this.pressed.right ? 1 : 0);
    let turn = (this.pressed.turnleft ? 1 : 0) - (this.pressed.turnright ? 1 : 0);
    return new Ros2ControlTwist(
      forward * this.linear,
      side * this.strafe,
      turn * this.angular,
    );
  }

  private get any() {
    return Object.values(this.pressed).some((x) => x);
  }

  on = {
    keydown: (e: KeyboardEvent) => {
      if (this.disabled || this.typing(e)) {
        return;
      }
      let direction = this.map(e.key);
      if (!direction) {
        return;
      }
      e.preventDefault();
      this.press(direction);
    },
    keyup: (e: KeyboardEvent) => {
      let direction = this.map(e.key);
      if (!direction) {
        return;
      }
      e.preventDefault();
      this.release(direction);
    },
    /** 窗口失焦：全部松开并停下，避免一直往前跑 */
    blur: () => {
      this.releaseall();
    },
    /** 按住按钮持续移动 */
    down: (direction: ControlDirection, e: Event) => {
      e.preventDefault();
      this.press(direction);
    },
    up: (direction: ControlDirection, e: Event) => {
      e.preventDefault();
      this.release(direction);
    },
  };

  /** 键盘按键 → 方向 */
  private map(key: string): ControlDirection | undefined {
    switch (key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        return 'forward';
      case 's':
      case 'arrowdown':
        return 'backward';
      case 'a':
      case 'arrowleft':
        return 'left';
      case 'd':
      case 'arrowright':
        return 'right';
      case 'q':
        return 'turnleft';
      case 'e':
        return 'turnright';
      default:
        return undefined;
    }
  }

  private press(direction: ControlDirection) {
    if (this.disabled) {
      return;
    }
    this.pressed[direction] = true;
    this.start();
  }

  private release(direction: ControlDirection) {
    this.pressed[direction] = false;
    this.emit();
  }

  private start() {
    this.emit();
    if (this.timer !== undefined) {
      return;
    }
    this.timer = window.setInterval(() => this.emit(), 100);
  }

  private emit() {
    if (this.disabled || !this.any) {
      if (this.moving) {
        this.moving = false;
        this.move.emit(new Ros2ControlTwist());
      }
      return;
    }
    this.moving = true;
    this.move.emit(this.twist);
  }

  private releaseall() {
    this.pressed = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      turnleft: false,
      turnright: false,
    };
    this.emit();
  }

  private stop() {
    this.releaseall();
    if (this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  /** 焦点在输入框里时不要把按键当成控制 */
  private typing(e: KeyboardEvent) {
    let target = e.target as HTMLElement | null;
    if (!target) {
      return false;
    }
    return (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable
    );
  }
}
