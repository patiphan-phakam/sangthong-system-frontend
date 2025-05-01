import {
  Button,
  Form,
  FormInstance,
  InputNumber,
  Select,
  Table,
  TableProps,
  UploadFile,
} from "antd";
import React from "react";
import { ITFrameForm, TFrameDetail } from "../../../common";
import { TablePaginationConfig } from "antd/es/table";
import { TdataBill, TmanagementData } from "../../../common/index";
import { optionNumber } from "@/app/common";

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
  handleSubmit: (values: any, status: string) => void;
};

export const FrameBillTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  frameDetailData,
  form,
  handleSubmit,
}) => {
  const handleClickSubmit = (value: any, frameId: string) => {
    handleSubmit(value, frameId);
  };
  const columns: TableProps<TFrameDetail>["columns"] = [
    {
      title: "No",
      dataIndex: "frameId",
      key: "frameId",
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
      title: "รหัสสินค้า",
      dataIndex: "billId",
      key: "billId",
      align: "center",
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "จำนวนชื้น",
      dataIndex: "frameId",
      key: "frameId",
      render: (_, row, index) => (
        <Form.Item name={["items", index, "quantity"]}>
          <InputNumber placeholder="Please Input" className="w-full" />
        </Form.Item>
      ),
    },
    {
      title: "จำนวนคลัง",
      dataIndex: "frameId",
      key: "frameId",
      render: (_, row, index) => (
        <Form.Item name={["items", index, "stock"]}>
          <InputNumber placeholder="Please Input" className="w-full" />
        </Form.Item>
      ),
    },
    {
      title: "กรอกแถว",
      dataIndex: "frameId",
      key: "frameId",
      render: (_, row, index) => (
        <div className="flex justify-start items-end gap-2">
          <Form.Item name={["items", index, "row-1"]} className="w-full">
            <Select placeholder="Please Select" options={optionNumber} />
          </Form.Item>
          {`.`}
          <Form.Item name={["items", index, "row-2"]} className="w-full">
            <Select placeholder="Please Select" options={optionNumber} />
          </Form.Item>
        </div>
      ),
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
            handleClickSubmit(values.items[index], row.frameId);
          } catch (err) {
            console.warn("❌ Validation failed:", err);
          }
        };

        return (
          <Button onClick={handleRowSubmit} type="primary">
            ยืนยัน
          </Button>
        );
      },
    },
  ];
  return (
    <div className="p-1 ">
      <Table
        dataSource={frameDetailData}
        columns={columns}
        scroll={{ x: "max-content" }}
        size="small"
        rowKey={(records) => records.frameId}
        onChange={onChangePagination}
        pagination={{
          total: frameDetailData.length,
        }}
      />
      <div className="flex justify-end">
        <Button type="primary">ยืนยัน</Button>
      </div>
    </div>
  );
};
