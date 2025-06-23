"use client";
import React, { useEffect, useRef, useState } from "react";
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
import {
  EuroOutlined,
  ExclamationCircleFilled,
  PrinterOutlined,
} from "@ant-design/icons";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../../services/index.service";
import { FrameDetail } from "./components/frame-detail";
import {
  FrameLogCreateManyInput,
  ITFrameForm,
  TFrameCarImage,
  TFrameDetail,
  TransportationRouteListCheckDetail,
} from "../../common";
import { FrameBillTable } from "./components/frame-bill-table";
import BillServices from "../../../bill/services/bill.service";
import { useSession } from "next-auth/react";

export type TmanagementDataCheckById = {
  pagination: TablePaginationConfig;
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  data: TransportationRouteListCheckDetail[];
  dataCount: number;
};

export default function PageCheckById() {
  const { data: session } = useSession();
  const [form] = Form.useForm();
  const printRef = useRef<HTMLDivElement>(null);
  const [formUpdate] = Form.useForm();
  const params = useParams<{
    checkid: string;
  }>();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [billSuccess, setBillSuccess] = useState<string[]>([]);
  const [imageCars, setImageCars] = useState<TFrameCarImage[]>([]);
  const [frameData, setFrameData] = useState<ITFrameForm | undefined>(
    undefined
  );
  const [isModalOpenUpdateBill, setIsModalOpenUpdateBill] = useState(false);
  const [frameDetailData, setFrameDetailData] = useState<TFrameDetail[]>([]);
  const [managementData, setManagementData] =
    useState<TmanagementDataCheckById>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 1000,
      },
      titleModal: "",
      loading: true,
      statusModal: false,
      data: [],
      dataCount: 0,
    });

  useEffect(() => {
    if (managementData.loading) {
      fetchData();
    }
  }, [params.checkid, managementData.loading]);

  const fetchData = async () => {
    if (params.checkid) {
      const skip =
        (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize);
      const take = Number(managementData.pagination.pageSize);
      const listCheckDetail =
        await frameServices.transportationRouteDetailListCheckDetailById(
          String(params.checkid),
          skip,
          take,
          "checkdetail"
        );
      setManagementData({
        ...managementData,
        data: listCheckDetail.data.map(
          (item: TransportationRouteListCheckDetail, index: number) => ({
            ...item,
            id: index,
          })
        ),
        loading: false,
        dataCount: listCheckDetail.total[0].count || 0,
      });
      // const frameCarImages = await frameServices.findFrameCarImagesByFramelId(
      //   String(frameid)
      // );
      // const frameDetail = await frameServices.findFrameDetail(String(checkid));
      // setFrameDetailData(frameDetail);
      // const billSuccess = frameDetail.map((detail) => detail.billId);
      // setBillSuccess(billSuccess);
      // setImageCars(frameCarImages);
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
      frameId: String(params.checkid),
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
    if (params.checkid) {
      fileList.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);
        await frameServices.uploadFrameBillImages(
          String(params.checkid),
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
      title: "แน่ใจแล้วใช่ไหม ?",
      icon: <ExclamationCircleFilled />,
      content: "ยืนยันการลบ",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      async onOk() {
        const resDel = await frameServices.deleteFrameBillImages(bciId);
        if (resDel) {
          message.success("สำเร็จ");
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
    record: TransportationRouteListCheckDetail
  ): Promise<void> {
    const query = { frameId: String(params.checkid), billId };
    const res = await frameServices.findFrameBillImage(query);
  }

  const handleSubmit = async (events: any, record: any) => {
    await frameServices.updateListCheck(
      record.fdFrameId,
      record.cusIdMembersoft,
      {
        checkStatus: "COMPLETE",
        rowpri: events.rowpri ? events.rowpri.toString() : undefined,
        rowsec: events.rowsec ? events.rowsec.toString() : undefined,
        rowThree: events.rowThree ? events.rowThree.toString() : undefined,
        rowFour: events.rowFour ? events.rowFour.toString() : undefined,
        rowFive: events.rowFive ? events.rowFive.toString() : undefined,
        readStatus: null,
      }
    );
    message.success("สำเร็จ");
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

  const onConfrimFram = async () => {
    if (params.checkid) {
      const data = {
        checkStatus: "COMPLETE",
        checkUserId: session?.user.userId,
        checkUserName: session?.user.fullName,
      };
      const dataLog = {
        frameId: params.checkid,
        userId: session?.user.userId,
        username: session?.user.username,
        action: "COMPLETE",
        detail: "compete list check",
      } as FrameLogCreateManyInput;
      await frameServices.transportationRouteUpdate(params.checkid, data);
      await frameServices.createFrameLog(dataLog);
      message.success("สำเร็จ");
    }
  };

  const handleUpdateNumberCrates = async () => {
    const items = formUpdate.getFieldValue("items");
    const dataUpdate = items.map(
      (item: { numberCrates: string; billId: string }) => ({
        where: { billId: item.billId },
        data: {
          numberCrates: item.numberCrates ? String(item.numberCrates) : "0",
        },
      })
    );
    await billServices.updateBillMany(dataUpdate);
    setManagementData({
      ...managementData,
      loading: true,
    });
    setIsModalOpenUpdateBill(false);
    message.success("สำเร็จ");
  };

  const handlePrint = async () => {
    if (printRef.current) {
      const printContent = printRef.current.innerHTML;
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(`
          <html>
            <head>
              <title>Print</title>
              <style>
                @media print {
                  @page {
                    size: A4;
                    margin: 0;
                  }
                  body, html {
                    width: 100%;
                    height: 100%;
                    margin: 0;
                    padding: 0;
                    font-family: Arial, sans-serif;
                    display: flex;
                    justify-content: center;
                    align-items: flex-start; /* จัดให้ชิดขอบบน */
                  }
                  .print-section {
                    width: 50mm; /* กำหนดความกว้างเท่ากับ 1/6 ของหน้ากระดาษ A4 */
                    padding: 10px;
                    border: 1px solid #000;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    font-size: 12px;
                    margin-top: 2mm; /* เพิ่มระยะห่างจากขอบบนกระดาษเล็กน้อย */
                  }
                  .header {
                    font-size: 16px;
                    font-weight: bold;
                    text-align: center;
                  }
                  .info-label {
                    font-size: 12px;
                    text-transform: uppercase;
                  }
                }
              </style>
            </head>
            <body>
                ${printContent}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">จัดการการขึ้นโครง</div>
      </Divider>
      <Card
        styles={{ body: { padding: 1 } }}
        title={
          <div className=" flex justify-end">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={handlePrint}
              danger
            >
              พิมพ์
            </Button>
          </div>
        }
      >
        {frameData && (
          <FrameDetail frameData={frameData} imageCars={imageCars} key={1} />
        )}
        <Form form={form}>
          <FrameBillTable
            key={2}
            billSuccess={billSuccess}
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
            onConfrimFram={onConfrimFram}
            formUpdate={formUpdate}
            handleUpdateNumberCrates={handleUpdateNumberCrates}
            setIsModalOpenUpdateBill={setIsModalOpenUpdateBill}
            isModalOpenUpdateBill={isModalOpenUpdateBill}
            printRef={printRef}
          />
        </Form>
      </Card>
    </Spin>
  );
}
