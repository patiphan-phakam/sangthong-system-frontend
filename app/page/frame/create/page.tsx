"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Divider,
  Form,
  message,
  Spin,
  TablePaginationConfig,
  TransferProps,
  UploadFile,
} from "antd";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../services/index.service";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import { CreateFrameForm } from "./components/frame-create";
import { ITypeCar } from "../../car-management/cars/common";
import { TdataTransport } from "../../transportation-line/common";
import { useSession } from "next-auth/react";
import { ITFrameForm, TBillsTranfer } from "../common";
import dayjs, { Dayjs } from "dayjs";

export default function CreateUserPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const carServices = CarServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const [createForm] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [carDetails, setCarDetails] = useState<ITypeCar[]>([]);
  const [imageCars, setImageCars] = useState<UploadFile[]>([]);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [tptlIdValue, setTptlIdValue] = useState<string>("");
  const [billDate, setBillDate] = useState<Dayjs[]>([]);
  const [dataBills, setDataBills] = useState<
    {
      no: number;
      key: string;
      title: string;
      description: string;
      create_at: string;
      bill_date: string | null;
      cus_id_membersoft: string;
    }[]
  >([]);
  const [targetKeys, setTargetKeys] = useState<TransferProps["targetKeys"]>();
  const [selectedKeys, setSelectedKeys] = useState<TransferProps["targetKeys"]>(
    []
  );
  const [loadingTranfer, setLoadingTranfer] = useState<boolean>(false);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: [10, 20, 50, 100],
    showTotal: (total) => tr("ทั้งหมด {0} รายการ", total),
  });
  // เงื่อนไขของการค้นหาล่าสุด ใช้ตอนเปลี่ยนหน้า และตอน "ยืนยัน" ดึงบิลทั้งหมดไปผูกกับโครง
  const [searchParams, setSearchParams] = useState<{
    tptlId: string;
    date: Dayjs[];
    deliveryType?: string[];
  } | null>(null);

  useEffect(() => {
    getConfig();
  }, []);

  const getConfig = async () => {
    const startDate = dayjs().startOf("day");
    const endDate = dayjs().endOf("day");
    const cars = await carServices.findCarOptions();
    const transportations =
      await transportationServices.findTransportsOptions();
    setCarDetails(cars);
    setTransportations(transportations);
    setBillDate([startDate, endDate]);
    createForm.setFieldValue("startDate", startDate);
    createForm.setFieldValue("endDate", endDate);
    setLoading(false);
  };

  function handdleSelectCar(carId: string): void {
    const carsSelect = carDetails.find((car) => car.carId === carId);
    if (carsSelect) {
      createForm.setFieldValue("carRegistration", carsSelect.carRegistration);
    } else {
      createForm.setFieldValue("carRegistration", undefined);
    }
  }

  function handleSetImageCars(images: UploadFile[]): void {
    setImageCars(images);
  }

  async function handdleSaveFrame(value: ITFrameForm) {
    setLoading(true);
    const tptl = transportations.find(
      (transpot) => transpot.tptlId === value.tptlId
    );
    const form = {
      tptlId: value.tptlId,
      tptlName: tptl?.name,
      frameStatus: "COMPLETE",
      userId: session?.user.userId,
    };
    // ตารางโหลดมาแค่ทีละหน้า — ดึงบิลทั้งหมดตามการค้นหาล่าสุดมาผูกกับโครง
    const allBills: TBillsTranfer[] = searchParams
      ? await transportationServices.findListBillByTptlId(
          searchParams.tptlId,
          searchParams.date,
          searchParams.deliveryType
        )
      : [];
    const response = await frameServices.create(form);
    if (response.frameId) {
      const frameId = response.frameId;
      const billIdList = allBills.map((data) => ({
        billId: data.bill_id,
        cusIdMembersoft: data.cus_id_membersoft,
      }));
      await frameServices.createFrameDetailAll(frameId, billIdList);
      router.push(`/page/frame/${response.frameId}`);
    } else {
      message.error(tr("ผิดพลาด"));
    }
    setLoading(false);
  }

  const onChangSelectLise = async (value: string) => {
    setTptlIdValue(value);
    setLoadingTranfer(true);
    const resBillList = await transportationServices.findListBillByTptlId(
      value,
      billDate
    );
    const formattedBills = resBillList.map(
      (item: TBillsTranfer, index: number) => ({
        no: index + 1,
        key: item.bill_id,
        title: item.store_name,
        description: item.store_name,
        create_at: item.create_at,
        bill_date: item.bill_date,
        cus_id_membersoft: item.cus_id_membersoft,
      })
    );
    setDataBills(formattedBills);
    setLoadingTranfer(false);
  };

  const onSearchValue = async () => {
    const tptlId = createForm.getFieldValue("tptlId");
    const startDate = createForm.getFieldValue("startDate");
    const endDate = createForm.getFieldValue("endDate");
    if (startDate && endDate) {
      const start =
        startDate instanceof Date
          ? startDate
          : startDate.toDate?.() ?? new Date(startDate);
      const end =
        endDate instanceof Date
          ? endDate
          : endDate.toDate?.() ?? new Date(endDate);
      if (start > end) {
        return message.warning(tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด"));
      }
    }
    const date = [dayjs(startDate).startOf("day"), dayjs(endDate).endOf("day")];
    const deliveryType = createForm.getFieldValue("deliveryType");
    if (tptlId && date) {
      const params = { tptlId, date, deliveryType };
      setSearchParams(params);
      await fetchBillPage(params, 1, pagination.pageSize ?? 10);
    } else {
      message.warning(tr("กรุณา เลือกสายขนส่ง และ วันที่ บิล"));
    }
  };

  const fetchBillPage = async (
    params: { tptlId: string; date: Dayjs[]; deliveryType?: string[] },
    page: number,
    pageSize: number
  ) => {
    setLoadingTranfer(true);
    try {
      const skip = (page - 1) * pageSize;
      const res = await transportationServices.findListBillByTptlId(
        params.tptlId,
        params.date,
        params.deliveryType,
        { take: pageSize, skip }
      );
      const formattedBills = res.data.map(
        (item: TBillsTranfer, index: number) => ({
          no: skip + index + 1,
          key: item.bill_id,
          title: item.store_name,
          description: item.store_name,
          create_at: item.create_at,
          bill_date: item.bill_date,
          cus_id_membersoft: item.cus_id_membersoft,
        })
      );
      setDataBills(formattedBills);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: res.total,
      }));
    } finally {
      setLoadingTranfer(false);
    }
  };

  const onTableChange = (newPagination: TablePaginationConfig) => {
    if (!searchParams) return;
    fetchBillPage(
      searchParams,
      newPagination.current ?? 1,
      newPagination.pageSize ?? 10
    );
  };

  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={<div className=" font-bold text-2xl ">{tr("สร้างโครง")}</div>}
      >
        <Form form={createForm} onFinish={handdleSaveFrame} layout="vertical">
          <CreateFrameForm
            carDetails={carDetails}
            transportations={transportations}
            handdleSelectCar={handdleSelectCar}
            imageCars={imageCars}
            handleSetImageCars={handleSetImageCars}
            onChangSelectLise={onChangSelectLise}
            dataBills={dataBills}
            setTargetKeys={setTargetKeys}
            setSelectedKeys={setSelectedKeys}
            targetKeys={targetKeys}
            selectedKeys={selectedKeys}
            loadingTranfer={loadingTranfer}
            onSearchValue={onSearchValue}
            pagination={pagination}
            onTableChange={onTableChange}
          />
          <Form.Item className=" flex justify-end m-2">
            <Button htmlType="submit" type="primary">{tr("ยืนยัน")}</Button>
          </Form.Item>
        </Form>
      </Card>
    </Spin>
  );
}
