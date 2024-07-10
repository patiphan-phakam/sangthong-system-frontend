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

export type TproductFilter = {
  nameThai: string;
};
