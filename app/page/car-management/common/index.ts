export interface ITypeCar {
  id: number;
  carId: string;
  carName: string;
  status: boolean;
  createAt: Date;
  updateAt: Date;
}
export interface ITypeRes {
  data: ITypeCar[];
  count: number;
}

export interface InForm {
  carId?: string;
  carName?: string;
  status?: boolean;
}
