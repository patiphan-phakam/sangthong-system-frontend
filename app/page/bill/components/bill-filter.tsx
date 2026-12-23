import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  DatePicker,
  DatePickerProps,
  Form,
  FormInstance,
  Input,
  Modal,
  Select,
  Space,
  Tag,
  TimePicker,
  TimePickerProps,
} from "antd";
import React, { useEffect, useState } from "react";
import { TbillFilter, TdataBillCreateDto, TmanagementData } from "../common";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TbillFilter) => void;
};
const { RangePicker } = DatePicker;

export const BillFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    formFilter.setFieldValue("date", range);
  };
  // const filterFormat = (value: TbillFilter) => {
  //   const filter = {
  //     ...value,
  //     ...(value.billId && { billId: { contains: value.billId } }),
  //     ...(value.cusId && { cusId: { contains: value.cusId } }),
  //     ...(value.storeName && { storeName: { contains: value.storeName } }),
  //   };
  //   onFilter(filter);
  // };
  return (
    <Form form={formFilter} onFinish={onFilter} layout="vertical">
      <div className=" grid md:grid-cols-4 gap-2">
        <div>
          <Form.Item name={"rangeDate"} className="m-0" label={tr("ช่วงเวลา")}>
            <Select
              onChange={onChangTypeDateFilter}
              placeholder={tr("เลือกวันที่")}
              allowClear
              options={optionsDateFilter}
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter> name={`date`} className="m-0" label={tr("วันที่")}>
            <RangePicker className="w-full" allowClear showTime />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`billId`}
            className="m-0"
            label={tr("เลขที่บิล")}
          >
            <Input placeholder={tr("เลขที่บิล")} allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`cusIdMembersoft`}
            className="m-0"
            label={tr("รหัสลูกค้า")}
          >
            <Input placeholder={tr("รหัสลูกค้า")} allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`storeName`}
            className="m-0"
            label={tr("ชื่อร้านค้า")}
          >
            <Input placeholder={tr("ชื่อร้านค้า")} allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`deliveryStatus`}
            className="m-0"
            label={tr("ประเภทการจัดส่ง")}
          >
            <Select
              placeholder={tr("ประเภทการจัดส่ง")}
              allowClear
              options={[
                { value: "ซื้อหน้าร้าน", option: tr("ซื้อหน้าร้าน") },
                { value: "ขนส่งร้าน", option: tr("ขนส่งร้าน") },
                { value: "ขนส่งเอกชน", option: tr("ขนส่งเอกชน") },
                { value: "มารับเอง", option: tr("มารับเอง") },
                { value: "ส่งรอบเมือง", option: tr("ส่งรอบเมือง") },
              ]}
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`billStatus`}
            className="m-0"
            label={tr("สถานะบิล")}
          >
            <Select
              placeholder={tr("สถานะบิล")}
              allowClear
              options={[
                { value: "NEW", label: <Tag color="yellow">NEW</Tag> },
                {
                  value: "INPROGRESS",
                  label: <Tag color="blue">INPROGRESS</Tag>,
                },
                { value: "COMPLETE", label: <Tag color="green">COMPLETE</Tag> }, // เดิมสะกด COMPLATE → ค้นบิลที่เสร็จไม่เจอ
                { value: "CANCEL", label: <Tag color="volcano">CANCEL</Tag> },
              ]}
            />
          </Form.Item>
        </div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
        </Form.Item>
      </div>
    </Form>
  );
};
