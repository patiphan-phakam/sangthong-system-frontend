import { tr } from "@/app/lib/pif/i18n";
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
  form: FormInstance;
  handleSubmit: (values: any, record: any) => void;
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
  form,
  handleSubmit,
}) => {
  const handleChangeImage: UploadProps["onChange"] = ({
    fileList: newFileList,
  }) => {
    if (newFileList.length > 6) {
      message.error(tr("อัพโหลดรูปได้ไม่เกิน 6 รูป"));
    } else {
      handleSetImageCars(newFileList);
    }
  };
  const columns: TableProps<TFrameDetail>["columns"] = [
    {
      title: tr("ลำดับ"),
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
      title: tr("เลขที่บิล"),
      dataIndex: "billId",
      key: "billId",
      align: "center",
    },
    {
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: tr("จำนวนลัง"),
      dataIndex: "numberCrates",
      key: "numberCrates",
      render: (_, record: any, index) => {
        form.setFieldsValue({
          items: {
            [index]: {
              numberCrates: record.numberCrates,
              remark: record.remark,
            },
          },
        });
        return (
          <Form.Item name={["items", index, "numberCrates"]}>
            <InputNumber min={0} disabled />
          </Form.Item>
        );
      },
    },
    {
      title: tr("หมายเหตุ"),
      dataIndex: "remark",
      key: "remark",
      render: (_, record, index) => (
        <Form.Item name={["items", index, "remark"]}>
          <TextArea
            rows={1}
            placeholder={tr("หมายเหตุ")}
            className="w-full "
            size="small"
          />
        </Form.Item>
      ),
    },
    {
      title: tr("ประเภทการจัดส่ง"),
      dataIndex: "deliveryStatus",
      key: "deliveryStatus",
    },
    {
      title: "",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (_, row, index) => {
        const handleRowSubmit = async () => {
          try {
            const values = await form.validateFields([["items", index]]);
            handleSubmit(values.items[index], row);
          } catch (err) {
            console.warn("❌ Validation failed:", err);
          }
        };

        return (
          <Button onClick={handleRowSubmit} type="primary">{tr("ยืนยัน")}</Button>
        );
      },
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
        pagination={false}
      />
      {/* </SortableContext></DndContext> */}
    </div>
  );
};
