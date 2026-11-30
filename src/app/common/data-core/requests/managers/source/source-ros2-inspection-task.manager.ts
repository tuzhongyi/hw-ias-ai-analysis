import { PromiseValue } from '../../../../view-models/value.promise';
import { EnumNameValue } from '../../../models/capabilities/enum-name-value.model';
import { CapabilityManager } from '../capability.manager';

export class SourceRos2InspectionTaskManager {
  InspectionTaskTypes = new PromiseValue<EnumNameValue<number>[]>();
  PoseActionTypes = new PromiseValue<EnumNameValue<number>[]>();
  InspectionTaskStates = new PromiseValue<EnumNameValue<number>[]>();
  InspectionTaskPoseState = new PromiseValue<EnumNameValue<number>[]>();
  PoseActionStates = new PromiseValue<EnumNameValue<number>[]>();
  AttachmentTypes = new PromiseValue<EnumNameValue<number>[]>();

  constructor(private capability: CapabilityManager) {
    this.init();
  }

  private init() {
    this.capability.ros2.inspection.task.get().then((x) => {
      if (x.InspectionTaskTypes) {
        this.InspectionTaskTypes.set(x.InspectionTaskTypes);
      }
      if (x.PoseActionTypes) {
        this.PoseActionTypes.set(x.PoseActionTypes);
      }
      if (x.InspectionTaskStates) {
        this.InspectionTaskStates.set(x.InspectionTaskStates);
      }
      if (x.InspectionTaskPoseState) {
        this.InspectionTaskPoseState.set(x.InspectionTaskPoseState);
      }
      if (x.PoseActionStates) {
        this.PoseActionStates.set(x.PoseActionStates);
      }
      if (x.AttachmentTypes) {
        this.AttachmentTypes.set(x.AttachmentTypes);
      }
    });
  }
}
