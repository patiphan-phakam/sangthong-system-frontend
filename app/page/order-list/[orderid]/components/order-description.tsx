import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Modal,
  Select,
  Space,
} from "antd";
import React from "react";
import { TOrder, TOrderFormSearch } from "../../common";
import dayjs from "dayjs";
import { formatNumberWithCommas, getRangeDate } from "@/utils";
import { optionsDateFilter } from "@/app/common";
const { RangePicker } = DatePicker;
type Props = {
  order: TOrder | undefined;
};

export const OrderDescription: React.FC<Props> = ({ order }) => {
  return (
    <div className=" grid grid-cols-1 md:grid-cols-3   gap-2">
      <div className=" grid grid-cols-3">
        <div>รหัสคำสั่งซื้อ :</div>
        <div className=" col-span-2">{order?.orderId}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>วันที่สั่งซื้อ :</div>
        <div className=" col-span-2">{order?.orderId}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>สถานะการสั่งซื้อ :</div>
        <div className=" col-span-2">{order?.orderStatus}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>รหัสลูกค้า :</div>
        <div className=" col-span-2">{order?.cusNo}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>ชื่อลูกค้า :</div>
        <div className=" col-span-2">{order?.cusName}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>ชื่อร้านค้า :</div>
        <div className=" col-span-2">{order?.storeName}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>Payment :</div>
        <div className=" col-span-2">{order?.payment}</div>
      </div>
      <div className=" grid grid-cols-3">
        <div>ราคารวม :</div>
        <div className=" col-span-2">
          {formatNumberWithCommas(order?.totalPrice)}
        </div>
      </div>
      <div className=" grid grid-cols-3">
        <div>ที่อยู่ :</div>
        <div className=" col-span-2">{order?.address}</div>
      </div>
    </div>
  );
};
