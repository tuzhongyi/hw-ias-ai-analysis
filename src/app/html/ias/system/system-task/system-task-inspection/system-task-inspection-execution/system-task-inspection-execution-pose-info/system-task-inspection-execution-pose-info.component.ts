import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { Attachment } from '../../../../../../../common/data-core/models/arm/ros2/attachment.model';
import { InspectionTaskPoseExecution } from '../../../../../../../common/data-core/models/arm/ros2/inspection-task-pose-execution.model';
import { PoseActionExecution } from '../../../../../../../common/data-core/models/arm/ros2/pose-action-execution.model';
import { EnumNameValue } from '../../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { Language } from '../../../../../../../common/tools/language-tool/language';
import { AudioButtonComponent } from '../../../../../share/audio/audio-button/audio-button.component';
import { PictureComponent } from '../../../../../share/picture/component/picture.component';

/** 附件类型：Jpeg 图片 / 音频（见协议 AttachmentType） */
const ATTACHMENT_JPEG = 1;
const ATTACHMENT_AUDIO = 2;

/** 点开图片时要显示的大图：给上层的图片窗口用 */
export interface SystemTaskInspectionExecutionPoseInfoPicture {
  /** 图片标题（行为名称 + 途径点） */
  title: string;
  /** Medium 图片 Id */
  id?: string;
  /** 或者直接是资源地址 */
  src?: string;
}

/**
 * 执行情况在地图上的途径点悬停信息窗：
 * 列出抵达后执行的行为名称，点行为展开详情和附件（拍照的照片、录音）
 */
@Component({
  selector: 'ias-system-task-inspection-execution-pose-info',
  imports: [CommonModule, PictureComponent, AudioButtonComponent],
  templateUrl: './system-task-inspection-execution-pose-info.component.html',
  styleUrl: './system-task-inspection-execution-pose-info.component.less',
})
export class SystemTaskInspectionExecutionPoseInfoComponent {
  /** 这个途径点的执行情况 */
  @Input() data?: InspectionTaskPoseExecution;
  /** 行为类型枚举 */
  @Input() actions: EnumNameValue<number>[] = [];
  /** 行为执行状态枚举 */
  @Input() states: EnumNameValue<number>[] = [];
  /** 点了照片：把大图信息抛给上层，由 manager 用窗口显示 */
  @Output() picture = new EventEmitter<SystemTaskInspectionExecutionPoseInfoPicture>();

  Language = Language;
  /** 当前展开的行为 */
  selected?: PoseActionExecution;

  constructor(private cd: ChangeDetectorRef) {}

  get title() {
    let data = this.data;
    if (!data) {
      return '途径点';
    }
    return data.Name ? `途径点 ${data.Id} - ${data.Name}` : `途径点 ${data.Id}`;
  }

  actionname(action: PoseActionExecution) {
    let item = this.actions.find((x) => x.Value === action.ActionType);
    return item?.Name ?? `${action.ActionType}`;
  }

  statename(action: PoseActionExecution) {
    let item = this.states.find((x) => x.Value === action.ActionState);
    return item?.Name ?? '';
  }

  ispicture(attachment: Attachment) {
    return attachment.Type === ATTACHMENT_JPEG;
  }

  isaudio(attachment: Attachment) {
    return attachment.Type === ATTACHMENT_AUDIO;
  }

  /** 附件本身就是资源路径（演示 / 本地文件）时直接当图片地址用 */
  picturesrc(attachment: Attachment) {
    let id = attachment.Id ?? '';
    if (
      id.startsWith('/') ||
      id.startsWith('data:') ||
      id.startsWith('http')
    ) {
      return id;
    }
    return undefined;
  }

  /** 其余按 Medium 图片 Id 取 */
  pictureid(attachment: Attachment) {
    return this.picturesrc(attachment) ? undefined : attachment.Id;
  }

  /** 点行为：展开 / 收起它的详情。组件是动态创建的，手动触发一次变更检测 */
  toggle(action: PoseActionExecution) {
    this.selected = this.selected === action ? undefined : action;
    this.cd.detectChanges();
  }

  on = {
    /** 点照片：把大图抛出去 */
    picture: (action: PoseActionExecution, attachment: Attachment) => {
      this.picture.emit({
        title: `${this.actionname(action)} - ${this.title}`,
        id: this.pictureid(attachment),
        src: this.picturesrc(attachment),
      });
    },
  };
}
