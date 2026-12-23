import { formatDateTime } from "@/utils";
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
  Table,
  TableColumnsType,
  ConfigProvider,
} from "antd";
import { RcFile, UploadProps } from "antd/es/upload";
import dayjs from "dayjs";
import React, { useState } from "react";

export interface porps {
  handleChangeImageFiles: (fielslist: any) => void;
  beforUploadImageFiles: (value: RcFile) => void;
  imageFilesCar: UploadFile[];
  driverCarImageList: any[];
  form: FormInstance;

  onfinish: (values: any) => void;
  onDeleteDriverCarImage: (driverCarImageId: string) => void;
}

const ActionImages: React.FC<porps> = ({
  handleChangeImageFiles,
  beforUploadImageFiles,
  imageFilesCar,
  driverCarImageList,
  form,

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

  const actionColumns: TableColumnsType<any> = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      align: "center",
      width: "100px",
      render: (value, record, index) => index + 1,
    },
    {
      title: "เวลา",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "200px",
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
      defaultSortOrder: "descend", // Set default sort
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "รูปภาพ",
      dataIndex: "image",
      key: "image",
      width: "200px",
      render: (value: string) => (
        <Image
          style={{ height: 50 }}
          src={
            value
              ? `${process.env.BACKEND_URL}/api/public/driver/car/${value}`
              : "error"
          }
          fallback={blankImage}
        />
      ),
    },
    {
      title: "หมายเหตุ",
      dataIndex: "remark",
      key: "remark",
    },
    {
      title: "ดำเนินการ",
      dataIndex: "driverCarImageId",
      key: "driverCarImageId",
      width: "150px",
      render: (driverCarImageId) => (
        <Button
          className=" text-right"
          type="primary"
          danger
          onClick={() => onDeleteDriverCarImage(driverCarImageId)}
        >
          ลบ
        </Button>
      ),
    },
  ];
  const validationImage = (rule: any, value: any, callback: any) => {
    console.log(1);
    if (!imageFilesCar) {
      throw new Error("กรุณาเลือกรูป");
    }
  };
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
              <Form.Item
                name={"remark"}
                label={"หมายเหตุ"}
                rules={[{ required: true, message: "กรุณากรอก" }]}
              >
                <Input
                // onChange={}
                />
              </Form.Item>
              <Form.Item
                label="รูปภาพ"
                // name="image"
                className="col-span-1 sm:col-span-2"
                // rules={[
                //   {
                //     validator: async (_, value) => {
                //       console.log(imageFilesCar);
                //       if (!imageFilesCar.length) {
                //         throw new Error("กรุณาเลือก");
                //       }
                //     },
                //   },
                // ]}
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
                    <Button type="primary" className=" w-20">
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
                    <Button type="primary" className=" w-20">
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
        <div className=" text-base font-bold">{`Action Logs`}</div>
        <div className=" w-full gap-1">
          {/* <Divider /> */}
          {driverCarImageList && (
            <ConfigProvider
            // theme={{ components: { Table: { lineHeight: 5 } } }}
            >
              <Table scroll={{ x: "max-content" }}
                key={"id"}
                dataSource={driverCarImageList}
                size="small"
                columns={actionColumns}
              />
            </ConfigProvider>
          )}
        </div>
      </div>
    </>
  );
};

export default ActionImages;
