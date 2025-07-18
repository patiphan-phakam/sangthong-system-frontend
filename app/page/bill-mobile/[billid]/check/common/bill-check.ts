import { TablePaginationConfig } from "antd";
import { TdataBill, TdataBillCreateDto } from "../../../common";

export type TmanagementDataBillCheck = {
  pagination?: TablePaginationConfig;
  params: TdataBillCreateDto;
  loading: boolean;
  dataBillCheckDetail: TdataBillCheckDetail[];
  dataBillCheckDetailCount: number;
  dataBillCheckDetaillAllCount: number;
  dataBillCheckDetaillCompleteCount: number;
  dataBillCheckDetaillIncompleteCount: number;
  dataBill: TdataBill | null;
  dataBillCheck: TdataBillCheck | null;
  dataBillCheckImage: TdataBillCheckImages[];
  dataBillDetail: TBillCheckDetailMobile[];
};

export type TdataBillCheck = {
  id: number;
  billCheckId: string;
  billId: string;
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE" | "EDIT";
  userId: string;
  completeAt: string | Date | null;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
};

export type TdataBillCheckDetail = {
  id: number;
  bcdId?: string;
  billId: string;
  orderNum: string;
  proId: string;
  proImage: string;
  proNo?: string | null;
  proName?: string | null;
  proNum?: number;
  proUnit?: string | null;
  proPrice?: string | null;
  proPriceTotal?: string | null;
  status?: string | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
};
export type TdataBillCheckImages = {
  id: number;
  bciId: string;
  billCheckId: string;
  image: string;
};
export type TdataBillCheckCreate = {
  billId: string;
  status: string;
  userId?: string;
};

export type TdataBillCheckUpdate = {
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE";
  completeAt?: string | Date | null;
};

export type TdataBillCheckDetailCreate = {
  bcdId: string;
  billId: string;
  orderNum: string;
  proId: string;
  proNo: string;
  proName: string;
  proNum: number | string | null;
  proUnit: string;
  proPrice: string;
  proPriceTotal: string;
  status: string;
};

export type TBillCheckDetail = {
  billId: string;
};
export type TBillCheckDetailMobile = {
  bcdId: string;
  billDetailId: string;
  billId: string;
  createdAt: Date;
  discount: string;
  id: number;
  orderNum: string;
  proId: string;
  proName: string;
  proNo: string;
  proNum: string;
  proNumLarge: string;
  proPrice: string;
  proPriceTotal: string;
  proUnit: string;
  proUnitLarge: string;
  updatedAt: Date;
  proImage: string;
  shelfId?: string;
  stock?: number;
  status: string;
  proNamLarge?: number;
  proNamLargeCheck?: number;
  proUuid?: string;
  billDetail?: { proNum: string; proUnit: string };
  proUnits: TUnit[];
  billUnitDetail?: TBillUnitDetail[];
};
export type TBillDetailFormData = {
  bcdId: string;
  proUnit?: string;
  proId: string;
  proNum?: string;
  proPrice?: number;
  countStock?: number;
  proPriceTotal: number;
  proUuid?: string;
  orderNum: number;
};
export type TUnit = {
  id: number;
  unitId: null;
  orderUnit: number;
  unitName: string;
  unitNum: number;
  unitNumPrice: number;
  unitNumCheck: number;
  createdAt: string;
  updatedAt: null;
  proId: string;
};
export type TBillUnitDetail = {
  billId: string;
  proNo: string;
  proUuid: string;
  unit: string;
  orderUnit: number;
  num: number;
};
