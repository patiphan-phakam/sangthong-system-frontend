export interface IProductUnit {
  id: number;
  proId?: string | null;
  orderUnit: number;
  unitName: string;
  unitNum: number;
  unitNumPrice: number;
  unitNumCheck: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  unitId: string;
}
