"use client";
import {
  Button,
  Card,
  // Col,
  // Form,
  // Row,
  Spin,
  TablePaginationConfig,
  // message,
  Typography,
  // Space,
  Modal,
  Tabs,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";
// import { ExclamationCircleOutlined } from "@ant-design/icons";
// import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [value, setValue] = useState<number>(1);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
    },
    params: { billId: params.billid },
    loading: true,
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
    dataBill: null,
    dataBillWithdraw: null,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "NEW",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "NEW",
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เบิคบิล",
      });
    }

    const resbBillWithDrawDetiil =
      await billServices.findBillWithDrawDetailNopage({
        billId: params.billid,
      });
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    setManagementData({
      ...managementData,
      dataBillWithDrawDetail: resbBillWithDrawDetiil.data,
      dataBillWithDrawDetailCount: resbBillWithDrawDetiil.total,
      dataBill: resBill,
      dataBillWithdraw: resBillWithdraw || null,
      loading: false,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  // const confirm = () => {
  //   modal.confirm({
  //     title: "เริ่มเดินบิล",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "เริ่มเดินบิล",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "CREATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "start-bill-withdraw",
  //       });
  //       await billServices.updateBillWithdraw(params.billid, {
  //         status: "INPROGRESS",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billWithdrawStatus: "INPROGRESS",
  //       });
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const stopBillWithdraw = async () => {
  //   modal.confirm({
  //     title: "ยินยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยินยันการหยุด",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "หยุดบิล",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billWithdrawStatus: "PAUSE",
  //       });
  //       await billServices.updateBillWithdraw(params.billid, {
  //         status: "PAUSE",
  //         completeAt: new Date(),
  //       });
  //       message.success("ดำเนินการเบิลบิลสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const resetBillWithdraw = async () => {
  //   modal.confirm({
  //     title: "ยินยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยินยันการรีเซ็ต",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "รีเซ็ตบิล",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billWithdrawStatus: "NEW",
  //       });
  //       await billServices.updateBillWithdraw(params.billid, {
  //         status: "NEW",
  //       });
  //       await billServices.resetBillWithdrawDetail(params.billid);
  //       message.success("ดำเนินการเบิลบิลสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const submitBillWithdraw = async () => {
  //   const validationFailReason = await billServices.validateEndBillWithDraw(
  //     params.billid
  //   );
  //   if (validationFailReason) {
  //     return message.error(validationFailReason);
  //   }
  //   modal.confirm({
  //     title: "ยินยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยินยันการเบิกบิล",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "บันทึกบิล",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billWithdrawStatus: "COMPLETE",
  //       });
  //       await billServices.updateBillWithdraw(params.billid, {
  //         status: "COMPLETE",
  //         completeAt: new Date(),
  //       });
  //       message.success("ดำเนินการเบิลบิลสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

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
      {contextHolder}
    </Spin>
  );
}
