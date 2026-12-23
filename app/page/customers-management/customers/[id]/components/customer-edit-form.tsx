import {
  Button,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Row,
} from "antd";
import { FormInstance, useForm } from "antd/es/form/Form";
import React from "react";
import { ITCustomerForm } from "../../common";
export interface prop {
  addCustomerForm: FormInstance<ITCustomerForm>;
  onCreateCustomer: (createForm: ITCustomerForm) => void;
}
const CustomerCreateForm: React.FC<prop> = ({
  addCustomerForm,
  onCreateCustomer,
}) => {
  return (
    <Form
      layout="vertical"
      size="small"
      form={addCustomerForm}
      onFinish={onCreateCustomer}>
      <Row gutter={[20, 0]}>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"username"}
            label={"ชื่อผู้ใช้"}
            rules={[{ required: true, message: "กรุณากรอก Customername" }]}>
            <Input placeholder="input text" readOnly />
          </Form.Item>
        </Col>
        {/* <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"password"}
            label={"รหัสผ่าน"}
            rules={[{ required: true, message: "กรุณากรอก Password" }]}>
            <Input.Password placeholder="input text" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"confirmPassword"}
            label={"ยืนยันรหัสผ่าน"}
            rules={[
              { required: true, message: "กรุณากรอก Password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const password = addCustomerForm.getFieldValue("password");
                  console.log(password, value);
                  if (password !== value) {
                    return Promise.reject(new Error("รหัสผ่านไม่ถูกต้อง"));
                  } else {
                    return Promise.resolve();
                  }
                },
              }),
            ]}>
            <Input.Password placeholder="input text" />
          </Form.Item>
        </Col> */}
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"cusIdMembersoft"}
            label={"รหัส membersoft"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"cusTypeNo"} label={"ประเภทลูกค้า"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"cusPriceNo"} label={"รหัสราคา"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left">ข้อมูลส่วนตัว</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"titleName"}
            label={"คำนำหน้า"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"firstName"}
            label={"ชื่อ"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"lastName"}
            label={"นามสกุล"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item<ITCustomerForm>
            name={"address"}
            label={"ที่อยู่ 1"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item<ITCustomerForm>
            name={"address2"}
            label={"ที่อยู่ 2"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left">ข้อมูลการติดต่อ</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"phone"}
            label={"เบอร์โทรศัพท์"}
            required={true}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"lineId"} label={"LINE ID"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"facebook"} label={"Facebook"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"email"} label={"อีเมล"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left">ข้อมูลร้านค้า</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"businessLicense"}
            label={"รูปใบอนุญาตประกอบธุรกิจ"}
            required={true}>
            <Input readOnly />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm>
            name={"storefrontPhoto"}
            label={"รูปหน้าร้าน"}
            required={true}>
            <Input readOnly />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"confirm"} label={"Confirm"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"storeName"} label={"ชื่อร้าน"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"reference"} label={"อ้างอิง"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"coin"} label={"Coin"}>
            <InputNumber className="w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"coinUpdate"} label={"Coin Update"}>
            <DatePicker format={"DD/MM/YYYY"} className="w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"latitude"} label={"ละติจูด"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item<ITCustomerForm> name={"longitude"} label={"ลองจิจูด"}>
            <Input />
          </Form.Item>
        </Col>
      </Row>
      <div className="flex justify-end gap-4">
        <Button href="/page/customers-management/customers">ยกเลิก</Button>
        <Button type="primary" htmlType="submit">
          บันทึก
        </Button>
      </div>
    </Form>
    // </Modal>
  );
};
export default CustomerCreateForm;
