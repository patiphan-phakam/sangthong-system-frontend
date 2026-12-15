import { TablePaginationConfig } from "antd";

export type TmanageData = {
  pagination: TablePaginationConfig;
  params: TproductFilter | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataProduct: TproductData[];
  dataProductCount: number;
};

export type TproductCreateDto = {
  id: number;
  proId?: string;
  nameThai: string;
  nameEnglish?: string | null;
  nameKeyword?: string | null;
  barcode?: string | null;
  typeNo: string;
  indications?: string | null;
  des1?: string | null;
  des2?: string | null;
  expired?: Date | string | null;
  image: string;
  proGenShow?: number | null;
  proSearch?: string | null;
  proSold: number;
  coin?: number | null;
  doubleCoin?: number | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type TproductUpdateDto = {} & TproductCreateDto;

export type TproductData = {
  id: number;
  proId: string;
  nameThai: string;
  nameEnglish: string;
  nameKeyword: string;
  barcode: string;
  typeNo: string;
  indications: string;
  des1: string;
  des2: string;
  expired: string;
  image: string;
  proGenShow: number;
  proSearch: string;
  proSold: number;
  coin: number;
  doubleCoin: number;
  createdAt: string;
  updatedAt: string;
};

export type TproductFilter = { proId?: string; nameThai?: string };
