import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Space } from "antd";
import React from "react";
import { TOrderDetailFormSearch } from "../../common";
import { getRangeDate } from "@/utils";
type Props = {
  formFilter: FormInstance;
  onFilter: (event: TOrderDetailFormSearch) => void;
};

export const OrderDetailFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
}) => {
  function changeRangeDate(value: string): void {
    const range = getRangeDate(value);
    formFilter.setFieldValue("createdAt", range);
  }

  return (
    <Form form={formFilter} onFinish={onFilter}>
      <div className=" grid grid-cols-1 md:grid-cols-4   gap-2">
        <div>
          <Form.Item<TOrderDetailFormSearch>
            label={tr("รหัสสินค้า")}
            name={`proNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderDetailFormSearch>
            label={tr("ชื่อสินค้า")}
            name={`proName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">
              {tr("ยืนยัน")}
            </Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
