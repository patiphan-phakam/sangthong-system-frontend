import {
  Button,
  Card,
  Form,
  FormInstance,
  InputNumber,
  Table,
  Tag,
  Image,
  Upload,
} from "antd";
import React from "react";
import { TDetailCarRefuel } from "../../../common";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";
import { RcFile, UploadFile } from "antd/es/upload";
import { blankImage } from "@/utils/default";

export interface props {
  handleChangeRefuelImageFiles: (fielslist: any) => void;
  beforUploadRefuelImageFiles: (value: RcFile) => void;
  imageFilesRefuel: UploadFile[];
  data: TDetailCarRefuel[];
  refuelForm: FormInstance;
  onChangeRefuel: (values: any) => void;
}

const DetailCarRefuel: React.FC<props> = ({
  handleChangeRefuelImageFiles,
  beforUploadRefuelImageFiles,
  imageFilesRefuel,
  data,
  refuelForm,
  onChangeRefuel,
}): React.ReactElement => {
  return (
    <>
      <div className=" text-[15px] font-bold">{`ข้อมูลการเติมน้ำมัน`}</div>
      <Form form={refuelForm} onFinish={onChangeRefuel} layout="vertical">
        <div className=" grid md:grid-cols-4 sm:grid-cols-1 xs:grid-cols-1 md:gap-10">
          <div>
            <Form.Item
              name={"price"}
              label={"ราคาน้ำมัน"}
              labelCol={{ xs: 8, md: 10 }}
            >
              <InputNumber
                min={0}
                placeholder="กรุณากรอกราคา"
                className=" w-full"
                formatter={(value) =>
                  `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                }
                parser={(value: string | undefined) =>
                  value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                }
              />
            </Form.Item>
          </div>
          <div>
            <Form.Item
              label="รูปภาพ"
              // name="image"
              className="col-span-1 sm:col-span-2"
              // rules={[
              //   {
              //     validator: async (_, value) => {
              //       console.log(imageFilesRefuel);
              //       if (!imageFilesRefuel.length) {
              //         throw new Error("กรุณาเลือก");
              //       }
              //     },
              //   },
              // ]}
            >
              <div className="  mb-2 space-x-2">
                <Upload
                  accept="image/png, image/jpeg"
                  fileList={imageFilesRefuel}
                  onChange={handleChangeRefuelImageFiles}
                  beforeUpload={beforUploadRefuelImageFiles}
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
                  fileList={imageFilesRefuel}
                  // onPreview={handlePreview}
                  onChange={handleChangeRefuelImageFiles}
                  beforeUpload={beforUploadRefuelImageFiles}
                  multiple={false}
                  maxCount={1}
                  capture="environment" // Enables camera for image capture
                  listType="picture"
                >
                  {/* {imageFilesRefuel.length >= 6 ? null : cameraButton} */}
                  <Button type="primary" className=" w-20">
                    ถ่ายรูป
                  </Button>
                </Upload>
              </div>
            </Form.Item>
            {imageFilesRefuel.length > 0 &&
              imageFilesRefuel.map(() => <div></div>)}
          </div>
          <div>
            <Button type="primary" htmlType="submit">
              อัพเดท
            </Button>
          </div>
        </div>
      </Form>
      <div className="p-4">
        <Table scroll={{ x: "max-content" }}
          columns={[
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
                      ? `${process.env.BACKEND_URL}/api/public/driver/refuel/${value}`
                      : "error"
                  }
                  fallback={blankImage}
                />
              ),
            },
            {
              key: "updatedAt",
              dataIndex: "updatedAt",
              title: "เวลา",
              render: (value) => formatDateTimeTh(value),
            },
            {
              key: "lastMiles",
              dataIndex: "lastMiles",
              title: "เลขไมค์",
              align: "right",
              render: (value) => formatNumberWithCommas(value),
            },
            {
              key: "price",
              dataIndex: "price",
              title: "ราคาน้ำมัน (บาท)",
              align: "right",
              render: (value) => formatNumberWithCommas(value),
            },
          ]}
          dataSource={data}
        />
      </div>
    </>
  );
};

export default DetailCarRefuel;
