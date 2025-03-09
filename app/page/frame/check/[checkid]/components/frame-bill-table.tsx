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
import { ITFrameForm, TdataBillImages, TFrameDetail } from "../../../common";
import { ColumnType, TablePaginationConfig } from "antd/es/table";
import { TdataBill, TmanagementData } from "../../../common/index";
import { BillDetailImageForm } from "./ิิframe-bill-detail-image";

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
      title: "รหัส",
      dataIndex: "billId",
      key: "billId",
      align: "center",
    },
    {
      title: "ชื่อ",
      dataIndex: "cusName",
      key: "cusName",
    },
    {
      title: "ชำระโดย",
      dataIndex: "",
      key: "",
      render: () => (
        <Select
          size="middle"
          className="w-full"
          value={"เงินสด"}
          options={[
            { value: "เงินสด", label: "เงินสด" },
            { value: "เช็ค", label: "เช็ค" },
            { value: "เครดิต", label: "เครดิต" },
            { value: "รอโอน", label: "เงินสด" },
          ]}
        />
      ),
    },
    {
      title: "ของคืน",
      dataIndex: "",
      key: "",
      render: () => (
        <TextArea
          rows={1}
          placeholder="ของคืน"
          className="w-full "
          size="small"
        />
      ),
    },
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
      title: "จำนวนชื้น",
      dataIndex: "",
      key: "",
      render: () => <InputNumber size="middle" className="w-full" />,
    },
  ];
  return (
    <div>
      {/* {managementData.dataBill.map((item: TdataBill, indexRow) => (
        <Card
          styles={{
            body: { padding: 5 },
            header: { padding: 5 },
          }}
          key={indexRow}
          title={
            <div className=" w-full">
              <div className="flex"></div>
              <div className="w-12/12 text-xs">
                <div className=" grid grid-cols-10">
                  <div className=" col-span-1 text-xs">ลำดับ</div>
                  <div className=" col-span-1 text-xs">รหัส</div>
                  <div className=" col-span-1 text-xs">ชื่อ</div>
                  <div className=" col-span-2 text-xs">ชำระโดย</div>
                  <div className=" col-span-2 text-xs">ของคืน</div>
                  <div className=" col-span-2 text-xs">หมายเหตุ</div>
                  <div className=" col-span-1 text-xs">จำนวนชื้น</div>
                </div>
              </div>
            </div>
          }
        >
          <div className=" w-full">
            <div className="flex "></div>
            <div className="w-12/12 text-xs">
              <div className=" grid grid-cols-10 grid-rows-2">
                <div className=" col-span-1 text-xs">
                  {managementData.pagination.pageSize &&
                  managementData.pagination.current
                    ? managementData.pagination.pageSize *
                        (managementData.pagination.current - 1) +
                      1 +
                      indexRow
                    : 0}
                </div>
                <div className=" col-span-1 text-xs">{item.billId}</div>
                <div className=" col-span-1 text-xs">{item.cusName}</div>
                <div className=" col-span-2 text-xs pr-1">
                  <Select
                    size="small"
                    className="w-full"
                    value={"เงินสด"}
                    options={[
                      { value: "เงินสด", label: "เงินสด" },
                      { value: "เช็ค", label: "เช็ค" },
                      { value: "เครดิต", label: "เครดิต" },
                      { value: "รอโอน", label: "เงินสด" },
                    ]}
                  />
                </div>
                <div className=" col-span-2 text-xs row-span-2 pr-1">
                  <TextArea rows={2} placeholder="ของคืน" />
                </div>
                <div className=" col-span-2 text-xs row-span-2 pr-1">
                  <TextArea rows={2} placeholder="หมายเหตุ" />
                </div>
                <div className=" col-span-1 text-xs">
                  <InputNumber size="small" className=" w-10" />
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))} */}
      <Table
        dataSource={frameDetailData}
        columns={columns}
        scroll={{ x: "max-content" }}
        size="small"
        rowKey={(records) => records.id}
        onChange={onChangePagination}
        pagination={{
          total: frameDetailData.length,
        }}
      />
    </div>
  );
};
