"use client";
import { tr } from "@/app/lib/pif/i18n";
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
import {
  ExclamationCircleFilled,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import DetailCar from "./components/detail-car";
import CarManagementService from "@/app/page/car-management/cars/services";
import { TDriver, TDriverCreateDto } from "../../common";
import DetailCarRefuel from "./components/detail-car-refuel";
import { TUser } from "../../calendar/types/driverCalendar.type";
import UserServices from "@/app/page/users-management/users/services/index.service";
import { s } from "framer-motion/client";
import { formatNumber, formatNumberWithCommas } from "@/utils";
import modal from "antd/es/modal";
import dayjs from "dayjs";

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
  const [mileStartForm] = Form.useForm();
  const [refuelForm] = Form.useForm();
  const [imageFilesCar, setImageFilesCar] = useState<UploadFile[]>([]);
  const [imageFilesRefuel, setImageFilesRefuel] = useState<UploadFile[]>([]);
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
      mileStartForm.setFieldValue("lastMilesStart", data.lastMiles);
      setDriverCarImageList(carImages);
      const carRefuels = await driverServices.findByDriverCarRefuelByDriverId(
        data.driverId
      );
      setCarRefuelList(carRefuels);
    }
    setData(data);
    setLoading(false);
  };

  const updateStatus = async (type: "START" | "COMPLETE") => {
    if (data) {
      let form = {
        status: type,
      } as Partial<TDriverCreateDto>;
      if (type === "START") {
        form = { ...form, startDate: new Date() };
      } else if (type === "COMPLETE") {
        form = { ...form, endDate: new Date() };
      }
      const driverUpdateStatus = await driverServices.update(
        data.driverId,
        form
      );
      if (driverUpdateStatus) {
        const log = {
          driId: driverUpdateStatus?.driverId,
          action: type,
          // storeName: driverUpdateStatus?.name,
          detail: `อัพเดทสถานะเป็น ${type}`,
          userId: session?.user.userId,
          username: session?.user.username,
        };
        await driverServices.createLog(log);
        if (driverUpdateStatus) {
          messageApi.success(`Update Status Success`);
        }
      }
    }
    fecthData();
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
      messageApi.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
      return false;
    }
    return false;
  };

  const onfinish = async (value: any) => {
    if (imageFilesCar.length === 0) {
      messageApi.error(tr("กรุณาเลือกรูป"));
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
        const log = {
          driId: data.driverId,
          action: "Action",
          // storeName: driverUpdateStatus?.name,
          detail: value.remark,
          userId: session?.user.userId,
          username: session?.user.username,
        };
        await driverServices.createLog(log);
        setLoading(true);
        messageApi.success(tr("อัพเดทแล้ว"));
      } else {
        messageApi.error(tr("ผิดพลาด"));
      }
    }
    form.resetFields(["image", "remark"]);
    setImageFilesCar([]);
  };

  function onDeleteDriverCarImage(driverCarImageId: string): void {
    if (data)
      Modal.confirm({
        title: tr("แน่ใจแล้วใช่ไหม ?"),
        icon: <ExclamationCircleFilled />,
        content: tr("ยืนยันการลบ"),
        okText: tr("ยืนยัน"),
        cancelText: tr("ยกเลิก"),
        async onOk() {
          const res = await driverServices.deleteDriverCarImage(
            driverCarImageId
          );
          if (res) {
            const log = {
              driId: data.driverId,
              action: "ลบ Action",
              // storeName: driverUpdateStatus?.name,
              detail: `${res.createdAt} : ${res.remark}`,
              userId: session?.user.userId,
              username: session?.user.username,
            };
            await driverServices.createLog(log);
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
    lastMilesStart?: number;
    lastMilesEnd?: number;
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
        const log = {
          driId: data.driverId,
          action: "อัพเดทเลขไมล์",
          // storeName: driverUpdateStatus?.name,
          detail: `เลขไมล์: ${value.lastMiles}`,
          userId: session?.user.userId,
          username: session?.user.username,
        };
        await driverServices.createLog(log);
        fecthData();
      }
    }
  }
  async function onChangeLastMilesStart(value: {
    lastMilesStart: number;
  }): Promise<void> {
    modal.confirm({
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการกรอก เลขไมค์เริ่มต้น"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        if (data) {
          setLoading(true);
          const resUpdated = await driverServices.update(data.driverId, {
            lastMilesStart: {
              number: value.lastMilesStart,
              userId: session?.user.userId || "",
              name: session?.user.fullName || "",
              updatedAt: new Date(),
            },
          });

          if (resUpdated && data.carId) {
            await carServices.update(data.carId, {
              carMileage: value.lastMilesStart,
            });
            const log = {
              driId: data.driverId,
              action: "อัพเดทเลขไมล์เริ่มต้น",
              // storeName: driverUpdateStatus?.name,
              detail: `เลขไมล์: ${value.lastMilesStart}`,
              userId: session?.user.userId,
              username: session?.user.username,
            };
            await driverServices.createLog(log);
            fecthData();
          }
        }
      },
    });
  }
  async function onChangeLastMilesEnd(value: {
    lastMilesEnd: number;
  }): Promise<void> {
    modal.confirm({
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการกรอก เลขไมค์สิ้นสุด"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        if (data) {
          setLoading(true);
          const resUpdated = await driverServices.update(data.driverId, {
            lastMilesEnd: {
              number: value.lastMilesEnd,
              userId: session?.user.userId || "",
              name: session?.user.fullName || "",
              updatedAt: new Date(),
            },
          });
          if (resUpdated && data.carId) {
            await carServices.update(data.carId, {
              carMileage: value.lastMilesEnd,
            });
            const log = {
              driId: data.driverId,
              action: "อัพเดทเลขไมล์เริ่มต้น",
              // storeName: driverUpdateStatus?.name,
              detail: `เลขไมล์: ${value.lastMilesEnd}`,
              userId: session?.user.userId,
              username: session?.user.username,
            };
            await driverServices.createLog(log);
            fecthData();
          }
        }
      },
    });
  }

  async function onChangeRefuel(values: any): Promise<void> {
    if (imageFilesRefuel.length === 0) {
      messageApi.error(tr("กรุณาเลือกรูป"));
    }
    if (data) {
      setLoading(true);
      const lastMiles = driverForm.getFieldValue("lastMiles");

      let formData: any = new FormData();
      imageFilesRefuel.map(async (file, index) => {
        formData.append("file", file.originFileObj);
      });
      formData.append("lastMiles", +lastMiles);
      formData.append("driverId", data.driverId);
      formData.append("carId", data.carId);
      formData.append("price", +values.price);
      formData.append("updatedId", session?.user.userId || "");
      formData.append("updatedName", session?.user.username || "");

      //  {
      //   ...values,
      //   lastMiles,
      //   driverId: data.driverId,
      //   carId: data.carId,
      // };
      const res = await driverServices.createDriverCarRefuel(formData);
      console.log();
      if (res) {
        const log = {
          driId: data.driverId,
          action: "อัพเดทราคาน้ำมัน",
          // storeName: driverUpdateStatus?.name,
          detail: `ราคา : ${values.price} `,
          userId: session?.user.userId,
          username: session?.user.username,
        };
        await driverServices.createLog(log);
        fecthData();
        refuelForm.resetFields();
        setImageFilesRefuel([]);
      }
    }
  }
  const handleChangeRefuelImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    if (newFile.length > 0) {
      return setImageFilesRefuel([newFile[newFile.length - 1]]);
    }
    {
      return setImageFilesRefuel([]);
    }
  };

  const beforUploadRefuelImageFiles = (file: RcFile) => {
    if (
      imageFilesRefuel.find(
        (imageFile: UploadFile) => imageFile.name === file.name
      )
    ) {
      messageApi.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
      return false;
    }
    return false;
  };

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
      const driversText = drivers.map((data) => data.name).join(",");
      const log = {
        driId: data.driverId,
        action: "อัพเดท คนขับ",
        // storeName: driverUpdateStatus?.name,
        detail: `${driversText}`,
        userId: session?.user.userId,
        username: session?.user.username,
      };
      await driverServices.createLog(log);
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
        <div className="mx-6 space-y-2">
          <div>
            <div className=" space-y-5">
              <Form
                form={driverForm}
                name="mile-limit"
                onFinish={onChangeLastMiles}
                layout="inline"
              >
                <Form.Item
                  name={"lastMiles"}
                  label={tr("เลขไมค์")}
                  rules={[{ message: tr("กรุณากรอก"), required: true }]}
                >
                  <InputNumber
                    min={0}
                    precision={0}
                    style={{ width: "150px" }}
                    formatter={(value) =>
                      `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                    }
                    parser={(value: string | undefined) =>
                      value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                    }
                  />
                </Form.Item>
                {/* <Button type="primary" htmlType="submit">
                  อัพเดท
                </Button> */}
              </Form>
              <Form
                onFinish={onChangeLastMilesStart}
                layout="inline"
                form={mileStartForm}
              >
                <Form.Item
                  name={["lastMilesStart"]}
                  label={tr("เลขไมค์เริ่มต้น")}
                  rules={[{ message: tr("กรุณากรอก"), required: true }]}
                >
                  {data?.lastMilesStart?.number ? (
                    <div>
                      {`${formatNumber(data?.lastMilesStart?.number)} ${
                        data?.lastMilesStart?.name
                      }`}
                    </div>
                  ) : (
                    <InputNumber
                      style={{ width: "150px" }}
                      min={0}
                      precision={0}
                      formatter={(value) =>
                        `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                      }
                      parser={(value: string | undefined) =>
                        value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                      }
                    />
                  )}
                </Form.Item>
                {!data?.lastMilesStart?.number && (
                  <Button type="primary" htmlType="submit">{tr("อัพเดท")}</Button>
                )}
              </Form>
              <Form onFinish={onChangeLastMilesEnd} layout="inline">
                <Form.Item
                  name={["lastMilesEnd"]}
                  label={tr("เลขไมค์สิ้นสุด")}
                  rules={[{ message: tr("กรุณากรอก"), required: true }]}
                >
                  {data?.lastMilesEnd?.number ? (
                    <div>
                      {`${formatNumber(data?.lastMilesEnd?.number)} ${
                        data?.lastMilesEnd?.name
                      }`}
                    </div>
                  ) : (
                    <InputNumber
                      style={{ width: "150px" }}
                      min={0}
                      precision={0}
                      formatter={(value) =>
                        `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                      }
                      parser={(value: string | undefined) =>
                        value?.replace(/\$\s?|(,*)/g, "") as unknown as number
                      }
                    />
                  )}
                </Form.Item>
                {!data?.lastMilesEnd?.number && (
                  <Button type="primary" htmlType="submit">{tr("อัพเดท")}</Button>
                )}
              </Form>

              <div></div>
            </div>
          </div>
          <Divider />
          <DetailCarRefuel
            data={carRefuelList}
            refuelForm={refuelForm}
            onChangeRefuel={onChangeRefuel}
            handleChangeRefuelImageFiles={handleChangeRefuelImageFiles}
            beforUploadRefuelImageFiles={beforUploadRefuelImageFiles}
            imageFilesRefuel={imageFilesRefuel}
          />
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
