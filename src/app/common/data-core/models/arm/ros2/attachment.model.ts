import { IModel } from '../../interface/model.interface';

/**	Attachment (途径点行为附件数据)	*/
export class Attachment implements IModel {
  /**	String	附件唯一ID	M	*/
  Id!: string;
  /**	Int32	附件类型	M	*/
  Type!: number;
}
