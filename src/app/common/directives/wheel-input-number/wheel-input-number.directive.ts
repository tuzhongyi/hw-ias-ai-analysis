import {
  AfterContentInit,
  Directive,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';

declare let $: any;

@Directive({
  selector: '[wheel-input-number]',
})
export class WheelInputNumberDirective
  implements OnInit, OnChanges, AfterContentInit, OnDestroy
{
  @Input() value?: number = 0;
  @Output() valueChange = new EventEmitter<number>();

  constructor(e: ElementRef) {
    this.ele = e.nativeElement;
  }
  private isInnerUpdate = false;
  private ele: HTMLInputElement;
  private handle: {
    wheel?: any;
    input?: any;
  } = {};

  ngOnInit(): void {
    this.ele.value = this.format(this.value);
    this.handle.wheel = this.on.wheel.bind(this);
    this.handle.input = this.on.input.bind(this);
  }

  ngOnChanges(changes: SimpleChanges): void {
    // 手输过程中不要重写：`12.` 这种中间状态一重写光标会跳，
    // 清空后想重新输入也会被补成 0.0；输入框有焦点时只走它自己的值
    if (this.ele === document.activeElement) {
      return;
    }
    if (Number.parseFloat(this.ele.value) !== this.value) {
      this.ele.value = this.format(this.value);
    }
  }

  /** 显示几位小数由 step 决定：step="0.1" 就是 1 位，不写 step 就是整数 */
  private decimals(): number {
    let step = this.ele.step;
    if (!step) {
      return 0;
    }
    let dot = step.indexOf('.');
    if (dot < 0) {
      return 0;
    }
    return Math.min(6, step.length - dot - 1);
  }

  private format(value?: number): string {
    if (value === undefined || value === null || Number.isNaN(value)) {
      return '';
    }
    return value.toFixed(this.decimals());
  }
  ngAfterContentInit(): void {
    this.ele.addEventListener('wheel', this.handle.wheel);
    this.ele.addEventListener('input', this.handle.input);
  }
  ngOnDestroy(): void {
    this.ele.removeEventListener('wheel', this.handle.wheel);
    this.ele.removeEventListener('input', this.handle.input);
  }
  on = {
    wheel: (e: WheelEvent) => {
      e.preventDefault();

      let min = Number.MIN_SAFE_INTEGER;
      let max = Number.MAX_SAFE_INTEGER;
      let step = 1;
      let value = this.value ?? 0;

      if (this.ele.value) value = parseFloat(this.ele.value);
      if (this.ele.min) min = parseFloat(this.ele.min);
      if (this.ele.max) max = parseFloat(this.ele.max);
      if (this.ele.step) step = parseFloat(this.ele.step);

      if (e.deltaY < 0) {
        value = Math.min(value + step, max);
      } else {
        value = Math.max(value - step, min);
      }
      // 0.1 这样的步长累加会飘（0.30000000000000004），按 step 的小数位收一下
      let decimals = this.decimals();
      value = Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);

      this.isInnerUpdate = true;

      this.value = value;
      this.ele.value = this.format(value);

      this.valueChange.emit(this.value);
    },
    input: (e: Event) => {
      if (this.isInnerUpdate) {
        this.isInnerUpdate = false;
        return;
      }

      let input = e.currentTarget as HTMLInputElement;
      let value = parseFloat(input.value) || 0;

      this.value = value;
      this.valueChange.emit(this.value);
    },
  };
}
