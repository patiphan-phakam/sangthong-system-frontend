export type BillLogActionCreateManyInput = {
  id?: number;
  blaId?: string;
  type: string;
  billId: string;
  orderNum: number;
  proId: string;
  updatedAt?: Date | string;
  lastUpdatedAt?: Date | string | null;
};
