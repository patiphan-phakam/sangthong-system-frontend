import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Space } from "antd";
import React from "react";
import { TdataRoleCreateDto } from "../common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TdataRoleCreateDto) => void;
};

export const RoleFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  return (
    <Form form={formFilter} onFinish={onFilter}>
      <div className=" grid grid-cols-2 gap-2">
        <div>
          <Form.Item<TdataRoleCreateDto>
            label={`roleName`}
            name={`roleName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TdataRoleCreateDto>
            label={`description`}
            name={`description`}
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
