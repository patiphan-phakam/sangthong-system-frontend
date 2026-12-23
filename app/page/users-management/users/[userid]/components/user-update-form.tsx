import { tr } from "@/app/lib/pif/i18n";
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
  Image,
} from "antd";
import { FormInstance, useForm } from "antd/es/form/Form";
import { ColumnType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { ITUsersForm } from "../../common";
import { RcFile, UploadChangeParam, UploadProps } from "antd/es/upload";
import { useParams } from "next/navigation";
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

  const params = useParams<{
    userid: string;
  }>();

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
      message.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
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
                <Image
                  width={124}
                  src={
                    profileImage && params?.userid
                      ? `${process.env.BACKEND_URL}/api/user/upload-image/${params?.userid}`
                      : "error"
                  }
                  preview={false}
                  fallback="data:image/png;base64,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"
                />
              </div>
              <Form.Item
                label={tr("รูปภาพพนักงาน")}
                rules={[{ required: true, message: tr("กรุณากรอก Username") }]}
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
                label={tr("ชื่อผู้ใช้")}
                rules={[{ required: true, message: tr("กรุณากรอก Username") }]}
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
                label={tr("ชื่อ")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("โปรดระบุ")}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"lastName"}
                label={tr("นามสกุล")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("โปรดระบุ")}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"nickname"}
                label={tr("ชื่อเล่น")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("โปรดระบุ")}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"idCardCode"}
                label={tr("รหัสบัตรประชาชน")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
              >
                <Input
                  className=" disabled:text-black disabled:bg-white"
                  maxLength={13}
                  placeholder={tr("โปรดระบุตัวเลข 13 หลัก")}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"email"} label={tr("อีเมล")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"facebook"} label={"Facebook"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"lineId"} label={"LINE ID"}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"workStartDate"} label={tr("วันที่เริ่มงาน")}>
                <DatePicker className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={24}>
              <Form.Item
                name={"address"}
                label={tr("ที่อยู่")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
              >
                <TextArea
                  maxLength={255}
                  showCount
                  disabled={!editStatus}
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("โปรดระบุ ")}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"liveWith"} label={tr("อาศัยอยู่กับครอบครัว")}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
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
                <DatePicker
                  className="w-full disabled:text-black disabled:bg-white"
                  format={"DD/MM/YYYY"}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"height"} label={tr("ส่วนสูง")}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"weight"} label={tr("น้ำหนัก")}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"militaryCondition"} label={tr("สภาพทางทหาร")}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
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
              <Form.Item name={"congenitalDisease"} label={tr("โรคประจำตัว")}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("เลือก")}
                  options={[{ value: "ไม่มี" }, { value: "มี" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"smoking"} label={tr("สูบบุหรี่")}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("เลือก")}
                  options={[{ value: "ไม่สูบ" }, { value: "สูบ" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"drinkAlcohol"} label={tr("ดื่มเหล้า")}>
                <Select
                  className=" disabled:text-black disabled:bg-white"
                  placeholder={tr("เลือก")}
                  options={[{ value: "ไม่ดื่ม" }, { value: "ดื่ม" }]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"monthlyExpenses"} label={tr("ค่าใช้จ่ายรายเดือน")}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherName"} label={tr("ชื่อ-บิดา")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherAge"} label={tr("อายุ-บิดา")}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"fatherWork"} label={tr("อาชีพ-บิดา")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherName"} label={tr("ชื่อ-มารดา")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherAge"} label={tr("อายุ-มารดา")}>
                <InputNumber
                  className=" w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"motherWork"} label={tr("อาชีพ-มารดา")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"boyfriendOrGirlfriend"} label={tr("ชื่อแฟน")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"bogWorkplace"} label={tr("สถานที่ทำงาน")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"bogPosition"} label={tr("ตำแหน่ง")}>
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"child"} label={tr("จำนวนบุตร")}>
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"applicantIsSiblings"}
                label={tr("พี่น้องของผู้สมัคร รวมผู้สมัคร")}
              >
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"man"} label={tr("พี่น้องผู้ชาย")}>
                <InputNumber
                  className="w-full disabled:text-black disabled:bg-white"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item name={"female"} label={tr("พี่น้องผู้หญิง")}>
                <InputNumber className=" text-black bg-white w-full" min={0} />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"seniorHighSchool"}
                label={tr("ชื่อสถานศึกษาระดับการศึกษา มัธยม/สาขาวิชา")}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"vocationalCertificate"}
                label={tr("ชื่อสถานศึกษาระดับการศึกษา ปวช/สาขาวิชา")}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"highVocationalCertificate"}
                label={tr("ชื่อสถานศึกษาระดับการศึกษา ปวส/สาขาวิชา")}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"bachelorDegree"}
                label={tr("ชื่อสถานศึกษาระดับการศึกษา ป.ตรี/สาขาวิชา")}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"nameJobApplicationPhoto"}
                label={tr("ชื่อรูปสมัครงาน")}
              >
                <Input className=" disabled:text-black disabled:bg-white" />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                name={"accountStatus"}
                label={tr("สถานะบัญชี")}
                rules={[{ required: true, message: tr("โปรดระบุ") }]}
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
                label={tr("รายละเอียดงานที่ผ่านมา")}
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
                label={tr("ความสามาถพิเศษ")}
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
              <Button onClick={() => setEditStatus(false)}>{tr("ยกเลิก")}</Button>
              <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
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
            {tr("แก้ไข")}
          </Button>
        </div>
      ) : (
        ""
      )}
      <Modal
        open={resetPasswordStatus}
        title={tr("รีเซ็ตรหัสผ่าน")}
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
            label={tr("รหัสผ่าน")}
            rules={[{ required: true, message: tr("กรุณากรอก Password") }]}
          >
            <Input.Password placeholder="input text" />
          </Form.Item>
          <Form.Item
            name={"confirmPassword"}
            label={tr("ยืนยันรหัสผ่าน")}
            rules={[
              { required: true, message: tr("กรุณากรอก Password") },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const password = resetPasswordForm.getFieldValue("password");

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
          <div className=" flex justify-end space-x-4">
            <Button onClick={() => setResetPasswordStatus(false)}>{tr("ยกเลิก")}</Button>
            <Button type="primary" htmlType="submit">
              {tr("ยืนยัน")}
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};
export default UserUpdateForm;
