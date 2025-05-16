import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, FormInstance, GetProp, Upload, UploadFile } from "antd";
import { RcFile, UploadProps } from "antd/es/upload";
import React, { useState } from "react";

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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  type FileType = Parameters<GetProp<UploadProps, "beforeUpload">>[0];
  const getBase64 = (file: FileType): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }

    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };
  const cameraButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>Camera</div>
    </button>
  );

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
              <Upload
                accept="image/*"
                listType="picture-card"
                fileList={imageFilesCar}
                onPreview={handlePreview}
                onChange={handleChangeImageFiles}
                beforeUpload={beforUploadImageFiles}
                multiple={false}
                maxCount={1}
                capture="environment" // Enables camera for image capture
              >
                {imageFilesCar.length >= 6 ? null : cameraButton}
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
