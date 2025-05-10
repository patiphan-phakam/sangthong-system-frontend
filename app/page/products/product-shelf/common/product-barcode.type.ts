import { TablePaginationConfig } from "antd";

export type TproductBrcodeFilter = { barcode?: string; share?: string };

export type TmanageDataProductShelf = {
  pagination: TablePaginationConfig;
  params: TproductBrcodeFilter | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataProductShelf: ProductShelfCreateInput[];
  dataProductShelfCount: number;
};

export type ProductShelfCreateInput = {
  shelfId: string;
  proId: string;
  level: number;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
};
