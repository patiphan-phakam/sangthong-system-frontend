"use client";
import {
  Button,
  Card,
  Col,
  Collapse,
  Divider,
  Form,
  Input,
  Row,
  Spin,
  TablePaginationConfig,
  message,
  Image,
  Typography,
  DatePicker,
  Modal,
  Space,
  UploadFile,
  Tabs,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import { useParams } from "next/navigation";
import { formatDateTimeTh } from "@/utils";
import {
  ExclamationCircleFilled,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { TmanagementDataBillCheck } from "./common/bill-check";
import BillCheckServices from "./services/bill-check.service";
import BillServices from "../../services/bill.service";
import { BillDetailFilter } from "./components/bill-detail-filter";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailImageForm } from "./components/ิิbill-detail-image-form";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [value, setValue] = useState<number>(1);
  const [managementData, setManagementData] =
    useState<TmanagementDataBillCheck>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 100,
      },
      params: { billId: params.billid },
      loading: true,
      dataBillCheckDetail: [],
      dataBillCheckDetailCount: 0,
      dataBill: null,
      dataBillCheck: null,
      dataBillCheckImage: [],
    });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const checkFristBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillCheck) {
      await billServices.updateBill(params.billid, {
        billCheckStatus: "NEW",
      });
      await billCheckServices.createBillCheck({
        billId: params.billid,
        status: "NEW",
      });
      await billCheckServices.createManyBillCheckDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เช็คของ",
      });
    }

    const resbBillCheckDetiil =
      await billCheckServices.findBillCheckDetailNoPage({
        billId: params.billid,
      });
    const resBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );

    const billChackImages = await billCheckServices.findCheckImageByBillCheckId(
      resBillCheck.billCheckId
    );
    setManagementData({
      ...managementData,
      dataBillCheckDetail: resbBillCheckDetiil.data,
      dataBillCheckDetailCount: resbBillCheckDetiil.total,
      dataBill: resBill,
      dataBillCheck: resBillCheck || null,
      loading: false,
      dataBillCheckImage: billChackImages,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  async function handleSaveImage(fileList: UploadFile[]) {
    const billCheckId = managementData.dataBillCheck?.billCheckId;
    if (billCheckId) {
      fileList.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);

        await billCheckServices.uploadBillCheckImage(billCheckId, formData);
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
        const resDel = await billCheckServices.deleteBillCheckImageByBciId(
          bciId
        );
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

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card>
        <div className="sticky top-0 bg-white z-10">
          <div className="w-full flex justify-center mb-3">
            <div className="text-xl font-bold text-center">
              {managementData.dataBill?.billId} /
              {managementData.dataBill?.storeName}
            </div>
          </div>
          <BillDetailFilter
            formFilter={formFilter}
            managementData={managementData}
            setManagementData={setManagementData}
          />
          <div className="flex flex-wrap justify-between items-center mt-4 gap-3">
            <Tabs
              className="flex-1 min-w-[200px]"
              items={[
                {
                  key: "all",
                  label: `All ${managementData.dataBill?.billDetail?.length}`,
                },
                { key: "actived", label: "Actived " },
              ]}
            />
            <div className="flex-1 text-left min-w-[100px] items-center">
              รวม {managementData.dataBill?.totalPrice} บาท
            </div>
            <div className=" min-w-[100px]">
              <Button type="primary" size="small">
                Save
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-4 ">
          <BillDetailTable
            managementData={managementData}
            onChangePagination={onChangePagination}
            setValue={setValue}
            value={value}
          />
        </div>
      </Card>
      <Card title="รูปภาพการเช็คของ">
        <BillDetailImageForm
          handleSaveImage={handleSaveImage}
          images={managementData.dataBillCheckImage}
          handdleDeleteImage={handdleDeleteImage}
        />
      </Card>
      {contextHolder}
    </Spin>
  );
}
