import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Select,
  Tag,
} from "antd";
import React from "react";
import { TbillFilter } from "../common";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TbillFilter) => void;
};

export const BillFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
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
            label="ช่วงเวลา"
            rules={[{ required: true, message: "Please Select" }]}
          >
            <Select
              onChange={onChangTypeDateFilter}
              placeholder="Choose Date"
              options={optionsDateFilter}
            />
          </Form.Item>
        </div>
        {/* <div>
          <Form.Item<TbillFilter>
            name={`date`}
            className="m-0"
            label="วันที่"
            rules={[{ required: true, message: "Please Select" }]}
          >
            <RangePicker
              className="w-full"
              showTime
            />
          </Form.Item>
        </div> */}
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item
            label="วันที่เริ่ม"
            name={"startDate"}
            className=" m-0"
            rules={[{ required: true, message: "Please Select" }]}
          >
            <DatePicker className="w-full" allowClear={false} />
          </Form.Item>
          <Form.Item
            label="วันที่สิ้นสุด"
            name={"endDate"}
            className=" m-0"
            rules={[{ required: true, message: "Please Select" }]}
          >
            <DatePicker className="w-full" allowClear={false} />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`billId`}
            className="m-0"
            label="เลขที่บิล"
          >
            <Input placeholder="เลขที่บิล" allowClear autoFocus />
          </Form.Item>
        </div>
        <div className="w-full flex justify-start items-end sm:hidden  md:flex  lg:hidden xl:hidden">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">
              ค้นหา
            </Button>
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`cusIdMembersoft`}
            className="m-0"
            label="รหัสลูกค้า"
          >
            <Input placeholder="รหัสลูกค้า" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`storeName`}
            className="m-0"
            label="ชื่อร้านค้า"
          >
            <Input placeholder="ชื่อร้านค้า" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`deliveryStatus`}
            className="m-0"
            label="ประเภทการจัดส่ง"
          >
            <Select
              placeholder="ประเภทการจัดส่ง"
              allowClear
              options={[
                { value: "ซื้อหน้าร้าน", option: "ซื้อหน้าร้าน" },
                { value: "ขนส่งร้าน", option: "ขนส่งร้าน" },
                { value: "ขนส่งเอกชน", option: "ขนส่งเอกชน" },
                { value: "มารับเอง", option: "มารับเอง" },
                { value: "ส่งรอบเมือง", option: "ส่งรอบเมือง" },
              ]}
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter>
            name={`billStatus`}
            className="m-0"
            label="สถานะบิล"
          >
            <Select
              placeholder="สถานะบิล"
              allowClear
              options={[
                { value: "NEW", label: <Tag color="yellow">NEW</Tag> },
                {
                  value: "INPROGRESS",
                  label: <Tag color="blue">INPROGRESS</Tag>,
                },
                { value: "COMPLATE", label: <Tag color="green">COMPLATE</Tag> },
                { value: "CANCEL", label: <Tag color="volcano">CANCEL</Tag> },
              ]}
            />
          </Form.Item>
        </div>
      </div>
      <div className="w-full flex justify-end md:hidden lg:flex xl:flex">
        <Form.Item className="m-0 pt-1">
          <Button type="primary" htmlType="submit">
            ค้นหา
          </Button>
        </Form.Item>
      </div>
    </Form>
  );
};
