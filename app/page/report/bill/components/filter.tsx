import { tr } from "@/app/lib/pif/i18n";
import { Button, DatePicker, Form, FormInstance, Input, Select } from "antd";
import React from "react";
import { TFilterReport } from "../common";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TFilterReport) => void;
  dropdownUser: any[];
};

export const ReportFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
  dropdownUser,
}) => {
  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    if (range) {
      formFilter.setFieldValue("startDate", range[0]);
      formFilter.setFieldValue("endDate", range[1]);
    }
  };
  return (
    <>
      <Form form={formFilter} onFinish={onFilter} layout="vertical">
        <div className=" grid md:grid-cols-4 gap-2">
          <div>
            <Form.Item
              name={"rangeDate"}
              className="m-0"
              label={tr("ช่วงเวลา")}
              rules={[{ required: true }]}
            >
              <Select
                onChange={onChangTypeDateFilter}
                placeholder={tr("เลือกวันที่")}
                allowClear
                options={optionsDateFilter}
              />
            </Form.Item>
          </div>
          <div className=" grid grid-cols-2 gap-2">
            <Form.Item label={tr("วันที่เริ่ม")} name={"startDate"} className=" m-0">
              <DatePicker className="w-full" allowClear />
            </Form.Item>
            <Form.Item label={tr("วันที่สิ้นสุด")} name={"endDate"} className=" m-0">
              <DatePicker className="w-full" allowClear />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`storeId`}
              className="m-0"
              label={tr("\tรหัสร้าน")}
            >
              <Input placeholder={tr("รหัสร้าน")} allowClear />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`storeName`}
              className="m-0"
              label={tr("ชื่อร้านค้า")}
            >
              <Input placeholder={tr("ชื่อร้านค้า")} allowClear />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`withdrawName`}
              className="m-0"
              label={tr("ชื่อผู้เบิก")}
            >
              {/* <Input placeholder="ชื่อผู้เบิก" allowClear /> */}
              <Select
                showSearch
                optionFilterProp="label"
                placeholder={tr("เลือก")}
                allowClear
                options={dropdownUser.map((values: any) => {
                  return {
                    value: `${values.nickname}`,
                    label: `${values.firstName} ${values.lastName} ( ${values.nickname} )`,
                  };
                })}
              />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`checkName`}
              className="m-0"
              label={tr("ชื่อผู้เช็ก")}
            >
              {/* <Input placeholder="ชื่อผู้เช็ก" allowClear /> */}
              <Select
                showSearch
                optionFilterProp="label"
                placeholder={tr("เลือก")}
                allowClear
                options={dropdownUser.map((values: any) => {
                  return {
                    value: `${values.nickname}`,
                    label: `${values.firstName} ${values.lastName} ( ${values.nickname} )`,
                  };
                })}
              />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`packName`}
              className="m-0"
              label={tr("ชื่อผู้แพ็ก")}
            >
              {/* <Input placeholder="ชื่อผู้แพ็ก" allowClear /> */}
              <Select
                showSearch
                optionFilterProp="label"
                placeholder={tr("เลือก")}
                allowClear
                options={dropdownUser.map((values: any) => {
                  return {
                    value: `${values.nickname}`,
                    label: `${values.firstName} ${values.lastName} ( ${values.nickname} )`,
                  };
                })}
              />
            </Form.Item>
          </div>
          <div>
            <Form.Item<TFilterReport>
              name={`billId`}
              className="m-0"
              label={tr("เลขที่บิล")}
            >
              <Input placeholder={tr("เลขที่บิล")} allowClear />
            </Form.Item>
          </div>
          <div>
            <Form.Item<any>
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
        </div>
        <div className=" flex justify-end">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Form.Item>
        </div>
      </Form>
    </>
  );
};
