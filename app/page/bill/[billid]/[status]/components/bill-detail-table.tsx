import { Button, Space, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";

export const BillDetailTable: React.FC = () => {
  const columns: TableProps<any>["columns"] = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
    },
    {
      title: "รหัส",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
    },
    {
      title: "รายการ",
      dataIndex: "billId",
      key: "billId",
      width: "10%",
    },
    {
      title: "รูป",
      dataIndex: "cusId",
      key: "cusId",
      width: "15%",
    },
    {
      title: "จำนวน",
      dataIndex: "storeName",
      key: "storeName",
      width: "10%",
    },
    {
      title: "หน่วย",
      dataIndex: "cusName",
      key: "cusName",
      width: "10%",
    },
    {
      title: "ราคา",
      dataIndex: "totalPrice",
      key: "totalPrice",
      width: "10%",
    },
    {
      title: "จำนวนหน่วย",
      dataIndex: "totalPrice",
      key: "totalPrice",
      width: "10%",
    },
    {
      title: "สถานะเช็คของ",
      dataIndex: "billId",
      width: "20%",
      key: "billId",
      fixed: "right",
      render: (billId: number, record: any) => (
        <div className=" flex space-x-2">
          <Space>
            <Button size="small" type="primary" href={`bill/${billId}/NEW`}>
              เบิกบิล
            </Button>
            <Button
              size="small"
              type="primary"
              href={`bill/${billId}/INPROGRESS`}
            >
              เช็คของ
            </Button>
            <Button size="small" type="primary" href={`bill/${billId}/CLOSE`}>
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
      dataSource={[]}
      columns={columns}
      // pagination={managementData.pagination}
      // onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: 1500 }}
    />
  );
};
