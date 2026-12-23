"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Divider,
  Form,
  message,
  Modal,
  Spin,
  TablePaginationConfig,
  UploadFile,
} from "antd";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined, ExclamationCircleFilled } from "@ant-design/icons";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../services/index.service";
import CarServices from "../../car-management/cars/services";
import { FrameDetail } from "./components/frame-detail";
import { ITypeCar } from "../../car-management/cars/common";
import { TdataTransport } from "../../transportation-line/common";
import { Cabin_Sketch } from "next/font/google";
import { ITFrameForm, TFrameCarImage, TFrameDetail } from "../common";
import { FrameBillTable } from "./components/frame-bill-table";
import BillServices from "../../bill/services/bill.service";
import { TdataBill, TmanagementData } from "../common/index";
import { useSession } from "next-auth/react";
import { FrameBillEditLevel } from "./components/frame-bill-edit-level";

export default function CreateUserPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [form] = Form.useForm();
  const { frameid } = useParams();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [billSuccess, setBillSuccess] = useState<string[]>([]);
  const [imageCars, setImageCars] = useState<TFrameCarImage[]>([]);
  const [frameData, setFrameData] = useState<ITFrameForm | undefined>(
    undefined
  );
  const [dataLevel, setDataLevel] = useState();
  const [frameDetailData, setFrameDetailData] = useState<TFrameDetail[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<TdataBill[]>([]);
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 1000,
    },
    titleModal: "",
    loading: true,
    statusModal: false,
    dataBill: [],
    dataBillCount: 0,
  });
  const [frameManagementStatus, setFrameManagementStatus] =
    useState<boolean>(false);
  const [framTotal, setFramTotal] = useState<number>(0);

  useEffect(() => {
    if (managementData.loading) fetchData();
  }, [frameid, managementData.loading]);

  const fetchData = async () => {
    if (frameid) {
      const skip =
        (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize);
      const take = Number(managementData.pagination.pageSize);
      const frame = await frameServices.findFrameByFramelId(String(frameid));
      setFrameData(frame);
      const bills = await billServices.findBillsByFrameId(
        String(frameid),
        skip,
        take
      );
      setManagementData({
        ...managementData,
        dataBill: bills.data,
        pagination: {
          ...managementData.pagination,
          total: bills.total,
        },
        loading: false,
        dataBillCount: bills.total,
      });
      const frameDetail = await frameServices.findFrameDetail(String(frameid));
      setFramTotal(frameDetail.length);
      setFrameDetailData(frameDetail);
      const billSuccess = frameDetail.map((detail) => detail.billId);
      setBillSuccess(billSuccess);
    }
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  async function handleActionBill(
    billId: string,
    status: string
  ): Promise<void> {
    const form = {
      frameId: String(frameid),
      billId,
      status,
      userId: session?.user.userId,
    };
    const res = await frameServices.createFrameDetail(form);
    if (res) {
      setManagementData({ ...managementData, loading: true });
    } else {
      message.error("");
    }
  }

  async function handleSaveImage(billId: number, fileList: UploadFile[]) {
    // const billCheckId = managementData.dataBillCheck?.billCheckId;
    if (frameid) {
      fileList.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);
        await frameServices.uploadFrameBillImages(
          String(frameid),
          String(billId),
          formData
        );
        setManagementData({
          ...managementData,
          loading: true,
        });
      });
    }
  }

  function handdleDeleteImage(bciId: string): void {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ยืนยันการลบ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        const resDel = await frameServices.deleteFrameBillImages(bciId);
        if (resDel) {
          message.success(tr("สำเร็จ"));
          setManagementData({
            ...managementData,
            loading: true,
          });
        }
      },
      onCancel() {},
    });
  }
  async function onClickBillModal(
    billId: number,
    record: TdataBill
  ): Promise<void> {
    const query = { frameId: String(frameid), billId };
    const res = await frameServices.findFrameBillImage(query);
  }

  const handleSubmit = async (events: any, record: any) => {
    await frameServices.updateFramDetail(
      record.frameId,
      record.cusIdMembersoft,
      {
        remark: events.remark,
      }
    );
    message.success(tr("สำเร็จ"));
    try {
      setManagementData({
        ...managementData,
        loading: true,
      });
      form.resetFields();
    } catch (error) {
      console.warn("Validation failed for row", error);
    }
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">{tr("จัดการการขึ้นโครง")}</div>
      </Divider>
      <Card styles={{ body: { padding: "15px" } }}>
        {frameData && (
          <FrameDetail
            frameData={frameData}
            imageCars={imageCars}
            key={1}
            managementData={managementData}
            setManagementData={setManagementData}
            frameDetailData={frameDetailData}
            setFrameManagementStatus={setFrameManagementStatus}
            framTotal={framTotal}
          />
        )}
        {frameData && (
          <Form form={form}>
            <FrameBillTable
              key={2}
              billSuccess={billSuccess}
              frameData={frameData}
              handdleSelectCar={function (carId: string): void {
                throw new Error("Function not implemented.");
              }}
              handleSetImageCars={function (
                newFileList: UploadFile<any>[]
              ): void {
                throw new Error("Function not implemented.");
              }}
              onChangePagination={onChangePagination}
              managementData={managementData}
              handleActionBill={handleActionBill}
              onClickBillModal={onClickBillModal}
              handleSaveImage={handleSaveImage}
              handdleDeleteImage={handdleDeleteImage}
              frameDetailData={frameDetailData}
              form={form}
              handleSubmit={handleSubmit}
            />
          </Form>
        )}
      </Card>
      <FrameBillEditLevel
        selectedFrames={frameDetailData}
        setSelectedFrames={setFrameDetailData}
        setFrameManagementStatus={setFrameManagementStatus}
        frameManagementStatus={frameManagementStatus}
      />
      {/* <FrameBillDetail
        modalBillStatus={modalBillStatus}
        setModalBillStatus={(state: boolean) => setModalBillStatus(state)}
        handleSaveImage={handleSaveImage}
        handdleDeleteImage={handdleDeleteImage}
        images={[]}
      /> */}
    </Spin>
  );
}
