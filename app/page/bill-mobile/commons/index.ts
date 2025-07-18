import { TypeDateFilter } from "@/app/common";
import { TablePaginationConfig } from "antd";
import { TproductData } from "../../products/product/common";
import { Data } from "@dnd-kit/core";

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TdataBillCreateDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataBill: TdataBill[];
  dataBillCount: number;
};

export type TmanagementDataDetail = {
  pagination?: TablePaginationConfig;
  params: TdataBillCreateDto;
  loading: boolean;
  dataBillWithDrawDetail: TdataBillWithDrawDetail[];
  dataBillWithDrawDetailCount: number;
  dataBillWithDrawDetaillAllCount: number;
  dataBillWithDrawDetaillCompleteCount: number;
  dataBillWithDrawDetaillIncompleteCount: number;
  dataBill: TdataBill | null;
  dataBillWithdraw: TdataBillWithdraw | null;
  dataBillDetail: TBillDetailMobile[];
};

//--->>bill<<---//
export type TdataBill = {
  id: number;
  billId: string;
  cusId: string;
  cusIdMembersoft?: string | null;
  cusName: string;
  storeName: string;
  totalPrice: number;
  remark?: string | null;
  billStatus: "NEW" | "INPROGRESS" | "CANCEL" | "COMPLETE";
  billWithdrawStatus: string;
  billCheckStatus: string;
  billPackingStatus: string;
  packingStatus: string | null;
  paymentType: string;
  paymentPeriod: string;
  shippingAddress: string;
  createdAt?: string | null | Date | undefined;
  updatedAt: Date | string;
  billDetail: any[] | null;
  numberCrates?: string;
};

export type TdataBillCreateDto = { billId: string };

export type TdataBillUpdateDto = {
  billId?: string;
  cusId?: string;
  cusIdMembersoft?: string | null;
  cusName?: string | null;
  storeName?: string;
  totalPrice?: number;
  remark?: string | null;
  billStatus?: string;
  billWithdrawStatus?: string | null;
  billCheckStatus?: string | null;
  billPackingStatus?: string | null;
  paymentType?: string;
  paymentPeriod?: string;
  shippingAddress?: string;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  numberCrates?: string;
};

export type TbillFilter = {
  typeDateFilter?: TypeDateFilter;
  date?: Date | string | Data[];
  billId?: string;
  cusId?: string;
  cusIdMembersoft?: string;
  storeName?: string;
  billStatus?: string;
  deliveryStatus?: string;
};
export type TBillProducts = {
  proId: string;
  nameThai: string;
  proNum?: string | number | null;
  proUnit?: string;
  proPrice?: number;

  proPriceTotal?: number;
  unitList: {
    id: number;
    orderUnit: number;
    proId: string;
    unitName: string;
    unitNumPrice: number;
  }[];
  priceCal?: number;
};

export type TbillDetailFilter = {
  product: string;
};

export type TdataBillDetail = {
  id: number;
  billDetailId: string;
  billId: string;
  orderId: string;
  orderNum: string;
  proId: string;
  proNo: string;
  proName: string;
  proNum: number;
  proUnit: string;
  proPrice: string;
  proPriceTotal: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  status?: string | null;
  discount: string;
};

//--->>bill Withdraw<<---//

export type TdataBillWithdrawCreate = {
  billId: string;
  status: string;
  userId?: string;
};

export type TdataBillWithdraw = {
  id: number;
  billWithdrawId: string;
  billId: string;
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE" | "EDIT";
  userId: string;
  completeAt: string | Date | null;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
};

export type TdataBillWithdrawUpdate = {
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE";
  completeAt?: string | Date | null;
};
//--->>bill Withdraw detail<<---//

export type TdataBillWithdrawDetailCreate = {
  bwddId: string;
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

export type TdataBillWithDrawDetail = {
  id: number;
  bwddId?: string;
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

export type TbillDetailLog = {
  billLogId?: string;
  billId: string;
  action?: string | null;
  cusId?: string | null;
  storeName?: string | null;
  detail?: string | null;
  completeAt?: Date | string | null;
};

export type TBillWithDrawDetail = {
  billId: string;
};
export type TBillDetailMobile = {
  bwddId: string;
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
  bwddId: string;
  proId: string;
  proUnit?: string;
  proNum?: string;
  proPrice?: number;
  proPriceTotal: number;
  proUuid?: string;
  orderNum?: string;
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
