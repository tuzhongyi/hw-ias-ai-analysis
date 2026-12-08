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

/** 动作：回正（停止）、掉头（原地转 180°） */
type ControlAction = 'recenter' | 'uturn';

/**
 * 键盘 / 按钮控制：
 * - 左侧 W/S 前后、A/D 左右横移
 * - 右侧 ↑ 回正、↓ 掉头、←/→ 左转右转（Q/E 也可以）
 * - 按住（键盘或按钮）时按 100ms 间隔持续发 Twist，全部松开后发一次 0 停下；
 *   单次发送模式下按一下只发一次，松手不停，要停用「回正」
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
  /** 左右快捷键互换（A/D、←/→） */
  @Input() swap = false;
  /** 单次发送：按一下发一次；否则按住连发、松手发 0 */
  @Input() singleshot = false;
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
  private uturntimer?: number;
  /** 上一次是否已经发过非零速度 */
  private moving = false;

  /**
   * 按钮上显示的快捷键：
   * 默认 WASD 控左侧、方向键控右侧；互换后反过来
   */
  get keys() {
    return this.swap
      ? {
          forward: '↑',
          backward: '↓',
          left: '←',
          right: '→',
          recenter: 'W',
          uturn: 'S',
          turnleft: 'A',
          turnright: 'D',
        }
      : {
          forward: 'W',
          backward: 'S',
          left: 'A',
          right: 'D',
          recenter: '↑',
          uturn: '↓',
          turnleft: '←',
          turnright: '→',
        };
  }

  ngOnInit(): void {
    window.addEventListener('keydown', this.on.keydown);
    window.addEventListener('keyup', this.on.keyup);
    window.addEventListener('blur', this.on.blur);
  }

  ngOnDestroy(): void {
    window.removeEventListener('keydown', this.on.keydown);
    window.removeEventListener('keyup', this.on.keyup);
    window.removeEventListener('blur', this.on.blur);
    this.clearuturn();
    this.stop();
  }

  /** 当前按键对应的速度 */
  get twist(): Ros2ControlTwist {
    let forward =
      (this.pressed.forward ? 1 : 0) - (this.pressed.backward ? 1 : 0);
    let side = (this.pressed.left ? 1 : 0) - (this.pressed.right ? 1 : 0);
    let turn =
      (this.pressed.turnleft ? 1 : 0) - (this.pressed.turnright ? 1 : 0);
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
      let key = e.key.toLowerCase();
      let action = this.action(key);
      if (action) {
        e.preventDefault();
        // 长按不重复触发回正 / 掉头
        if (e.repeat) {
          return;
        }
        if (action === 'recenter') {
          this.recenter();
        } else {
          this.uturn();
        }
        return;
      }
      let direction = this.direction(key);
      if (!direction) {
        return;
      }
      e.preventDefault();
      this.press(direction);
    },
    keyup: (e: KeyboardEvent) => {
      let direction = this.direction(e.key.toLowerCase());
      if (!direction) {
        return;
      }
      e.preventDefault();
      this.release(direction);
    },
    /** 窗口失焦：全部松开并停下，避免一直往前跑 */
    blur: () => {
      this.clearuturn();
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
    /** 回正：发一次 0 速度 */
    recenter: (e: Event) => {
      e.preventDefault();
      this.recenter();
    },
    /** 掉头：原地转 180° 后停下 */
    uturn: (e: Event) => {
      e.preventDefault();
      this.uturn();
    },
  };

  /**
   * 键盘按键 → 平移 / 转向方向。
   * 默认 WASD 是平移、方向键是转向；互换后方向键平移、WASD 转向
   */
  private direction(key: string): ControlDirection | undefined {
    if (!this.swap) {
      switch (key) {
        case 'w':
          return 'forward';
        case 's':
          return 'backward';
        case 'a':
          return 'left';
        case 'd':
          return 'right';
        case 'arrowleft':
          return 'turnleft';
        case 'arrowright':
          return 'turnright';
        case 'q':
          return 'turnleft';
        case 'e':
          return 'turnright';
        default:
          return undefined;
      }
    }

    switch (key) {
      case 'arrowup':
        return 'forward';
      case 'arrowdown':
        return 'backward';
      case 'arrowleft':
        return 'left';
      case 'arrowright':
        return 'right';
      case 'a':
        return 'turnleft';
      case 'd':
        return 'turnright';
      case 'q':
        return 'turnleft';
      case 'e':
        return 'turnright';
      default:
        return undefined;
    }
  }

  /** 键盘按键 → 动作（默认方向键，互换后是 W/S） */
  private action(key: string): ControlAction | undefined {
    if (!this.swap) {
      switch (key) {
        case 'arrowup':
          return 'recenter';
        case 'arrowdown':
          return 'uturn';
        default:
          return undefined;
      }
    }
    switch (key) {
      case 'w':
        return 'recenter';
      case 's':
        return 'uturn';
      default:
        return undefined;
    }
  }

  private press(direction: ControlDirection) {
    if (this.disabled) {
      return;
    }
    this.pressed[direction] = true;
    if (this.singleshot) {
      // 单次发送：只发这一次，松手不停
      this.moving = true;
      this.move.emit(this.twist);
      return;
    }
    this.start();
  }

  private release(direction: ControlDirection) {
    this.pressed[direction] = false;
    if (this.singleshot) {
      return;
    }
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

  /** 回正：停掉当前动作，发一次 0 速度 */
  private recenter() {
    if (this.disabled) {
      return;
    }
    this.clearuturn();
    this.stop();
    this.moving = false;
    this.move.emit(new Ros2ControlTwist());
  }

  /** 掉头：按住角速度转 180°（π / 角速度 秒）后停下 */
  private uturn() {
    if (this.disabled || this.angular <= 0) {
      return;
    }
    this.clearuturn();
    this.stop();
    let twist = new Ros2ControlTwist(0, 0, this.angular);
    let end = Date.now() + (Math.PI / this.angular) * 1000;
    this.moving = true;
    this.move.emit(twist);
    this.uturntimer = window.setInterval(() => {
      if (Date.now() >= end) {
        this.clearuturn();
        this.moving = false;
        this.move.emit(new Ros2ControlTwist());
        return;
      }
      this.move.emit(twist);
    }, 100);
  }

  private clearuturn() {
    if (this.uturntimer !== undefined) {
      window.clearInterval(this.uturntimer);
      this.uturntimer = undefined;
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
