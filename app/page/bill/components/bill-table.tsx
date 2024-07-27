import { Button, Space, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";
import { TdataBill, TmanagementData } from "../common";

type Props = {
  onClickModal: (status: "detail", record: TdataBill) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const BillTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
}) => {
  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: "No",
      dataIndex: "id",
      key: "id",
      width: "5%",
    },
    {
      title: "วันที่",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "15%",
    },
    {
      title: "รหัสบิล",
      dataIndex: "billId",
      key: "billId",
      width: "15%",
    },
    {
      title: "รหัสลูกค้า",
      dataIndex: "cusId",
      key: "cusId",
      width: "15%",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
      width: "10%",
    },
    {
      title: "ชื่อผู้สั่ง",
      dataIndex: "cusName",
      key: "cusName",
      width: "10%",
    },
    {
      title: "ยอดรวม",
      dataIndex: "totalPrice",
      key: "totalPrice",
      width: "10%",
    },
    {
      title: "หมายเหตุ",
      dataIndex: "remark",
      key: "remark",
      width: "10%",
    },
    {
      title: "รายละเอียด",
      dataIndex: "billId",
      width: "5%",
      key: "billId",
      fixed: "right",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("detail", record)}
          >
            รายละเอียด
          </Button>
        </div>
      ),
    },
    {
      title: "สถานะ",
      dataIndex: "billId",
      width: "20%",
      key: "billId",
      fixed: "right",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Space>
            <Button size="small" type="primary" href={`bill/${billId}/bill`}>
              เบิกบิล
            </Button>
            <Button
              size="small"
              type="primary"
              href={`bill/${billId}/inprogress`}
            >
              เช็คของ
            </Button>
            <Button size="small" type="primary" href={`bill/${billId}/pack`}>
              แพ็กของ
            </Button>
          </Space>
        </div>
      ),
    },
  ];

  const dataSource = [
    {
      id: 1,
      date: "2024-07-20",
      billId: "string",
      cusId: "string",
      marketName: "string",
      cusName: "string",
      sum: 20,
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBill}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: 1500 }}
    />
  );
};
