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
  Tag,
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
import { ITFrameForm, TdataBillImages, TFrameDetail } from "../../common";
import { ColumnType, TablePaginationConfig } from "antd/es/table";
import { TdataBill, TmanagementData } from "../../common/index";
import { BillDetailImageForm } from "./ิิframe-bill-detail-image";
import { DndContext } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";

const { TextArea } = Input;

type Props = {
  billSuccess: string[];
  frameData: ITFrameForm;
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  managementData: TmanagementData;
  onChangePagination: (page: TablePaginationConfig) => void;
  handleActionBill: (billId: string, status: string) => void;
  onClickBillModal: (billId: number, record: TdataBill) => void;
  handleSaveImage: (billId: number, fileList: UploadFile[]) => void;
  handdleDeleteImage: (bciId: string) => void;
  frameDetailData: TFrameDetail[];
};

export const FrameBillTable: React.FC<Props> = ({
  billSuccess,
  frameData,
  handdleSelectCar,
  handleSetImageCars,
  managementData,
  onChangePagination,
  handleActionBill,
  onClickBillModal,
  handleSaveImage,
  handdleDeleteImage,
  frameDetailData,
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
  const columns: TableProps<TFrameDetail>["columns"] = [
    {
      title: "No",
      dataIndex: "id",
      key: "id",
      render: (id: number, row: TFrameDetail, index: number) => {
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
      title: "เลขที่บิล",
      dataIndex: "billId",
      key: "billId",
      align: "center",
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "จำนวนลัง",
      dataIndex: "proNum",
      key: "proNum",
      render: () => <InputNumber min={0} />,
    },
    // {
    //   title: "ชำระโดย",
    //   dataIndex: "",
    //   key: "",
    //   render: () => (
    //     <Select
    //       size="middle"
    //       className="w-full"
    //       value={"เงินสด"}
    //       options={[
    //         { value: "เงินสด", label: "เงินสด" },
    //         { value: "เช็ค", label: "เช็ค" },
    //         { value: "เครดิต", label: "เครดิต" },
    //         { value: "รอโอน", label: "เงินสด" },
    //       ]}
    //     />
    //   ),
    // },
    // {
    //   title: "ของคืน",
    //   dataIndex: "",
    //   key: "",
    //   render: () => (
    //     <TextArea
    //       rows={1}
    //       placeholder="ของคืน"
    //       className="w-full "
    //       size="small"
    //     />
    //   ),
    // },
    {
      title: "หมายเหตุ",
      dataIndex: "",
      key: "",
      render: () => (
        <TextArea
          rows={1}
          placeholder="หมายเหตุ"
          className="w-full "
          size="small"
        />
      ),
    },
    {
      title: "ประเภทการจัดส่ง",
      dataIndex: "deliveryStatus",
      key: "deliveryStatus",
    },
  ];
  return (
    <div>
      {/* <DndContext 
        modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}
        >
        <SortableContext 
        // items={dataSource.map((i) => i.key)} strategy={verticalListSortingStrategy}
          > */}
      <Table
        dataSource={frameDetailData}
        columns={columns}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="small"
        onChange={onChangePagination}
        pagination={{
          total: frameDetailData.length,
        }}
      />
      {/* </SortableContext></DndContext> */}
    </div>
  );
};
