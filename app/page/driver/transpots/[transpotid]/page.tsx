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
import DetailCarRefuel from "./components/detail-car-refuel";
import { TUser } from "../../calendar/types/driverCalendar.type";
import UserServices from "@/app/page/users-management/users/services/index.service";
import { s } from "framer-motion/client";

export default function CheckTranspot() {
  const params = useParams<{
    transpotid: string;
  }>();
  const { data: session } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const driverServices = DriverServices(useAxiosAuth);
  const carServices = CarManagementService(useAxiosAuth);
  const userServices = UserServices(useAxiosAuth);
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();
  const [driverForm] = Form.useForm();
  const [refuelForm] = Form.useForm();
  const [imageFilesCar, setImageFilesCar] = useState<UploadFile[]>([]);
  const [driverCarImageList, setDriverCarImageList] = useState<any[]>([]);
  const [carRefuelList, setCarRefuelList] = useState<any[]>([]);
  const [userAll, setUserAll] = useState<TUser[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<TDriver | undefined>(undefined);
  useEffect(() => {
    getConfig();
    fecthData();
  }, []);
  // useEffect(() => {
  //   if (loading) fecthData();
  // }, [loading]);
  const getConfig = async () => {
    const res = await userServices.findAllUser();
    setUserAll(res);
  };

  const fecthData = async () => {
    const data = await driverServices.findByTrid(params.transpotid);
    if (data) {
      const carImages = await driverServices.getDriverCarImages(data.driverId);
      driverForm.setFieldValue("lastMiles", data.lastMiles);
      setDriverCarImageList(carImages);
      const carRefuels = await driverServices.findByDriverCarRefuelByDriverId(
        data.driverId
      );
      setCarRefuelList(carRefuels);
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
      setLoading(true);
      const resUpdated = await driverServices.update(data.driverId, {
        lastMiles: value.lastMiles,
      });

      if (resUpdated && data.carId) {
        await carServices.update(data.carId, {
          carMileage: value.lastMiles,
        });
        fecthData();
      }
    }
  }

  async function onChangeRefuel(values: any): Promise<void> {
    if (data) {
      setLoading(true);
      const lastMiles = driverForm.getFieldValue("lastMiles");
      const form = {
        ...values,
        lastMiles,
        driverId: data.driverId,
        carId: data.carId,
      };
      const res = await driverServices.createDriverCarRefuel(form);
      if (res) {
        fecthData();
        refuelForm.resetFields();
      }
    }
  }

  async function onSelectDriverUser(userIds: string[]): Promise<void> {
    if (data) {
      setLoading(true);
      const drivers = userAll
        .filter((user) => userIds.includes(user.userId))
        .map((user) => ({
          userId: user.userId,
          name: `${user.firstName || ""} ${user.lastName || ""}`,
          nickname: user.nickname,
        }));
      await driverServices.update(data.driverId, { driverUsers: drivers });
      fecthData();
    }
  }

  return (
    <div>
      {contextHolder}
      <Card styles={{ body: { padding: 2 } }} className="w-full">
        <div className="mb-2">
          {data && (
            <DetailBill
              data={data}
              userAll={userAll}
              onSelectDriverUser={onSelectDriverUser}
            />
          )}
        </div>
        {data && (
          <div className="mb-2">
            <DetailCar data={data} />
          </div>
        )}

        {data && (
          <div className=" mb-5">
            <FormTranspotBill
              updateStatus={updateStatus}
              trid={params.transpotid}
              data={data}
            />
          </div>
        )}
        <div className="ml-6 space-y-2">
          <Form
            form={driverForm}
            name="mile-limit"
            onFinish={onChangeLastMiles}
            layout="inline"
          >
            <div className=" w-[410px] flex justify-between">
              <div className=" w-[250px]">
                <Form.Item
                  name={"lastMiles"}
                  label={"เลขไมค์"}
                  labelCol={{ xs: 8, md: 10 }}
                >
                  <InputNumber
                    min={0}
                    style={{ width: "150px" }}
                    formatter={(value) =>
                      `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                    }
                    parser={(value: string | undefined) =>
                      value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                    }
                  />
                </Form.Item>
              </div>
              <Button type="primary" htmlType="submit">
                อัพเดท
              </Button>
            </div>
          </Form>
          <Form form={refuelForm} onFinish={onChangeRefuel} layout="inline">
            <div className=" w-[410px] flex justify-between">
              <div className=" w-[250px]">
                <Form.Item
                  name={"price"}
                  label={"ราคาน้ำมัน"}
                  labelCol={{ xs: 8, md: 10 }}
                >
                  <InputNumber
                    min={0}
                    placeholder="กรุณากรอกราคา"
                    style={{ width: "150px" }}
                    formatter={(value) =>
                      `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                    }
                    parser={(value: string | undefined) =>
                      value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                    }
                  />
                </Form.Item>
              </div>

              <Button type="primary" htmlType="submit">
                อัพเดท
              </Button>
            </div>
          </Form>
          <div className=" text-[15px] font-bold">{`ข้อมูลการเติมน้ำมัน`}</div>
          <DetailCarRefuel data={carRefuelList} />
          <Divider />
          <div className=" text-[15px] font-bold">{`Action`}</div>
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
