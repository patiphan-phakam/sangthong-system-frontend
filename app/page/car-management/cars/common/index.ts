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
  carActivityLog?: [];
  pathImageAny: any;
  carImage: ITypeCarImage[];
}

export interface ITypeCarImage {
  carId: string;
  carImageId: string;
  carImageName: string;
  createdAt: string;
  fileExtension: string;
  id: 50;
  level: string;
  updatedAt: string;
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
