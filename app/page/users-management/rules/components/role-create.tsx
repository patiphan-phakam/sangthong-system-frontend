import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import {
  TdataRole,
  TdataRoleCreateDto,
  TdataRoleUpdateDto,
  TmanagementData,
} from "../common";

type Props = {
  managementData: TmanagementData;
  onCancelModal: () => void;
  form: FormInstance;
  onFinish: (event: TdataRoleUpdateDto) => void;
};
export const RoleCreate: React.FC<Props> = ({
  managementData,
  onCancelModal,
  form,
  onFinish,
}) => {
  return (
    <Modal
      title={managementData.titleModal}
      open={managementData.statusModal}
      onCancel={onCancelModal}
      footer={[]}
    >
      <Form onFinish={onFinish} labelCol={{ span: 6 }}>
        <Form.Item<TdataRoleCreateDto>
          name="roleName"
          label={tr("ชื่อบทบาท")}
          rules={[{ required: true, message: tr("กรอกชื่อบทบาท") }]}
        >
          <Input />
        </Form.Item>
        <Form.Item<TdataRoleCreateDto> name="description" label={tr("รายละเอียด")}>
          <Input />
        </Form.Item>
        <div className=" flex justify-end">
          <Form.Item className="m-0">
            <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
