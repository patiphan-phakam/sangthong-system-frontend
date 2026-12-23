import { tr } from "@/app/lib/pif/i18n";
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
      message.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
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
          <Form.Item label={tr("รูปภาพพนักงาน")}>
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
            label={tr("ชื่อผู้ใช้")}
            rules={[{ required: true, message: tr("กรุณากรอก Username") }]}
          >
            <Input placeholder="input text" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"password"}
            label={tr("รหัสผ่าน")}
            rules={[{ required: true, message: tr("กรุณากรอก Password") }]}
          >
            <Input.Password placeholder="input text" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"confirmPassword"}
            label={tr("ยืนยันรหัสผ่าน")}
            rules={[
              { required: true, message: tr("กรุณากรอก Password") },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const password = addUserForm.getFieldValue("password");
                  // console.log(password, value);
                  if (password !== value) {
                    return Promise.reject(new Error(tr("รหัสผ่านไม่ถูกต้อง")));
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
          <Divider orientation="left" orientationMargin={0}>{tr("ข้อมูลส่วนตัว")}</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"firstName"}
            label={tr("ชื่อ")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
          >
            <Input placeholder={tr("โปรดระบุ")} />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"lastName"}
            label={tr("นามสกุล")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
          >
            <Input placeholder={tr("โปรดระบุ")} />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"nickname"}
            label={tr("ชื่อเล่น")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
          >
            <Input placeholder={tr("โปรดระบุ")} />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"idCardCode"}
            label={tr("รหัสบัตรประชาชน")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
          >
            <Input maxLength={13} placeholder={tr("โปรดระบุตัวเลข 13 หลัก")} />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>{tr("ข้อมูลการติดต่อ")}</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"email"} label={tr("อีเมล")}>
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
            label={tr("ที่อยู่")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
          >
            <TextArea maxLength={255} showCount placeholder={tr("โปรดระบุ ")} />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"liveWith"} label={tr("อาศัยอยู่กับครอบครัว")}>
            <Select
              placeholder={tr("เลือก")}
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
          <Form.Item name={"homeNumber"} label={tr("เบอร์บ้าน")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"telephoneNumber"} label={tr("เบอร์โทรศัพท์")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"dateOfBirth"} label={tr("วันเกิด")}>
            <DatePicker format={"DD/MM/YYYY"} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"height"} label={tr("ส่วนสูง")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"weight"} label={tr("น้ำหนัก")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"militaryCondition"} label={tr("สภาพทางทหาร")}>
            <Select
              placeholder={tr("เลือก")}
              options={[
                { value: "ได้รับการยกเว้น" },
                { value: "ปลดเป็นทหารกองหนุน" },
                { value: "ยังไม่ได้รับการเกณฑ์" },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"status"} label={tr("สถานภาพ")}>
            <Select
              placeholder={tr("เลือก")}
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
          <Form.Item name={"congenitalDisease"} label={tr("โรคประจำตัว")}>
            <Select
              placeholder={tr("เลือก")}
              options={[{ value: "ไม่มี" }, { value: "มี" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"smoking"} label={tr("สูบบุหรี่")}>
            <Select
              placeholder={tr("เลือก")}
              options={[{ value: "ไม่สูบ" }, { value: "สูบ" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"drinkAlcohol"} label={tr("ดื่มเหล้า")}>
            <Select
              placeholder={tr("เลือก")}
              options={[{ value: "ไม่ดื่ม" }, { value: "ดื่ม" }]}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"monthlyExpenses"} label={tr("ค่าใช้จ่ายรายเดือน")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>{tr("ประวัติครอบครัว")}</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherName"} label={tr("ชื่อ-บิดา")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherAge"} label={tr("อายุ-บิดา")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"fatherWork"} label={tr("อาชีพ-บิดา")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherName"} label={tr("ชื่อ-มารดา")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherAge"} label={tr("อายุ-มารดา")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"motherWork"} label={tr("อาชีพ-มารดา")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"boyfriendOrGirlfriend"} label={tr("ชื่อแฟน")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"bogWorkplace"} label={tr("สถานที่ทำงาน")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"bogPosition"} label={tr("ตำแหน่ง")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"child"} label={tr("จำนวนบุตร")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"applicantIsSiblings"}
            label={tr("พี่น้องของผู้สมัคร รวมผู้สมัคร")}
          >
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"man"} label={tr("พี่น้องผู้ชาย")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"female"} label={tr("พี่น้องผู้หญิง")}>
            <InputNumber min={0} className=" w-full" />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Divider orientation="left" orientationMargin={0}>{tr("ประวัติการศึกษา")}</Divider>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"seniorHighSchool"}
            label={tr("ชื่อสถานศึกษาระดับการศึกษา มัธยม/สาขาวิชา")}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"vocationalCertificate"}
            label={tr("ชื่อสถานศึกษาระดับการศึกษา ปวช/สาขาวิชา")}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"highVocationalCertificate"}
            label={tr("ชื่อสถานศึกษาระดับการศึกษา ปวส/สาขาวิชา")}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"bachelorDegree"}
            label={tr("ชื่อสถานศึกษาระดับการศึกษา ป.ตรี/สาขาวิชา")}
          >
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item name={"nameJobApplicationPhoto"} label={tr("ชื่อรูปสมัครงาน")}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24} md={8}>
          <Form.Item
            name={"accountStatus"}
            label={tr("สถานะบัญชี")}
            rules={[{ required: true, message: tr("โปรดระบุ") }]}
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
          <Form.Item name={"workBefore"} label={tr("รายละเอียดงานที่ผ่านมา")}>
            <TextArea maxLength={255} showCount />
          </Form.Item>
        </Col>
        <Col span={24} md={24}>
          <Form.Item name={"talent"} label={tr("ความสามาถพิเศษ")}>
            <TextArea maxLength={255} showCount />
          </Form.Item>
        </Col>
      </Row>
      <div className="flex justify-end gap-4">
        <Button href="/page/users-management/users">{tr("ยกเลิก")}</Button>

        <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
      </div>
    </Form>
    // </Modal>
  );
};
export default UserCreateForm;
