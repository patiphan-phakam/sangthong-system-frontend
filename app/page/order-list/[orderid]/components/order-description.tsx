import { tr } from "@/app/lib/pif/i18n";
import React from "react";
import { TOrder } from "../../common";
import { formatNumberWithCommas } from "@/utils";
type Props = {
  order: TOrder | undefined;
};

export const OrderDescription: React.FC<Props> = ({ order }) => {
  return (
    <div className=" grid grid-cols-1 md:grid-cols-3   gap-2">
      <div className=" grid grid-cols-3">
        <div>{tr("รหัสคำสั่งซื้อ :")}</div>
        <div className=" col-span-2">{order?.orderId}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("วันที่สั่งซื้อ :")}</div>
        <div className=" col-span-2">{order?.orderId}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("สถานะการสั่งซื้อ :")}</div>
        <div className=" col-span-2">{order?.orderStatus}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("รหัสลูกค้า :")}</div>
        <div className=" col-span-2">{order?.cusNo}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("ชื่อลูกค้า :")}</div>
        <div className=" col-span-2">{order?.cusName}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("ชื่อร้านค้า :")}</div>
        <div className=" col-span-2">{order?.storeName}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>Payment :</div>
        <div className=" col-span-2">{order?.payment}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("ราคารวม :")}</div>
        <div className=" col-span-2">
          {formatNumberWithCommas(order?.totalPrice)}
        </div>
      </div>
      <div className=" grid grid-cols-3">
        <div>{tr("ที่อยู่ :")}</div>
        <div className=" col-span-2">{order?.address}</div>
      </div>
    </div>
  );
};
