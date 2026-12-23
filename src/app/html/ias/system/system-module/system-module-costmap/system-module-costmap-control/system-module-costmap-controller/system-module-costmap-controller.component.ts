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
 * - 多个按键同时按下时合成一个 Twist 一起发（前后 + 横移 + 转向）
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
  /** 摇杆样式：按键换成游戏手柄那种摇杆，快捷键按下时摇杆跟着推过去 */
  @Input() joystick = false;
  @Output() move = new EventEmitter<Ros2ControlTwist>();

  pressed: Record<ControlDirection, boolean> = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    turnleft: false,
    turnright: false,
  };

  /** 相反方向：同时按下时后按的覆盖前面的，不会互相抵消 */
  private opposite: Record<ControlDirection, ControlDirection> = {
    forward: 'backward',
    backward: 'forward',
    left: 'right',
    right: 'left',
    turnleft: 'turnright',
    turnright: 'turnleft',
  };

  /** 物理按住的方向（键盘 / 按钮还没松开），互斥覆盖时用它决定要不要恢复 */
  private held: Record<ControlDirection, boolean> = {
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

  /** 摇杆球心最大偏移（px）：按到极限正好碰到外圈（54 − 22） */
  private static readonly STICK_RADIUS = 32;
  /** 摇杆球半径，拖动时用「底盘半径 − 球半径」算最大位移 */
  private static readonly STICK_KNOB = 22;

  /** 摇杆拖动的模拟值：x 前后（-1 后 .. 1 前）、y 横移（-1 右 .. 1 左）、turn 转向（-1 右 .. 1 左） */
  private drag = { x: 0, y: 0, turn: 0 };
  /** 右摇杆上下推的视觉偏移（上 = 回正、下 = 掉头，只做展示） */
  private dragturny = 0;
  /** 右摇杆当前推到的上下动作区，避免一次拖动重复触发 */
  private dragzone?: 'recenter' | 'uturn';
  /** 快捷键触发回正 / 掉头时，右摇杆上/下推一下的视觉值 */
  private actionturny = 0;
  private actiontimer?: number;
  /**
   * 回正 / 掉头只影响转向：动作期间挂起转向，左侧平移照常生效；
   * 松开动作键后再恢复转向（转向键还按着的话）
   */
  private suspended?: { turnleft: boolean; turnright: boolean };
  /** 正在拖动的摇杆 */
  private dragging?: { stick: 'move' | 'turn'; rect: DOMRect };

  /** 一次性动作的高亮：回正闪一下，掉头在整个转动过程中亮着 */
  reacting = { recenter: false, uturn: false };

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
    if (this.actiontimer !== undefined) {
      window.clearTimeout(this.actiontimer);
      this.actiontimer = undefined;
    }
    this.clearuturn();
    this.stop();
  }

  /** 摇杆向量：拖动值优先，没拖动时用按键（按满） */
  private get stick() {
    let x = (this.pressed.forward ? 1 : 0) - (this.pressed.backward ? 1 : 0);
    let y = (this.pressed.left ? 1 : 0) - (this.pressed.right ? 1 : 0);
    let turn =
      (this.pressed.turnleft ? 1 : 0) - (this.pressed.turnright ? 1 : 0);
    return {
      x: this.drag.x || x,
      y: this.drag.y || y,
      turn: this.drag.turn || turn,
    };
  }

  /** 两个摇杆球的偏移（模板用） */
  get knobs() {
    let stick = this.stick;
    let move = this.offset(stick.y, stick.x);
    let vertical = this.dragturny || this.actionturny;
    let turn = this.offset(stick.turn, vertical);
    return {
      move: `translate(calc(-50% + ${move.x}px), calc(-50% + ${move.y}px))`,
      turn: `translate(calc(-50% + ${turn.x}px), calc(-50% + ${turn.y}px))`,
    };
  }

  /**
   * 摇杆向量 → 球心偏移（屏幕坐标）。
   * 先按向量长度缩到单位圆内再乘最大半径：
   * 键盘同时按两个方向时向量长度是 √2，不缩就会斜着顶出外圈
   */
  private offset(x: number, y: number) {
    let length = Math.hypot(x, y);
    let scale = length > 1 ? 1 / length : 1;
    let radius = SystemModuleCostmapControllerComponent.STICK_RADIUS;
    return {
      x: Math.round(-x * radius * scale * 10) / 10,
      y: Math.round(-y * radius * scale * 10) / 10,
    };
  }

  /** 当前速度：摇杆模式用摇杆向量，按键模式用按键合成 */
  get twist(): Ros2ControlTwist {
    if (this.joystick) {
      let stick = this.stick;
      return new Ros2ControlTwist(
        stick.x * this.linear,
        stick.y * this.strafe,
        stick.turn * this.angular,
      );
    }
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
    if (this.joystick) {
      let stick = this.stick;
      return stick.x !== 0 || stick.y !== 0 || stick.turn !== 0;
    }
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
      // 按住时的系统重复触发不算新按键，否则两个方向都按着会来回抢
      if (e.repeat) {
        return;
      }
      this.press(direction);
    },
    keyup: (e: KeyboardEvent) => {
      let key = e.key.toLowerCase();
      let direction = this.direction(key);
      if (direction) {
        e.preventDefault();
        this.release(direction);
        return;
      }
      // 松开回正 / 掉头的键：恢复之前还按着的方向
      if (this.action(key)) {
        e.preventDefault();
        this.resume();
      }
    },
    /** 窗口失焦：全部松开并停下，避免一直往前跑 */
    blur: () => {
      this.suspended = undefined;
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
    /** 摇杆按下：开始拖动并启动连发 */
    dragstart: (stick: 'move' | 'turn', e: PointerEvent) => {
      if (this.disabled) {
        return;
      }
      e.preventDefault();
      let element = e.currentTarget as HTMLElement;
      element.setPointerCapture?.(e.pointerId);
      this.dragging = { stick, rect: element.getBoundingClientRect() };
      this.dragmove(e);
      // 一按就推到上下动作区时（回正 / 掉头）拖动已经被 stop 结束，不要再起连发
      if (this.dragging) {
        this.start();
      }
    },
    /** 拖动中：更新摇杆偏移 */
    dragover: (e: PointerEvent) => {
      if (!this.dragging) {
        return;
      }
      e.preventDefault();
      this.dragmove(e);
    },
    /** 松开：摇杆回中；点动模式停下，自锁模式也回中（摇杆松手即停） */
    dragend: (e: PointerEvent) => {
      if (!this.dragging) {
        // 拖动中推到了上下动作区（回正 / 掉头），松手时恢复还按着的方向
        this.resume();
        return;
      }
      e.preventDefault();
      let stick = this.dragging.stick;
      this.dragging = undefined;
      if (stick === 'move') {
        this.drag.x = 0;
        this.drag.y = 0;
      } else {
        this.drag.turn = 0;
        this.dragturny = 0;
        this.dragzone = undefined;
      }
      this.emit();
    },
  };

  /** 指针位置 → 摇杆向量（限制在底盘半径内） */
  private dragmove(e: PointerEvent) {
    let dragging = this.dragging;
    if (!dragging) {
      return;
    }
    let rect = dragging.rect;
    let cx = rect.left + rect.width / 2;
    let cy = rect.top + rect.height / 2;
    // 球心最多推到「底盘半径 − 球半径」，极限时正好贴住外圈
    let max =
      rect.width / 2 - SystemModuleCostmapControllerComponent.STICK_KNOB;
    if (max <= 0) {
      return;
    }
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    let distance = Math.hypot(dx, dy);
    if (distance > max) {
      dx = (dx * max) / distance;
      dy = (dy * max) / distance;
    }
    if (dragging.stick === 'move') {
      this.drag.x = -dy / max;
      this.drag.y = -dx / max;
    } else {
      this.drag.turn = -dx / max;
      // 上推为正，和左摇杆的「前」保持一致
      this.dragturny = -dy / max;
      // 上下推到底：上 = 回正、下 = 掉头，一次拖动只触发一次
      let zone: 'recenter' | 'uturn' | undefined;
      if (
        Math.abs(this.dragturny) > 0.55 &&
        Math.abs(this.dragturny) > Math.abs(this.drag.turn)
      ) {
        zone = this.dragturny > 0 ? 'recenter' : 'uturn';
      }
      if (zone !== this.dragzone) {
        this.dragzone = zone;
        if (zone === 'recenter') {
          this.recenter();
        } else if (zone === 'uturn') {
          this.uturn();
        }
      }
    }
  }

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
    // 相反方向互斥：新按下的覆盖相反方向，并记下它还被物理按着
    this.held[direction] = true;
    this.pressed[this.opposite[direction]] = false;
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
    this.held[direction] = false;
    let resumed = false;
    if (this.pressed[direction]) {
      this.pressed[direction] = false;
      // 相反方向还按着没松：重新让它生效
      let opposite = this.opposite[direction];
      if (this.held[opposite]) {
        this.pressed[opposite] = true;
        resumed = true;
      }
    }
    if (this.singleshot) {
      // 自锁模式松手一般不停；只有接管回另一个还按着的方向时才补发一次
      if (resumed) {
        this.moving = true;
        this.move.emit(this.twist);
      }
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
    // 多个按键同时按下时合成一个 Twist 一起发
    this.move.emit(this.twist);
  }

  private releaseall() {
    this.held = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      turnleft: false,
      turnright: false,
    };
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
    this.drag = { x: 0, y: 0, turn: 0 };
    this.dragturny = 0;
    this.dragzone = undefined;
    this.dragging = undefined;
    this.releaseall();
    if (this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  /** 回正：关掉转向，左侧平移照常发送；没有方向按着才发 0 停下 */
  private recenter() {
    if (this.disabled) {
      return;
    }
    this.clearuturn();
    this.saveturn();
    this.clearturn();
    this.reacting.recenter = true;
    // 视觉上向上推
    this.flashvertical(1);
    window.setTimeout(() => {
      this.reacting.recenter = false;
    }, 200);

    // 平移还在：按平移继续走；什么都不按才发 0 停
    this.moving = true;
    this.emit();
    if (!this.any && this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
    if (this.any && this.timer === undefined && !this.singleshot) {
      this.start();
    }
  }

  /** 掉头：原地转 180°（π / 角速度 秒）；左侧平移按着时边走边转 */
  private uturn() {
    if (this.disabled || this.angular <= 0) {
      return;
    }
    this.clearuturn();
    this.saveturn();
    this.clearturn();
    // 暂停主连发，掉头的每一拍会带上当前平移
    if (this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
    let end = Date.now() + (Math.PI / this.angular) * 1000;
    this.moving = true;
    // 和回正一样只闪一下，不跟着整个 180° 一直亮
    this.reacting.uturn = true;
    // 视觉上向下推
    this.flashvertical(-1);
    window.setTimeout(() => {
      this.reacting.uturn = false;
    }, 200);
    this.move.emit(this.uturntwist());
    this.uturntimer = window.setInterval(() => {
      if (Date.now() >= end) {
        this.clearuturn();
        this.moving = false;
        this.move.emit(new Ros2ControlTwist());
        // 平移 / 恢复的转向还按着：继续连发
        if (this.any) {
          if (this.singleshot) {
            this.moving = true;
            this.move.emit(this.twist);
          } else {
            this.start();
          }
        }
        return;
      }
      this.move.emit(this.uturntwist());
    }, 100);
  }

  /** 当前平移向量：摇杆模式取摇杆，按键模式取前后 / 横移 */
  private translation() {
    if (this.joystick) {
      let stick = this.stick;
      return { x: stick.x, y: stick.y };
    }
    return {
      x: (this.pressed.forward ? 1 : 0) - (this.pressed.backward ? 1 : 0),
      y: (this.pressed.left ? 1 : 0) - (this.pressed.right ? 1 : 0),
    };
  }

  /** 掉头的一拍：平移 + 固定的掉头角速度 */
  private uturntwist() {
    let translation = this.translation();
    return new Ros2ControlTwist(
      translation.x * this.linear,
      translation.y * this.strafe,
      this.angular,
    );
  }

  /** 记下当前转向输入，动作结束后按需恢复 */
  private saveturn() {
    let active = this.pressed.turnleft || this.pressed.turnright;
    this.suspended = active
      ? { turnleft: this.pressed.turnleft, turnright: this.pressed.turnright }
      : undefined;
  }

  /** 清掉转向输入（含右摇杆的横向），平移保持不动 */
  private clearturn() {
    this.pressed.turnleft = false;
    this.pressed.turnright = false;
    this.drag.turn = 0;
    this.dragturny = 0;
  }

  private clearuturn() {
    this.reacting.uturn = false;
    if (this.uturntimer !== undefined) {
      window.clearInterval(this.uturntimer);
      this.uturntimer = undefined;
    }
  }

  /** 快捷键 / 按键触发回正、掉头时，右摇杆上/下推一下再回中：value = 1 上、-1 下 */
  private flashvertical(value: number) {
    this.actionturny = value;
    if (this.actiontimer !== undefined) {
      window.clearTimeout(this.actiontimer);
    }
    this.actiontimer = window.setTimeout(() => {
      this.actionturny = 0;
      this.actiontimer = undefined;
    }, 200);
  }

  /** 动作结束（松开动作键 / 摇杆松手）：恢复仍然按着的转向 */
  private resume() {
    let suspended = this.suspended;
    if (!suspended) {
      return;
    }
    this.suspended = undefined;
    if (suspended.turnleft && this.held.turnleft) {
      this.pressed.turnright = false;
      this.pressed.turnleft = true;
    } else if (suspended.turnright && this.held.turnright) {
      this.pressed.turnleft = false;
      this.pressed.turnright = true;
    }
    if (!this.any) {
      return;
    }
    // 掉头还没转完：先只恢复方向，等转完再连发
    if (this.uturntimer !== undefined) {
      return;
    }
    if (this.singleshot) {
      this.moving = true;
      this.move.emit(this.twist);
      return;
    }
    this.start();
  }

  /**
   * 焦点在文本输入框里时不要把按键当成控制。
   * 单选 / 复选 / 下拉这类控件不拦：点过设置里的选项后，快捷键还要能继续用
   */
  private typing(e: KeyboardEvent) {
    let target = e.target as HTMLElement | null;
    if (!target) {
      return false;
    }
    if (target.isContentEditable) {
      return true;
    }
    if (target instanceof HTMLTextAreaElement) {
      return true;
    }
    if (target instanceof HTMLInputElement) {
      let type = target.type;
      return (
        type === 'text' ||
        type === 'number' ||
        type === 'password' ||
        type === 'search' ||
        type === 'email' ||
        type === 'url' ||
        type === 'tel'
      );
    }
    return false;
  }
}
