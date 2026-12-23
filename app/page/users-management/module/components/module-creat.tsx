import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import {
  TdataModuleCreateDto,
  TdataModuleUpdateDto,
  TmanagementData,
} from "../common";

type Props = {
  managementData: TmanagementData;
  onCancelModal: () => void;
  form: FormInstance;
  onFinish: (event: TdataModuleUpdateDto) => void;
};

export const ModuleCreat: React.FC<Props> = ({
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
      <Form
        form={form}
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 18 }}
        onFinish={onFinish}
      >
        <div>
          <Form.Item<TdataModuleCreateDto>
            label={`name`}
            name={`name`}
            rules={[{ required: true, message: tr("กรอกชื่อ") }]}
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TdataModuleCreateDto>
            label={`description`}
            name={`description`}
          >
            <Input />
          </Form.Item>
        </div>
        {managementData.titleModal === "edit" ? (
          <>
            <div>
              <Form.Item<TdataModuleUpdateDto> label={`id`} name={`id`} hidden>
                <Input />
              </Form.Item>
            </div>
            <div>
              <Form.Item<TdataModuleUpdateDto>
                label={`updateAt`}
                name={`updateAt`}
              >
                <Input readOnly />
              </Form.Item>
            </div>
            <div>
              <Form.Item<TdataModuleUpdateDto>
                label={`createAt`}
                name={`createAt`}
              >
                <Input readOnly />
              </Form.Item>
            </div>
          </>
        ) : (
          <></>
        )}

        <div className=" flex justify-end">
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
              <Button onClick={onCancelModal}>{tr("ยกเลิก")}</Button>
            </Space>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
