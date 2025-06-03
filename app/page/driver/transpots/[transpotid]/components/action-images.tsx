import { blankImage } from "@/utils/default";
import { PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Form,
  FormInstance,
  GetProp,
  Upload,
  UploadFile,
  Image,
} from "antd";
import { RcFile, UploadProps } from "antd/es/upload";
import React, { useState } from "react";

export interface porps {
  handleChangeImageFiles: (fielslist: any) => void;
  beforUploadImageFiles: (value: RcFile) => void;
  form: FormInstance;
  imageFilesCar: UploadFile[];
  driverCarImageList: any[];
  onfinish: (values: any) => void;
  onDeleteDriverCarImage: (driverCarImageId: string) => void;
}

const ActionImages: React.FC<porps> = ({
  handleChangeImageFiles,
  beforUploadImageFiles,
  form,
  imageFilesCar,
  driverCarImageList,
  onfinish,
  onDeleteDriverCarImage,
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
              <div className="  mb-2">
                <Upload
                  accept="image/png, image/jpeg"
                  fileList={imageFilesCar}
                  onChange={handleChangeImageFiles}
                  beforeUpload={beforUploadImageFiles}
                  multiple
                  maxCount={3}
                  showUploadList={false}
                  // showUploadList={false}
                >
                  <Button type="primary" className=" w-44">
                    เลือกรูป
                  </Button>
                </Upload>
              </div>
              <div className=" block">
                <Upload
                  accept="image/png, image/jpeg"
                  fileList={imageFilesCar}
                  onPreview={handlePreview}
                  onChange={handleChangeImageFiles}
                  beforeUpload={beforUploadImageFiles}
                  multiple={false}
                  maxCount={1}
                  capture="environment" // Enables camera for image capture
                  listType="picture"
                >
                  {/* {imageFilesCar.length >= 6 ? null : cameraButton} */}
                  <Button type="primary" className=" w-44">
                    ถ่ายรูป
                  </Button>
                </Upload>
              </div>
            </Form.Item>
            {imageFilesCar.length > 0 && imageFilesCar.map(() => <div></div>)}
          </div>
          <div className="flex justify-end mt-4">
            <Button type="primary" htmlType="submit">
              ยืนยัน
            </Button>
          </div>
          <div className=" flex gap-2">
            {driverCarImageList &&
              driverCarImageList.map((img: any) => (
                <div key={img.image}>
                  <div className=" h-25 text-center space-y-2">
                    <div>
                      <Image
                        style={{ height: 80 }}
                        src={
                          img.image
                            ? `${process.env.BACKEND_URL}/api/public/driver/car/${img.image}`
                            : "error"
                        }
                        fallback={blankImage}
                      />
                    </div>
                    <Button
                      type="primary"
                      danger
                      onClick={() =>
                        onDeleteDriverCarImage(img.driverCarImageId)
                      }
                    >
                      ลบ
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </Form>
      </div>
    </>
  );
};

export default ActionImages;
