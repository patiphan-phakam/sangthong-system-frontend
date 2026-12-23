import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Image,
  Popconfirm,
  InputNumber,
  Select,
} from "antd";
import React, { useEffect } from "react";
import {
  TBillProducts,
  TdataBillWithDrawDetail,
  TmanagementDataDetail,
} from "../../common";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";

type Props = {
  billProducts: TBillProducts[];
  productDetailNoti: {
    proUnit: boolean;
    proNum: boolean;
  }[];
  removeProductItems: (index: number) => void;
  // onChangePagination: (pagination: TablePaginationConfig) => void;
  updateBillProductsNum: (index: number, value: string | number | null) => void;
  onSelectProductUnit: (index: number, unitId: string | number | null) => void;
};
export const BillDetailTable: React.FC<Props> = ({
  billProducts,
  productDetailNoti,
  removeProductItems,
  updateBillProductsNum,
  // onChangePagination,
  onSelectProductUnit,
}) => {
  const columns: TableProps<TBillProducts>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      width: 10,
      render: (proId: string, record, index: number) => index + 1,
    },

    {
      title: tr("รหัสสินค้า"),
      dataIndex: "proId",
      key: "proId",
      width: 20,
    },
    {
      title: tr("ชื่อสินค้า"),
      dataIndex: "nameThai",
      key: "nameThai",
      width: 50,
    },

    {
      title: tr("หน่วย"),
      dataIndex: "proUnit",
      key: "proUnit",
      width: 50,
      render: (proId: string, record, index: number) => (
        <Select
          status={
            productDetailNoti && !productDetailNoti[index].proUnit
              ? "error"
              : undefined
          }
          className=" w-full"
          onSelect={(unitId) => onSelectProductUnit(index, unitId)}
          options={record.unitList.map((unit) => ({
            value: unit.id,
            label: unit.unitName,
          }))}
        />
      ),
    },
    {
      title: tr("จำนวน"),
      dataIndex: "proNum",
      key: "proNum",
      width: 10,
      render: (proId: string, record, index: number) => (
        <div>
          <InputNumber
            min={0}
            status={
              productDetailNoti && !productDetailNoti[index].proNum
                ? "error"
                : undefined
            }
            onChange={(value: string | number | null) =>
              updateBillProductsNum(index, value)
            }
          />
        </div>
      ),
    },
    {
      title: tr("ราคาต่อหน่วย"),
      dataIndex: "proPrice",
      key: "proPrice",
      width: 20,
      render: (proPrice: number, record, index: number) => proPrice,
    },
    {
      title: tr("ราคารวมต่อสินค้า"),
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
      width: 20,
    },
    {
      title: tr("ลบ"),
      dataIndex: "id",
      key: "id",
      width: 10,
      render: (proId: string, record, index: number) => (
        <Popconfirm
          title={tr("ลบสินค้า")}
          description={tr("ต้องการลบสินค้า ?")}
          onConfirm={() => removeProductItems(index)}
          // onCancel={cancel}
          okText={tr("ยืนยัน")}
          cancelText={tr("ยกเลิก")}
        >
          <Button type="link" danger>{tr("ลบ")}</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={billProducts}
      pagination={false}
      columns={columns}
      // pagination={managementData.pagination}
      // onChange={onChangePagination}
      // rowKey={(data, index?: number) => data.id}
      scroll={{ x: 1500 }}
    />
  );
};
