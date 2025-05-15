import { Button, Form, FormInstance, Upload, UploadFile } from "antd";
import { RcFile } from "antd/es/upload";
import React from "react";

export interface porps {
  handleChangeImageFiles: (fielslist: any) => void;
  beforUploadImageFiles: (value: RcFile) => void;
  form: FormInstance;
  imageFilesCar: UploadFile[];
  onfinish: (values: any) => void;
}

const ActionImages: React.FC<porps> = ({
  handleChangeImageFiles,
  beforUploadImageFiles,
  form,
  imageFilesCar,
  onfinish,
}): React.ReactElement => {
  return (
    <>
      <div className="p-4">
        <Form
          name="upload-Images"
          form={form}
          onFinish={onfinish}
          layout="vertical"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Form.Item
              label="รูปภาพ"
              name="image"
              className="col-span-1 sm:col-span-2"
            >
              <Upload
                accept="image/png, image/jpeg"
                fileList={imageFilesCar}
                onChange={handleChangeImageFiles}
                beforeUpload={beforUploadImageFiles}
                multiple
                maxCount={3}
                listType="picture"
              >
                <Button type="primary">Upload Image</Button>
              </Upload>
            </Form.Item>
          </div>
          <div className="flex justify-end mt-4">
            <Button type="primary" htmlType="submit">
              ยืนยัน
            </Button>
          </div>
        </Form>
      </div>
    </>
  );
};

export default ActionImages;
