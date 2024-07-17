export interface ITypeCarActivitylog {
  carId: string;
  acId: string;
  aclId: string;
  createdAt: Date;
  detail: string;
  id: number;
  note: string;
  updatedAt: Date;
  userId: string;
  CarActivity: [];
  User: [];
  car: [];
}
export interface ITypeRes {
  data: ITypeCarActivitylog[];
  total: number;
}

export interface IDocument {
  document_title: string;
  file: File | null;
  document_language: number;
}

export interface InForm {
  acId?: string;
  carId?: string;
  userId?: string;
  createAt?: Date;
}
