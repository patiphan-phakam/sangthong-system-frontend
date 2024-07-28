import {
  Button,
  Form,
  FormInstance,
  Input,
  Modal,
  Space,
  TablePaginationConfig,
} from "antd";
import React from "react";
import { TdataBill, TmanagementData } from "../common";

type Props = {
  managementData: TmanagementData;
  form: FormInstance;
};

export const BillDetail: React.FC<Props> = ({ managementData, form }) => {
  return (
    <Modal open={managementData.statusModal} footer={[]}>
      <Form>
        <div>
          <Form.Item
            label={`name`}
            name={`name`}
            rules={[{ required: true, message: "Please input your name!" }]}
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item label={`description`} name={`description`}>
            <Input />
          </Form.Item>
        </div>
        <div className=" flex justify-end">
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                Submit
              </Button>
              <Button>Cancel</Button>
            </Space>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
