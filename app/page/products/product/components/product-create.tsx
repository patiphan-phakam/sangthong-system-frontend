import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Space,
} from "antd";
import React from "react";
import {
  TproductCreateDto,
  TproductUpdateDto,
  TmanageData,
  TproductData,
} from "../common";

type Props = {
  onClickModal: (
    open: boolean,
    type: "create" | "edit" | "delete" | "close",
    record: TproductData | null
  ) => void;
  form: FormInstance;
  onFinish: (event: TproductUpdateDto) => void;
  isModalOpen: {
    open: boolean;
    type: "create" | "edit" | "delete" | "close";
  };
};

export const ProductCreate: React.FC<Props> = ({
  onClickModal,
  form,
  onFinish,
  isModalOpen,
}) => {
  return (
    <>
      {isModalOpen.type !== "delete" ? (
        <Modal
          title={isModalOpen.type}
          open={isModalOpen.open}
          onCancel={() => onClickModal(false, "close", null)}
          footer={[]}
        >
          <Form
            form={form}
            labelCol={{ span: 6 }}
            wrapperCol={{ span: 18 }}
            onFinish={onFinish}
          >
            <Form.Item<TproductCreateDto>
              label={`Name Thai`}
              name={`nameThai`}
              rules={[
                { required: true, message: "Please input your Name Thai!" },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Name English`}
              name={`nameEnglish`}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Name Keyword`}
              name={`nameKeyword`}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`Barcode`} name={`barcode`}>
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`TypeNo`}
              name={`typeNo`}
              rules={[
                { required: true, message: "Please input your Name Thai!" },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Indications`}
              name={`indications`}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`Description 1`} name={`des1`}>
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`Description 2`} name={`des2`}>
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`expired`} name={`expired`}>
              <DatePicker showTime />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`image`}
              name={`image`}
              rules={[
                { required: true, message: "Please input your Name Thai!" },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`ProGenShow`}
              name={`proGenShow`}
            >
              <InputNumber />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`ProSearch`}
              name={`proSearch`}
            >
              <Input />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`ProSold`}
              name={`proSold`}
              rules={[
                { required: true, message: "Please input your Name Thai!" },
              ]}
            >
              <InputNumber />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`coin`} name={`coin`}>
              <InputNumber />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`doubleCoin`}
              name={`doubleCoin`}
            >
              <InputNumber />
            </Form.Item>
            <div className=" flex justify-end">
              <Form.Item>
                <Space>
                  <Button type="primary" htmlType="submit">
                    Submit
                  </Button>
                  <Button onClick={() => onClickModal(false, "close", null)}>
                    Cancel
                  </Button>
                </Space>
              </Form.Item>
            </div>
          </Form>
        </Modal>
      ) : (
        <Modal
          title={isModalOpen.type}
          open={isModalOpen.open}
          onCancel={() => onClickModal(false, "close", null)}
          footer={[]}
        >
          <Form
            form={form}
            labelCol={{ span: 6 }}
            wrapperCol={{ span: 18 }}
            onFinish={onFinish}
          >
            <Form.Item<TproductCreateDto> label={`ID`} name={`proId`} hidden>
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`Name Thai`} name={`nameThai`}>
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Name English`}
              name={`nameEnglish`}
            >
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Name Keyword`}
              name={`nameKeyword`}
            >
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`Barcode`} name={`barcode`}>
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto> label={`TypeNo`} name={`typeNo`}>
              <Input disabled />
            </Form.Item>
            <Form.Item<TproductCreateDto>
              label={`Indications`}
              name={`indications`}
            >
              <Input disabled />
            </Form.Item>

            <div className=" flex justify-end">
              <Form.Item>
                <Space>
                  <Button type="primary" htmlType="submit">
                    Delete
                  </Button>
                  <Button onClick={() => onClickModal(false, "close", null)}>
                    Cancel
                  </Button>
                </Space>
              </Form.Item>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
};
