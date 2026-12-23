import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Select,
  Tag,
  message,
} from "antd";
import React, { useState } from "react";
import { CameraOutlined } from "@ant-design/icons";
import { TbillFilter } from "../common";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";
import { BarcodeScannerModal } from "./barcode-scanner-modal";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TbillFilter) => void;
};

export const BillFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  const [scannerOpen, setScannerOpen] = useState(false);
  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    if (range) {
      formFilter.setFieldValue("startDate", range[0]);
      formFilter.setFieldValue("endDate", range[1]);
    }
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
          <Form.Item
            name={"rangeDate"}
            className="m-0"
            label={tr("ช่วงเวลา")}
            rules={[{ required: true, message: tr("เลือกช่วงเวลา") }]}
          >
            <Select
              onChange={onChangTypeDateFilter}
              placeholder={tr("เลือกช่วงเวลา")}
              options={optionsDateFilter}
            />
          </Form.Item>
        </div>
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item
            label={tr("วันที่เริ่ม")}
            name={"startDate"}
            className=" m-0"
            rules={[{ required: true, message: tr("เลือกวันที่") }]}
          >
            <DatePicker className="w-full" allowClear={false} />
          </Form.Item>
          <Form.Item
            label={tr("วันที่สิ้นสุด")}
            name={"endDate"}
            className=" m-0"
            rules={[{ required: true, message: tr("เลือกวันที่") }]}
          >
            <DatePicker className="w-full" allowClear={false} />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`billId`}
            className="m-0"
            label={tr("เลขที่บิล")}
          >
            <Input
              placeholder={tr("พิมพ์หรือสแกนเลขที่บิล")}
              allowClear
              autoFocus
              addonAfter={
                <CameraOutlined
                  className="cursor-pointer"
                  role="button"
                  aria-label={tr("สแกนบาร์โค้ดเลขที่บิล")}
                  onClick={() => setScannerOpen(true)}
                />
              }
            />
          </Form.Item>
          <BarcodeScannerModal
            open={scannerOpen}
            onClose={() => setScannerOpen(false)}
            onScan={(value) => {
              formFilter.setFieldValue("billId", value);
              setScannerOpen(false);
              message.success(tr("สแกนได้เลขที่บิล {0}", value));
            }}
          />
        </div>
        <div className="w-full flex justify-start items-end sm:hidden  md:flex  lg:hidden xl:hidden">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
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
                // ค่าที่ส่งไปค้นต้องตรงกับ billStatus ใน DB (เดิมสะกด "COMPLATE" → ค้นบิลที่เสร็จแล้วไม่เจอ)
                { value: "NEW", label: <Tag color="gold">{tr("ใหม่")}</Tag> },
                { value: "INPROGRESS", label: <Tag color="blue">{tr("กำลังทำ")}</Tag> },
                { value: "COMPLETE", label: <Tag color="green">{tr("เสร็จ")}</Tag> },
                { value: "CANCEL", label: <Tag color="red">{tr("ยกเลิก")}</Tag> },
              ]}
            />
          </Form.Item>
        </div>
      </div>
      <div className="w-full flex justify-end md:hidden lg:flex xl:flex">
        <Form.Item className="m-0 pt-3 w-full md:w-auto">
          <Button type="primary" htmlType="submit" block>{tr("ค้นหา")}</Button>
        </Form.Item>
      </div>
    </Form>
  );
};
