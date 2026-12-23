import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Select,
  Skeleton,
  Table,
  TablePaginationConfig,
  Transfer,
  TransferProps,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import "../css/index.css";
import React from "react";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { ColumnsType } from "antd/es/table";
import { formatDateTh, formatDateTime } from "@/utils";

type Props = {
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
  imageCars: UploadFile[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  onChangSelectLise: (value: string) => void;
  dataBills: { key: string; title: string; description: string }[];
  setTargetKeys: (value: TransferProps["targetKeys"]) => void;
  setSelectedKeys: (value: TransferProps["targetKeys"]) => void;
  targetKeys: TransferProps["targetKeys"];
  selectedKeys: TransferProps["targetKeys"];
  loadingTranfer: boolean;
  onSearchValue: () => void;
  pagination: TablePaginationConfig;
  onTableChange: (pagination: TablePaginationConfig) => void;
};

export const CreateFrameForm: React.FC<Props> = ({
  transportations,
  onChangSelectLise,
  dataBills,
  onSearchValue,
  loadingTranfer,
  pagination,
  onTableChange,
}) => {
  const billColumns: ColumnsType = [
    {
      title: "ลำดับ",
      dataIndex: "no",
      key: "no",
      width: 50,
    },
    {
      title: "รหัสบิล",
      dataIndex: "key",
      key: "key",
      width: 200,
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "title",
      key: "title",
      width: 400,
    },
    {
      title: "สร้างเมื่อ",
      dataIndex: "create_at",
      key: "create_at",
      width: 160,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "บิลวันที่",
      dataIndex: "bill_date",
      key: "bill_date",
      width: 160,
      render: (value: string | null) => (value ? formatDateTime(value) : "-"),
    },
  ];

  return (
    <>
      <div className=" grid md:grid-cols-3 gap-2">
        <Form.Item
          label="เลือกสายขนส่ง :"
          name={"tptlId"}
          className=" m-0"
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Select
            // onChange={(value) => onChangSelectLise(value)}
            options={transportations.map((transpot) => ({
              value: transpot.tptlId,
              label: ` ${transpot.name}`,
            }))}
          />
        </Form.Item>
        <Form.Item
          name={`deliveryType`}
          className="m-0"
          label="ประเภทการจัดส่ง"
        >
          <Select
            placeholder="ประเภทการจัดส่ง"
            allowClear
            mode="multiple"
            options={[
              { value: "ซื้อหน้าร้าน", option: "ซื้อหน้าร้าน" },
              { value: "ขนส่งร้าน", option: "ขนส่งร้าน" },
              { value: "ขนส่งเอกชน", option: "ขนส่งเอกชน" },
              { value: "มารับเอง", option: "มารับเอง" },
              { value: "ส่งรอบเมือง", option: "ส่งรอบเมือง" },
            ]}
          />
        </Form.Item>
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item label="วันที่เริ่ม" name={"startDate"} className=" m-0">
            <DatePicker className="w-full" allowClear />
          </Form.Item>
          <Form.Item label="วันที่สิ้นสุด" name={"endDate"} className=" m-0">
            <DatePicker className="w-full" allowClear />
          </Form.Item>
        </div>
      </div>
      <div className=" grid grid-cols-1">
        <Form.Item className=" flex justify-end  m-1">
          <Button type="primary" onClick={onSearchValue}>
            ค้นหา
          </Button>
        </Form.Item>
      </div>
      <Table scroll={{ x: "max-content" }}
        columns={billColumns}
        dataSource={dataBills}
        loading={loadingTranfer}
        pagination={pagination}
        onChange={onTableChange}
      />
    </>
  );
};
