import {
  Button,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Space,
} from "antd";
import React from "react";
import {
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
  TmanagementData,
} from "../common";

type Props = {
  managementData: TmanagementData;
  onCancelModal: () => void;
  form: FormInstance;
  onFinish: (event: TdataTransportUpdateDto) => void;
};

export const TransportCreat: React.FC<Props> = ({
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
          <Form.Item<TdataTransportCreateDto>
            label={`ชื่อสายขนส่ง`}
            name={`name`}
            rules={[{ required: true, message: "Please input your name!" }]}
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TdataTransportCreateDto> label={`Level`} name={`level`}>
            <InputNumber />
          </Form.Item>
        </div>
        {managementData.titleModal === "edit" ||
        managementData.titleModal === "delete" ? (
          <>
            <div>
              <Form.Item<TdataTransportUpdateDto>
                label={`tptlId`}
                name={`tptlId`}
                hidden
              >
                <Input />
              </Form.Item>
            </div>
            {/* <div>
              <Form.Item<TdataTransportUpdateDto>
                label={`createdAt`}
                name={`createdAt`}
              >
                <Input readOnly />
              </Form.Item>
            </div>
            <div>
              <Form.Item<TdataTransportUpdateDto>
                label={`updatedAt`}
                name={`updatedAt`}
              >
                <Input readOnly />
              </Form.Item>
            </div> */}
          </>
        ) : (
          <></>
        )}

        <div className=" flex justify-end">
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                Submit
              </Button>
              <Button onClick={onCancelModal}>Cancel</Button>
            </Space>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
