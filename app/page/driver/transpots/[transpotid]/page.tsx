"use client";
import { Card, Form, message, UploadFile, UploadProps } from "antd";
import React, { useEffect, useState } from "react";
import FormTranspotBill from "./components/form-transpot-bill";
import { useParams } from "next/navigation";
import DetailBill from "./components/detail-bill";
import ActionImages from "./action-images";
import { RcFile } from "antd/es/upload";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DriverServices from "./services/index.service";
import { useSession } from "next-auth/react";

export default function CheckTranspot() {
  const { data: session } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const driverServices = DriverServices(useAxiosAuth);
  const [form] = Form.useForm();
  const [imageFilesCar, setImageFilesCar] = useState<UploadFile[]>([]);
  const [messageApi, contextHolder] = message.useMessage();
  const params = useParams<{
    transpotid: string;
  }>();

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<any>({});

  useEffect(() => {
    if (loading) fectData();
  }, [loading]);

  const fectData = async () => {
    const data = await driverServices.findByTrid(params.transpotid);
    console.log(data);
    setData(data);
    setLoading(false);
  };

  const updateStatus = async (type: string) => {
    const driverUpdateStatus = await driverServices.update(
      params.transpotid,
      type
    );
    const data = {
      driId: driverUpdateStatus?.data.driverId,
      action: driverUpdateStatus?.data.status,
      storeName: driverUpdateStatus?.data.name,
      userId: session?.user.userId,
      username: session?.user.username,
    };
    if (driverUpdateStatus.status === 200) {
      const driverUpdateStatus = await driverServices.createLog(data);
      if (driverUpdateStatus) {
        messageApi.success(`Update Status Success`);
      }
    }
    setLoading(true);
  };

  const handleChangeImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    return setImageFilesCar(newFile);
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

  console.log(data);

  const onfinish = async (value: any) => {
    if (data) {
      if (imageFilesCar.length > 0) {
        imageFilesCar.map(async (file, index) => {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          await driverServices.uploadDriverImages(data.driverId, formData);
        });
      }
      messageApi.success(`update Success`);
    }
    form.resetFields(["image"]);
    setImageFilesCar([]);
    setLoading(true);
  };

  return (
    <div>
      {contextHolder}
      <Card styles={{ body: { padding: 2 } }} className="w-full">
        <div className="mb-2">
          <DetailBill data={data} />
        </div>
        <div>
          <FormTranspotBill
            updateStatus={updateStatus}
            trid={params.transpotid}
            data={data}
          />
        </div>
        <div className="ml-6 text-lg font-bold">
          <>{`Action`}</>
          <ActionImages
            handleChangeImageFiles={handleChangeImageFiles}
            beforUploadImageFiles={beforUploadImageFiles}
            form={form}
            imageFilesCar={imageFilesCar}
            onfinish={onfinish}
          />
        </div>
      </Card>
    </div>
  );
}
