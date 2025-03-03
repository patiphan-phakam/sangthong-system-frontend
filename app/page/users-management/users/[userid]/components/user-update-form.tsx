import {
  Avatar,
  Button,
  Col,
  ConfigProvider,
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
} from "antd";
import { FormInstance, useForm } from "antd/es/form/Form";
import { ColumnType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { ITUsersForm } from "../../common";
import { RcFile, UploadChangeParam, UploadProps } from "antd/es/upload";
const { TextArea } = Input;
export interface prop {
  profileImage?: any;
  updateUserForm: FormInstance<ITUsersForm>;
  onUpdateUser: (createForm: ITUsersForm, imageFiles: UploadFile[]) => void;
  resetPasswordForm: FormInstance<{ password: string }>;
  onResetPassword: (form: { password: string }) => void;
  resetPasswordStatus: boolean;
  setResetPasswordStatus: (status: boolean) => void;
}
const UserUpdateForm: React.FC<prop> = ({
  profileImage,
  updateUserForm,
  onUpdateUser,
  resetPasswordForm,
  onResetPassword,
  resetPasswordStatus,
  setResetPasswordStatus,
}) => {
  const [editStatus, setEditStatus] = useState<boolean>(false);
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);

  useEffect(() => {
    setImageFiles([]);
    setEditStatus(false);
  }, [profileImage]);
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
    <>
      <ConfigProvider
        theme={{
          token: {
            colorBgContainerDisabled: "#fff",
            colorTextDisabled: "rgba(0, 0, 0, 0.88)",
          },
          components: { Input: { colorBgContainerDisabled: "#fff" } },
        }}
      >
        <Form
          disabled={!editStatus}
          layout="vertical"
          size="small"
          form={updateUserForm}
          onFinish={(data) => onUpdateUser(data, imageFiles)}
        >
          <Row gutter={[20, 0]}>
            <Col span={24} md={24} className=" flex ml-5 mb-5 space-x-4">
              <div>
                <Avatar
                  size={120}
                  src={profileImage ? URL.createObjectURL(profileImage) : ""}
                />
              </div>
              <Form.Item
                label={"รูปภาพพนักงาน"}
                rules={[{ required: true, message: "กรุณากรอก Username" }]}
                hidden={!editStatus}
              >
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
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder="input text"
                />
              </Form.Item>
            </Col>
            <Col span={24} md={16}>
              <Form.Item label={" "}>
                <Button
                  type="primary"
                  disabled={false}
                  onClick={() => setResetPasswordStatus(true)}
                >
                  Reset Password
                </Button>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"firstName"}
                label={"ชื่อ"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder="โปรดระบุ"
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"lastName"}
                label={"นามสกุล"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder="โปรดระบุ"
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"nickname"}
                label={"ชื่อเล่น"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder="โปรดระบุ"
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"idCardCode"}
                label={"รหัสบัตรประชาชน"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  maxLength={13}
                  placeholder="โปรดระบุตัวเลข 13 หลัก"
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"email"} label={"อีเมล"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"facebook"} label={"Facebook"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"lineId"} label={"Line Id"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={24}>
              <Form.Item
                name={"address"}
                label={"ที่อยู่"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <TextArea
                  maxLength={255}
                  showCount
                  disabled={!editStatus}
                  className=" disabled:text-black disabled:bg-white"
                  placeholder="โปรดระบุ "
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"liveWith"} label={"อาศัยอยู่กับครอบครัว"}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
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
                <DatePicker
                  className="w-full disabled:text-black disabled:bg-white"
                  format={"DD/MM/YYYY"}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"height"} label={"ส่วนสูง"}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"weight"} label={"น้ำหนัก"}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"militaryCondition"} label={"สภาพทางทหาร"}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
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
                  className=" disabled:text-black disabled:bg-white"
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
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={"เลือก"}
                  options={[{ value: "ไม่มี" }, { value: "มี" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"smoking"} label={"สูบบุหรี่"}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={"เลือก"}
                  options={[{ value: "ไม่สูบ" }, { value: "สูบ" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"drinkAlcohol"} label={"ดื่มเหล้า"}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={"เลือก"}
                  options={[{ value: "ไม่ดื่ม" }, { value: "ดื่ม" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"monthlyExpenses"} label={"ค่าใช้จ่ายรายเดือน"}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherName"} label={"ชื่อ-บิดา"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherAge"} label={"อายุ-บิดา"}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherWork"} label={"อาชีพ-บิดา"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherName"} label={"ชื่อ-มารดา"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherAge"} label={"อายุ-มารดา"}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherWork"} label={"อาชีพ-มารดา"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"boyfriendOrGirlfriend"} label={"ชื่อแฟน"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"bogWorkplace"} label={"สถานที่ทำงาน"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"bogPosition"} label={"ตำแหน่ง"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"child"} label={"จำนวนบุตร"}>
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"applicantIsSiblings"}
                label={"พี่น้องของผู้สมัคร รวมผู้สมัคร"}
              >
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"man"} label={"พี่น้องผู้ชาย"}>
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"female"} label={"พี่น้องผู้หญิง"}>
                <InputNumber className=" text-black bg-white w-full" min={0} />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"seniorHighSchool"}
                label={"ชื่อสถานศึกษาระดับการศึกษา มัธยม/สาขาวิชา"}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"vocationalCertificate"}
                label={"ชื่อสถานศึกษาระดับการศึกษา ปวช/สาขาวิชา"}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"highVocationalCertificate"}
                label={"ชื่อสถานศึกษาระดับการศึกษา ปวส/สาขาวิชา"}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"bachelorDegree"}
                label={"ชื่อสถานศึกษาระดับการศึกษา ป.ตรี/สาขาวิชา"}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"nameJobApplicationPhoto"}
                label={"ชื่อรูปสมัครงาน"}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"accountStatus"}
                label={"สถานะบัญชี"}
                rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <Select
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "In-Active" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={24}>
              <Form.Item
                name={"workBefore"}
                label={"รายละเอียดงานที่ผ่านมา"}
                // rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <TextArea
                  maxLength={255}
                  showCount
                  disabled={!editStatus}
                  className=" disabled:text-black disabled:bg-white"
                  // placeholder="โปรดระบุ "
                />
              </Form.Item>
            </Col>
            <Col span={24} md={24}>
              <Form.Item
                name={"talent"}
                label={"ความสามาถพิเศษ"}
                // rules={[{ required: true, message: "โปรดระบุ" }]}
              >
                <TextArea
                  maxLength={255}
                  showCount
                  disabled={!editStatus}
                  className=" disabled:text-black disabled:bg-white"
                  // placeholder="โปรดระบุ "
                />
              </Form.Item>
            </Col>
          </Row>
          {editStatus ? (
            <div className="flex justify-end gap-4">
              <Button onClick={() => setEditStatus(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit">
                Save
              </Button>
            </div>
          ) : (
            ""
          )}
        </Form>
      </ConfigProvider>
      {!editStatus ? (
        <div className="flex justify-end gap-4">
          <Button
            size="small"
            type="primary"
            onClick={() => setEditStatus(true)}
          >
            Edit
          </Button>
        </div>
      ) : (
        ""
      )}
      <Modal
        open={resetPasswordStatus}
        title="Reset Password"
        onCancel={() => setResetPasswordStatus(false)}
        footer={[]}
      >
        <Form
          form={resetPasswordForm}
          onFinish={onResetPassword}
          labelCol={{ sm: 6 }}
        >
          <Form.Item
            name={"password"}
            label={"รหัสผ่าน"}
            rules={[{ required: true, message: "กรุณากรอก Password" }]}
          >
            <Input.Password placeholder="input text" />
          </Form.Item>
          <Form.Item
            name={"confirmPassword"}
            label={"ยืนยันรหัสผ่าน"}
            rules={[
              { required: true, message: "กรุณากรอก Password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const password = resetPasswordForm.getFieldValue("password");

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
          <div className=" flex justify-end space-x-4">
            <Button onClick={() => setResetPasswordStatus(false)}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              Confirm
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};
export default UserUpdateForm;
