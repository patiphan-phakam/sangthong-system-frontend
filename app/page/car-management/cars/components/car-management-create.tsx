import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Switch,
  Upload,
  UploadProps,
} from "antd";
import React from "react";
import { InForm } from "../common";
import { CarOutlined } from "@ant-design/icons";
import { RcFile, UploadFile } from "antd/es/upload";

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: InForm) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
  handleChangeImageFiles: (fielslist: any) => void;
  beforUploadImageFiles: (value: RcFile) => void;
  imageFiles: UploadFile[];
}

export const CarManagementCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
  handleChangeImageFiles,
  beforUploadImageFiles,
  imageFiles,
}) => {
  return (
    <>
      <div>
        <Button
          type="primary"
          onClick={() => {
            setOpenModalAdd(true);
          }}
        >{tr("เพิ่ม")}</Button>
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {tr("สร้าง")}
          </div>
        }
        open={openModalAdd}
        onCancel={() => {
          setOpenModalAdd(false), formAdd.resetFields();
        }}
        footer={false}
      >
        <Form
          form={formAdd}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitSave}
        >
          <Form.Item label={tr("รูปภาพ")}>
            <Upload
              accept="image/png, image/jpeg"
              fileList={imageFiles}
              onChange={handleChangeImageFiles}
              beforeUpload={beforUploadImageFiles}
              multiple={false}
              maxCount={1}
              listType="picture"
            >
              <Button type="primary">{tr("อัปโหลดรูป")}</Button>
            </Upload>
          </Form.Item>
          <Form.Item name={`carName`} label={tr("ชื่อรถยนต์ :")} required>
            <Input placeholder={tr("กรอก")} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-2">
            <Form.Item name={`carBrand`} label={tr("ยี่ห้อ :")} required>
              <Input placeholder={tr("กรอก")} />
            </Form.Item>
            <Form.Item name={`carModel`} label={tr("รุ่นที่ผลิต :")} required>
              <Input placeholder={tr("กรอก")} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Form.Item
              name={`carRegistration`}
              label={tr("ป้ายทะเบียน :")}
              required
            >
              <Input placeholder={tr("กรอก")} />
            </Form.Item>
            <Form.Item name={`carMileage`} label={tr("เลขไมล์ :")} required>
              <InputNumber
                className=" w-full"
                formatter={(value) => {
                  if (value === undefined || value === null) return "";
                  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                }}
                parser={(value) => {
                  if (!value) return "";
                  return value.replace(/,/g, "");
                }}
              />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Form.Item name={`carStart`} label={tr("เริ่มใช้งาน :")} required>
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item name={`status`} label={tr("สถานะของรถยนต์ :")}>
              <Switch
                checkedChildren={tr("พร้อมใช้งาน")}
                unCheckedChildren={tr("ไม่พร้อม")}
                defaultChecked={true}
              />
            </Form.Item>
          </div>

          <div className="flex justify-end gap-2">
            <Form.Item>
              <Button
                onClick={() => {
                  setOpenModalAdd(false), formAdd.resetFields();
                }}
                type="primary"
                danger
              >{tr("ยกเลิก")}</Button>
            </Form.Item>
            <Form.Item>
              <Button htmlType="submit" type="primary">{tr("ยืนยัน")}</Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
