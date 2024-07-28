import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import { ITUsersForm, ITUsersSearchForm } from "../common";

type Props = {
  formFilter: FormInstance<ITUsersSearchForm>;
  onFilter: (event: ITUsersSearchForm) => void;
};

export const UserFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  return (
    <Form layout="vertical" form={formFilter} onFinish={onFilter}>
      <div className=" grid md:grid-cols-4 gap-4">
        <div>
          <Form.Item<ITUsersSearchForm>
            label={`รหัสบัตรประชาชน`}
            name={`idCardCode`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITUsersSearchForm>
            label={`ชื่อ`}
            name={`name`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div></div>
        <div></div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">
              Submit
            </Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
