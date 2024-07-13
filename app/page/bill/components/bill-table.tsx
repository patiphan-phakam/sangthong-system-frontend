import { Button, Space, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";
import { TdataBill, TmanagementData } from "../common";

type Props = {
  onClickModal: (status: "create" | "edit", record: TdataBill) => void;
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
      dataIndex: "date",
      key: "date",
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
      dataIndex: "marketName",
      key: "marketName",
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
      dataIndex: "sum",
      key: "sum",
      width: "10%",
    },
    {
      title: "Actiion",
      dataIndex: "id",
      width: "20%",
      key: "id",
      fixed: "right",
      render: (id: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Space>
            <Button
              size="small"
              type="primary"
              // onClick={() => onClickModal("edit", record)}
            >
              เบิกบิล
            </Button>
            <Button
              size="small"
              type="primary"
              // onClick={() => onClickModal("edit", record)}
            >
              เช็คของ
            </Button>
            <Button
              size="small"
              type="primary"
              // onClick={() => onClickModal("edit", record)}
            >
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
      dataSource={dataSource}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: 1500 }}
    />
  );
};
