import {
  Button,
  Divider,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
} from "antd";
import { ColumnType } from "antd/es/table";
import React from "react";
import { ITCustomer } from "../common";
export interface prop {
  dataSource: ITCustomer[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const CustomerTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}) => {
  const columns: TableColumnsType<ITCustomer> = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      render: (values: number, records: ITCustomer, index: number) => {
        if (pagination.current && pagination.pageSize) {
          return pagination.pageSize * (pagination.current - 1) + 1 + index;
        }
        return null;
      },
    },
    {
      title: " Membersoft",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: "ชื่อ",
      dataIndex: "firstName",
      key: "firstName",
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: " ร้านค้า",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "ประเภทลูกค้า",
      dataIndex: "cusTypeNo",
      key: "cusTypeNo",
    },
    {
      title: "รหัสราคา",
      dataIndex: "cusPriceNo",
      key: "cusPriceNo",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    // {
    //   title: "Status",
    //   dataIndex: "accountStatus",
    //   key: "accountStatus",
    //   render: (data: string) =>
    //     data === "Active" ? (
    //       <Tag color="blue">Active</Tag>
    //     ) : (
    //       <Tag color="red">In Active</Tag>
    //     ),
    // },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
    },
    {
      title: "Create Date",
      dataIndex: "createAt",
      key: "createAt",
    },
    {
      title: "Update Date",
      dataIndex: "updateAt",
      key: "updateAt",
    },

    // {
    //   title: "Action",
    //   dataIndex: "customerId",
    //   width: "200",
    //   key: "customerId",
    //   render: (customerId: string) => (
    //     <div className=" flex space-x-2">
    //       <Button
    //         href={`/page/customers-management/customers/${customerId}`}
    //         size="small"
    //         type="primary"
    //       >
    //         Edit
    //       </Button>
    //       {/* <Button
    //         onClick={() => onShowEditModal(id)}
    //         size="small"
    //         danger
    //         type="primary"
    //       >
    //         Delete
    //       </Button> */}
    //     </div>
    //   ),
    // },
  ];

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={"id"}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
export default CustomerTable;
