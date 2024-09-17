import {
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Divider,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Table,
  TableProps,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import React from "react";
import { checkBillStatus, checkStatusBill } from "@/utils/check-status";
import { formatDate, formatDateTime, formatNumberWithCommas } from "@/utils";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { now } from "next-auth/client/_utils";
import dayjs from "dayjs";
import { ITFrameForm } from "../../common";
import { ColumnType, TablePaginationConfig } from "antd/es/table";
import { TdataBill, TmanagementData } from "@/app/page/bill/common";

type Props = {
  frameData: ITFrameForm;
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  managementData: TmanagementData;
  onChangePagination: (page: TablePaginationConfig) => void;
};

export const FrameBillTable: React.FC<Props> = ({
  frameData,
  handdleSelectCar,
  handleSetImageCars,
  managementData,
  onChangePagination,
}) => {
  const handleChangeImage: UploadProps["onChange"] = ({
    fileList: newFileList,
  }) => {
    if (newFileList.length > 6) {
      message.error("อัพโหลดรูปได้ไม่เกิน 6 รูป");
    } else {
      handleSetImageCars(newFileList);
    }
  };
  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: "No",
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
      align: "center",
      render: (billId: string, record: TdataBill) =>
        checkStatusBill(record, billId),
    },
    {
      title: "รหัสลูกค้า",
      dataIndex: "cusId",
      key: "cusId",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "การจัดส่ง",
      dataIndex: "deliveryStatus",
      key: "deliveryStatus",
      render: checkBillStatus,
    },
    {
      title: "วันที่",
      dataIndex: "createdAt",
      key: "createdAt",
      render: formatDateTime,
    },
    {
      title: "เลขที่บิล",
      dataIndex: "billId",
      key: "billId",
    },
    {
      title: "ยอดรวม",
      dataIndex: "totalPrice",
      key: "totalPrice",
      align: "right",
      render: formatNumberWithCommas,
    },
    {
      title: "หมายเหตุ",
      dataIndex: "remark",
      key: "remark",
    },
    {
      title: "สถานะบิล",
      dataIndex: "billStatus",
      key: "billStatus",
      align: "center",
      render: checkBillStatus,
    },
    // {
    //   title: "รายละเอียด",
    //   dataIndex: "billId",
    //   key: "billId",
    //   render: (billId: number, record: TdataBill) => (
    //     <div className=" flex space-x-2">
    //       <Button
    //         size="small"
    //         type="primary"
    //         onClick={() => onClickModal("detail", record)}
    //       >
    //         รายละเอียด
    //       </Button>
    //     </div>
    //   ),
    // },
    // {
    //   title: "#",
    //   dataIndex: "billId",
    //   key: "billId",
    //   render: (billId: number, record: TdataBill) => (
    //     <div className=" flex space-x-2">
    //       <Button
    //         size="small"
    //         type="primary"
    //         onClick={() => showConfirm(billId)}
    //         disabled={
    //           record.billStatus === "CANCEL" || record.billStatus === "COMPLETE"
    //             ? true
    //             : false
    //         }
    //       >
    //         จบบิล
    //       </Button>
    //     </div>
    //   ),
    // },
  ];
  return (
    <ConfigProvider>
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold">รายการบิล</div>
      </Divider>
      <Table columns={columns} onChange={onChangePagination} />
    </ConfigProvider>
  );
};
