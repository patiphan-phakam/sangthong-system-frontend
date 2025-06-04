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
  Input,
  InputNumber,
  Divider,
  Card,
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
      <div className="p-4 ">
        <Card>
          <Form
            name="upload-Images"
            form={form}
            onFinish={onfinish}
            layout="vertical"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Form.Item name={"remark"} label={"หมายเหตุ"}>
                <Input
                // onChange={}
                />
              </Form.Item>
              <Form.Item
                label="รูปภาพ"
                // name="image"
                className="col-span-1 sm:col-span-2"
              >
                <div className="  mb-2 space-x-2">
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
          </Form>
        </Card>
        <div className=" mt-5">{`Action Log`}</div>
        <div className=" w-full gap-1">
          {/* <Divider /> */}
          {driverCarImageList &&
            driverCarImageList.map((img: any) => (
              <div key={img.image} className=" w-full my-3">
                <div className=" h-25 text-center flex justify-between">
                  <div className=" flex space-x-4">
                    <div className=" w-40">
                      <Image
                        style={{ height: 50 }}
                        src={
                          img.image
                            ? `${process.env.BACKEND_URL}/api/public/driver/car/${img.image}`
                            : "error"
                        }
                        fallback={blankImage}
                      />
                    </div>
                    <div>{img?.remark ? img.remark : ""} </div>
                  </div>
                  <Button
                    className=" text-right"
                    type="primary"
                    danger
                    onClick={() => onDeleteDriverCarImage(img.driverCarImageId)}
                  >
                    ลบ
                  </Button>
                </div>
                <Divider />
              </div>
            ))}
        </div>
      </div>
    </>
  );
};

export default ActionImages;
