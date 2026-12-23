import {
  Button,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Row,
  Select,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import { FormInstance, useForm } from "antd/es/form/Form";
import TextArea from "antd/es/input/TextArea";
import { ColumnType } from "antd/es/table";
import React, { useState } from "react";
import { ITUsersForm } from "../../common";
import { RcFile } from "antd/es/upload";
export interface prop {
  addUserForm: FormInstance<ITUsersForm>;
  onCreateUser: (createForm: ITUsersForm, imageFiles: UploadFile[]) => void;
}
const UserCreateForm: React.FC<prop> = ({ addUserForm, onCreateUser }) => {
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
  const handleChangeImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    return setImageFiles(newFile);
  };

  const beforUploadImageFiles = (file: RcFile) => {
    if (
      imageFiles.find((imageFile: UploadFile) => imageFile.name === file.name)
    ) {
      message.warning(`ชื่อไฟล์ ${file.name} ซ้ำ`);
      return false;
    }
    return false;
  };
  return (
    <Form
      layout="vertical"
      size="small"
      form={addUserForm}
      onFinish={(data: ITUsersForm) => onCreateUser(data, imageFiles)}
      initialValues={{ accountStatus: "Active" }}
    >
      <Row gutter={[20, 0]}>
        <Col span={24} md={24} className=" flex ml-5 mb-5 space-x-4">
          <Form.Item label={"รูปภาพพนักงาน"}>
            <Upload
              accept="image/png, image/jpeg"
              fileList={imageFiles}
              onChange={handleChangeImageFiles}
              beforeUpload={beforUploadImageFiles}
              multiple={false}
              maxCount={1}
              listType="picture"
            >
              <Button type="primary">Upload Profile Image</Button>
            </Upload>
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"username"}
            label={"ชื่อผู้ใช้"}
            rules={[{ required: true, message: "กรุณากรอก Username" }]}
          >
            <Input placeholder="input text" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"password"}
            label={"รหัสผ่าน"}
            rules={[{ required: true, message: "กรุณากรอก Password" }]}
          >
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
                  const password = addUserForm.getFieldValue("password");
                  // console.log(password, value);
                  if (password !== value) {
                    return Promise.reject(new Error("รหัสผ่านไม่ถูกต้อง"));
                  } else {
                    return Promise.resolve();
                  }
                },
              }),
            ]}
          >
            <Input.Password placeholder="input text" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>
            ข้อมูลส่วนตัว
          </Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"firstName"}
            label={"ชื่อ"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <Input placeholder="โปรดระบุ" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"lastName"}
            label={"นามสกุล"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <Input placeholder="โปรดระบุ" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"nickname"}
            label={"ชื่อเล่น"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <Input placeholder="โปรดระบุ" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"idCardCode"}
            label={"รหัสบัตรประชาชน"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <Input maxLength={13} placeholder="โปรดระบุตัวเลข 13 หลัก" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>
            ข้อมูลการติดต่อ
          </Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"email"} label={"อีเมล"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"facebook"} label={"Facebook"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"lineId"} label={"LINE ID"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item
            name={"address"}
            label={"ที่อยู่"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <TextArea maxLength={255} showCount placeholder="โปรดระบุ " />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"liveWith"} label={"อาศัยอยู่กับครอบครัว"}>
            <Select
              placeholder={"เลือก"}
              options={[
                { value: "อาศัยกับครอบครัว" },
                { value: "บ้านตัวเอง" },
                { value: "บ้านที่เช่า" },
                { value: "หอพัก" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"homeNumber"} label={"เบอร์บ้าน"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"telephoneNumber"} label={"เบอร์โทรศัพท์"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"dateOfBirth"} label={"วันเกิด"}>
            <DatePicker format={"DD/MM/YYYY"} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"height"} label={"ส่วนสูง"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"weight"} label={"น้ำหนัก"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"militaryCondition"} label={"สภาพทางทหาร"}>
            <Select
              placeholder={"เลือก"}
              options={[
                { value: "ได้รับการยกเว้น" },
                { value: "ปลดเป็นทหารกองหนุน" },
                { value: "ยังไม่ได้รับการเกณฑ์" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"status"} label={"สถานภาพ"}>
            <Select
              placeholder={"เลือก"}
              options={[
                { value: "โสด" },
                { value: "แต่งงาน" },
                { value: "หม้าย" },
                { value: "แยกกัน" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"congenitalDisease"} label={"โรคประจำตัว"}>
            <Select
              placeholder={"เลือก"}
              options={[{ value: "ไม่มี" }, { value: "มี" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"smoking"} label={"สูบบุหรี่"}>
            <Select
              placeholder={"เลือก"}
              options={[{ value: "ไม่สูบ" }, { value: "สูบ" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"drinkAlcohol"} label={"ดื่มเหล้า"}>
            <Select
              placeholder={"เลือก"}
              options={[{ value: "ไม่ดื่ม" }, { value: "ดื่ม" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"monthlyExpenses"} label={"ค่าใช้จ่ายรายเดือน"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>
            ประวัติครอบครัว
          </Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherName"} label={"ชื่อ-บิดา"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherAge"} label={"อายุ-บิดา"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherWork"} label={"อาชีพ-บิดา"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherName"} label={"ชื่อ-มารดา"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherAge"} label={"อายุ-มารดา"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherWork"} label={"อาชีพ-มารดา"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"boyfriendOrGirlfriend"} label={"ชื่อแฟน"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"bogWorkplace"} label={"สถานที่ทำงาน"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"bogPosition"} label={"ตำแหน่ง"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"child"} label={"จำนวนบุตร"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"applicantIsSiblings"}
            label={"พี่น้องของผู้สมัคร รวมผู้สมัคร"}
          >
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"man"} label={"พี่น้องผู้ชาย"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"female"} label={"พี่น้องผู้หญิง"}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>
            ประวัติการศึกษา
          </Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"seniorHighSchool"}
            label={"ชื่อสถานศึกษาระดับการศึกษา มัธยม/สาขาวิชา"}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"vocationalCertificate"}
            label={"ชื่อสถานศึกษาระดับการศึกษา ปวช/สาขาวิชา"}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"highVocationalCertificate"}
            label={"ชื่อสถานศึกษาระดับการศึกษา ปวส/สาขาวิชา"}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"bachelorDegree"}
            label={"ชื่อสถานศึกษาระดับการศึกษา ป.ตรี/สาขาวิชา"}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"nameJobApplicationPhoto"} label={"ชื่อรูปสมัครงาน"}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"accountStatus"}
            label={"สถานะบัญชี"}
            rules={[{ required: true, message: "โปรดระบุ" }]}
          >
            <Select
              defaultValue={"Active"}
              value={"Active"}
              options={[
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "In-Active" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item name={"workBefore"} label={"รายละเอียดงานที่ผ่านมา"}>
            <TextArea maxLength={255} showCount />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item name={"talent"} label={"ความสามาถพิเศษ"}>
            <TextArea maxLength={255} showCount />
          </Form.Item>
        </Col>
      </Row>
      <div className="flex justify-end gap-4">
        <Button href="/page/users-management/users">ยกเลิก</Button>

        <Button type="primary" htmlType="submit">
          บันทึก
        </Button>
      </div>
    </Form>
    // </Modal>
  );
};
export default UserCreateForm;
