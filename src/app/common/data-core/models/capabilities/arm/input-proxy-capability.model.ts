import { Type } from 'class-transformer';
import { IModel } from '../../interface/model.interface';
import { EnumValue } from '../enum-value.model';

/**	InputProxyCapability (代理输入通道能力)	*/
export class InputProxyCapability implements IModel {
  /**	Boolean	搜索代理通道是否支持	M	*/
  Searching!: boolean;
  /**	EnumValue[]	代理通道状态	O	*/
  @Type(() => EnumValue)
  ProxyChannelStates?: EnumValue[];
  /**	EnumValue[]	设备协议类型	O	*/
  @Type(() => EnumValue)
  DeviceProtocolTypes?: EnumValue[];
}
