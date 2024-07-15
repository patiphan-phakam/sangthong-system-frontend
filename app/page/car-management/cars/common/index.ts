export interface ITypeCar {
  id: number;
  carId: string;
  carName: string;
  carRegistration?: string;
  carBrand?: string;
  carModel?: string;
  carMileage?: number;
  status: boolean;
  createAt: Date;
  updateAt: Date;
  pathImage: Blob;
}
export interface ITypeRes {
  data: ITypeCar[];
  total: number;
}

export interface IDocument {
  document_title: string;
  file: File | null;
  document_language: number;
}

export interface InForm {
  carId?: string;
  carName?: string;
  status?: boolean;
  carRegistration?: string;
  carBrand?: string;
  carModel?: string;
  carMileage?: number;
  createAt?: Date;
}
