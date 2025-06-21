"use client";
import {
  Button,
  Card,
  Divider,
  Form,
  InputNumber,
  message,
  Modal,
  UploadFile,
  UploadProps,
} from "antd";
import React, { useEffect, useState } from "react";
import FormTranspotBill from "./components/form-transpot-bill";
import { useParams } from "next/navigation";
import DetailBill from "./components/detail-bill";
import ActionImages from "./components/action-images";
import { RcFile } from "antd/es/upload";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DriverServices from "./services/index.service";
import { useSession } from "next-auth/react";
import { ExclamationCircleFilled } from "@ant-design/icons";
import DetailCar from "./components/detail-car";
import CarManagementService from "@/app/page/car-management/cars/services";
import { TDriver } from "../../common";

export default function CheckTranspot() {
  const { data: session } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const driverServices = DriverServices(useAxiosAuth);
  const carServices = CarManagementService(useAxiosAuth);
  const [form] = Form.useForm();
  const [driverForm] = Form.useForm();
  const [imageFilesCar, setImageFilesCar] = useState<UploadFile[]>([]);
  const [driverCarImageList, setDriverCarImageList] = useState<any[]>([]);
  const [messageApi, contextHolder] = message.useMessage();
  const params = useParams<{
    transpotid: string;
  }>();

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<TDriver | undefined>(undefined);

  useEffect(() => {
    if (loading) fectData();
  }, [loading]);

  const fectData = async () => {
    const data = await driverServices.findByTrid(params.transpotid);
    if (data) {
      const carImages = await driverServices.getDriverCarImages(data.driverId);
      driverForm.setFieldValue("lastMiles", data.lastMiles);
      setDriverCarImageList(carImages);
    }
    setData(data);
    setLoading(false);
  };

  const updateStatus = async (type: string) => {
    if (data) {
      const driverUpdateStatus = await driverServices.update(data.driverId, {
        status: type,
      });
      if (driverUpdateStatus) {
        const log = {
          driId: driverUpdateStatus?.driverId,
          action: driverUpdateStatus?.status,
          storeName: driverUpdateStatus?.name,
          userId: session?.user.userId,
          username: session?.user.username,
        };
        const resLogs = await driverServices.createLog(log);
        if (resLogs) {
          messageApi.success(`Update Status Success`);
        }
      }
    }

    setLoading(true);
  };

  const handleChangeImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    if (newFile.length > 0) {
      return setImageFilesCar([newFile[newFile.length - 1]]);
    }
    {
      return setImageFilesCar([]);
    }
  };

  const beforUploadImageFiles = (file: RcFile) => {
    if (
      imageFilesCar.find(
        (imageFile: UploadFile) => imageFile.name === file.name
      )
    ) {
      messageApi.warning(`ชื่อไฟล์ ${file.name} ซ้ำ`);
      return false;
    }
    return false;
  };

  const onfinish = async (value: any) => {
    if (imageFilesCar.length === 0) {
      messageApi.error(`กรุณาเลือกรูป`);
    }
    if (data) {
      let formData: any = new FormData();
      imageFilesCar.map(async (file, index) => {
        formData.append("file", file.originFileObj);
      });

      formData.append("remark", value.remark);
      const res = await driverServices.uploadDriverImages(
        data.driverId,
        formData
      );
      if (res.data) {
        setLoading(true);
        messageApi.success(`อัพเดทแล้ว`);
      } else {
        messageApi.error(`ผิดพลาด`);
      }
    }
    form.resetFields(["image", "remark"]);
    setImageFilesCar([]);
  };

  function onDeleteDriverCarImage(driverCarImageId: string): void {
    if (data)
      Modal.confirm({
        title: "แน่ใจแล้วใช่ไหม ?",
        icon: <ExclamationCircleFilled />,
        content: "ยืนยันการลบ",
        okText: "ยืนยัน",
        cancelText: "ยกเลิก",
        async onOk() {
          const res = await driverServices.deleteDriverCarImage(
            driverCarImageId
          );
          if (res) {
            const carImages = await driverServices.getDriverCarImages(
              data.driverId
            );

            setDriverCarImageList(carImages);
          }
        },
        onCancel() {},
      });
  }

  async function onChangeLastMiles(value: {
    lastMiles: number;
  }): Promise<void> {
    if (data) {
      const resUpdated = await driverServices.update(data.driverId, {
        lastMiles: value.lastMiles,
      });

      if (resUpdated && data.carId) {
        await carServices.update(data.carId, {
          carMileage: value.lastMiles,
        });
        fectData();
      }
    }
  }

  return (
    <div>
      {contextHolder}
      <Card styles={{ body: { padding: 2 } }} className="w-full">
        <div className="mb-2">{data && <DetailBill data={data} />}</div>
        {data && (
          <div className="mb-2">
            <DetailCar data={data} />
          </div>
        )}

        {data && (
          <div>
            <FormTranspotBill
              updateStatus={updateStatus}
              trid={params.transpotid}
              data={data}
            />
          </div>
        )}
        <div className="ml-6 ">
          <Form
            form={driverForm}
            name="mile-limit"
            onFinish={onChangeLastMiles}
            layout="inline"
          >
            <Form.Item name={"lastMiles"} label={"เลขไมค์"}>
              <InputNumber
                min={0}
                style={{ width: "200px" }}
                formatter={(value) =>
                  `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                }
                parser={(value: string | undefined) =>
                  value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                }
              />
            </Form.Item>
            <Button type="primary" htmlType="submit">
              อัพเดท
            </Button>
          </Form>
          <Divider />
          <div className=" text-lg font-bold">{`Action`}</div>
          <ActionImages
            driverCarImageList={driverCarImageList}
            handleChangeImageFiles={handleChangeImageFiles}
            beforUploadImageFiles={beforUploadImageFiles}
            form={form}
            imageFilesCar={imageFilesCar}
            onfinish={onfinish}
            onDeleteDriverCarImage={onDeleteDriverCarImage}
          />
        </div>
      </Card>
    </div>
  );
}
