import { Injectable } from '@angular/core';
import { EnumNameValue } from '../../../../../../../common/data-core/models/capabilities/enum-name-value.model';
import { EventNumberStatistic } from '../../../../../../../common/data-core/models/arm/event/event-number-statistic.model';
import { EventNumber } from '../../../../../../../common/data-core/models/arm/event/event-number.model';
import { Manager } from '../../../../../../../common/data-core/requests/managers/manager';
import { ArmDivisionRequestService } from '../../../../../../../common/data-core/requests/services/division/division.service';
import { GetEventNumbersParams } from '../../../../../../../common/data-core/requests/services/system/event/number/system-event-number.params';
import { ArmSystemRequestService } from '../../../../../../../common/data-core/requests/services/system/system.service';
import { ChartItem } from '../../../../../../../common/tools/chart-tool/chart.model';
import { DateTimeTool } from '../../../../../../../common/tools/date-time-tool/datetime.tool';
import { Duration } from '../../../../../../../common/tools/date-time-tool/duration.model';

@Injectable()
export class SystemMainCardEventRealtimeStatisticBusiness {
  constructor(
    private manager: Manager,
    system: ArmSystemRequestService,
    division: ArmDivisionRequestService,
  ) {
    this.service = { system, division };
  }

  private service: {
    system: ArmSystemRequestService;
    division: ArmDivisionRequestService;
  };

  /**
   * 最长时长（近一月）出现过的事件类型。
   * 之后切到今日 / 近一周时固定展示这些类型，数值为 0 也不删掉
   */
  private types?: number[];

  async load(duration: Duration) {
    let division = await this.data.division();
    let types = await this.manager.source.event.LiveEventTypes.get();
    let datas = await this.data.load(division!.Id, duration);

    let month = DateTimeTool.last.month(new Date());
    let longest =
      duration.end.getTime() - duration.begin.getTime() >=
      month.end.getTime() - month.begin.getTime();
    if (longest) {
      this.types = this.output(types, datas).map((x) => x.id);
    } else if (!this.types) {
      // 直接以短时长打开（比如上次停在「今日」再切回来）：补取一次近一月定类型
      let baseline = await this.data.load(division!.Id, month);
      this.types = this.output(types, baseline).map((x) => x.id);
    }

    let items = this.build(types, datas);
    if (!this.types || this.types.length == 0) {
      return items;
    }
    let ids = this.types;
    return items.filter((x) => ids.includes(x.id));
  }

  /** 某段时长里有数据的事件类型；全部为 0 时退回全部类型 */
  private output(
    types: EnumNameValue<number>[],
    datas: EventNumberStatistic[],
  ): ChartItem[] {
    let items = this.build(types, datas);
    let filter = items.filter((x) => x.value > 0);
    if (filter.length == 0) {
      return items;
    }
    return filter;
  }

  private build(
    types: EnumNameValue<number>[],
    datas: EventNumberStatistic[],
  ): ChartItem[] {
    let items: ChartItem[] = [];
    for (let i = 0; i < types.length; i++) {
      const type = types[i];
      items.push({
        id: type.Value,
        name: type.Name,
        value: this.convert(datas, type.Value),
      });
    }
    return items;
  }

  private convert(source: EventNumberStatistic[], type: number) {
    let datas: EventNumber[] = [];
    let value = 0;
    source.forEach((event) => {
      event.EventNumbers.forEach((number) => {
        if (number.EventType === type) {
          datas.push(number);
          value += number.DayNumber;
        }
      });
    });
    return value;
  }

  private data = {
    load: async (divisionId: string, duration: Duration) => {
      let params = new GetEventNumbersParams();
      params.BeginDate = duration.begin;
      params.EndDate = duration.end;
      params.TimeUnit = 1;
      params.DivisionId = divisionId;
      return this.service.system.event.number.statistic(params);
    },
    division: async () => {
      return this.service.division.root();
    },
  };
}
