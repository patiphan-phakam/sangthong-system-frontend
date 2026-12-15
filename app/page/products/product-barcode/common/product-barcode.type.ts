import { TablePaginationConfig } from "antd";

export type TproductBrcodeFilter = { barcode?: string; share?: string };

export type TmanageDataProductBarcode = {
  pagination: TablePaginationConfig;
  params: TproductBrcodeFilter | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataProductBarcode: ProductBarcodeCreateInput[];
  dataProductBarcodeCount: number;
};

export type ProductBarcodeCreateInput = {
  barcodeId?: string;
  barcode: string;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  proId?: string | null;
  unitName: string;
};
