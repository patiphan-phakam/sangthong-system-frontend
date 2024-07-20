export interface ITypeCarActivity {
  acId: string;
  name: string;
  wayOfCalculator: string;
  numbersOrDays: number;
}
export interface ITypeRes {
  data: ITypeCarActivity[];
  total: number;
}

export interface IDocument {
  document_title: string;
  file: File | null;
  document_language: number;
}

export interface InForm {
  acId?: string;
  name?: string;
  wayOfCalculator?: string;
  createAt?: Date;
  numbersOrDays?: number;
}
