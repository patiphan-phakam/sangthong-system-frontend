import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Modal,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
} from "antd";
import React, { useEffect, useState } from "react";
import { TdataBill, TmanagementData } from "../common";
import {
  checkBillStatus,
  checkStatusBill,
  checkstatusColor,
} from "@/utils/check-status";
import { formatDateTh, formatDateTime, formatNumberWithCommas } from "@/utils";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import BillServices from "../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";

type Props = {
  onClickModal: (status: "detail", record: TdataBill) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  showConfirm: (id: number) => void;
};

const { confirm } = Modal;

export const BillTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
  showConfirm,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 767);
  const [loadingTable, setloadingTable] = useState<boolean>(false);
  const router = useRouter();
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 767);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const onClickBill = async (
    billId: string,
    billStatus: string,
    billType: "bill" | "inprogress" | "pack"
  ) => {
    billStatus === "INPROGRESS"
      ? confirmEdit(billId, billType)
      : router.push(`bill/${billId}/${billType}`);
  };

  const confirmEdit = (
    billId: string,
    billType: "bill" | "inprogress" | "pack"
  ) => {
    confirm({
      title: tr("มีคนกำลังทำบิลนี้อยู่ — ทำต่อไหม?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ถ้าเข้าไปทำต่อ จะทำงานในบิลเดียวกันซ้อนกับคนนั้น"),
      onOk: async () => {
        setloadingTable(true);
        const resBill = await billServices.findBillById(billId);
        await billServices.createBillLog({
          billId: billId,
          action: "INPROGRESS",
          cusId: resBill.cusId,
          storeName: resBill.storeName,
          detail:
            billType === "bill"
              ? "เบิคบิล"
              : billType === "inprogress"
              ? "เช็คของ"
              : "แพ็กของ",
        });
        router.push(`bill/${billId}/${billType}`);
        setloadingTable(false);
      },
      onCancel() {
        console.log("Cancel");
      },
    });
  };

  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (id: number, row: TdataBill, index: number) => {
        checkBillStatus;
        if (
          managementData.pagination.current &&
          managementData.pagination.pageSize
        ) {
          return (
            managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            1 +
            index
          );
        }
        return null;
      },
    },
    {
      title: "...",
      dataIndex: "billId",
      key: "billId",
      fixed: !isMobile && "right",
      width: !isMobile ? "7%" : "auto",
      align: "center",
      render: (billId: string, record: TdataBill) => (
        <div className=" flex justify-center">
          <Space>
            <Button
              className={checkstatusColor(record.billWithdrawStatus)}
              size="small"
              type="primary"
              onClick={() =>
                onClickBill(billId, record.billWithdrawStatus, `bill`)
              }
            >{tr("เบิก")}</Button>
            <Button
              className={checkstatusColor(record.billCheckStatus)}
              size="small"
              type="primary"
              onClick={() =>
                onClickBill(billId, record.billCheckStatus, `inprogress`)
              }
            >{tr("เช็ค")}</Button>
            <Button
              className={checkstatusColor(record.billPackingStatus)}
              size="small"
              type="primary"
              onClick={() =>
                onClickBill(billId, record.billPackingStatus, `pack`)
              }
            >{tr("แพ็ก")}</Button>
          </Space>
        </div>
      ),
    },
    {
      title: tr("รหัสลูกค้า"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      render: (value: string) => (value ? value : `-`),
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: tr("ประเภทการจัดส่ง"),
      dataIndex: "deliveryStatus",
      key: "deliveryStatus",
      render: checkBillStatus,
    },
    {
      title: tr("วันที่"),
      dataIndex: "billDate",
      key: "billDate",
      render: formatDateTime,
    },
    {
      title: tr("เลขที่บิล"),
      dataIndex: "billId",
      key: "billId",
    },
    {
      title: tr("ยอดรวม"),
      dataIndex: "totalPrice",
      key: "totalPrice",
      align: "right",
      render: formatNumberWithCommas,
    },
    {
      title: tr("หมายเหตุ"),
      dataIndex: "remark",
      key: "remark",
      render: (data) => (data && data !== "null" ? data : ""),
    },
    {
      title: tr("สถานะบิล"),
      dataIndex: "billStatus",
      key: "billStatus",
      align: "center",
      render: checkBillStatus,
    },
    {
      title: tr("จำนวนลัง"),
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "billId",
      key: "billId",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="default"
            onClick={() => onClickModal("detail", record)}
          >{tr("รายละเอียด")}</Button>
        </div>
      ),
    },
    {
      title: "...",
      dataIndex: "billId",
      key: "billId",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => showConfirm(billId)}
            disabled={
              record.billStatus === "CANCEL" || record.billStatus === "COMPLETE"
                ? true
                : false
            }
          >{tr("จบบิล")}</Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBill}
      columns={columns}
      pagination={{ defaultPageSize: 10, total: managementData.dataBillCount }}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: "max-content" }}
    />
  );
};
