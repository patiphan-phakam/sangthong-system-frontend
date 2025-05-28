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
import { FilterValue, SorterResult } from "antd/es/table/interface";
export interface prop {
  dataSource: ITCustomer[];
  pagination: TablePaginationConfig;
  onChangePagination: (
    pagination: TablePaginationConfig,
    filters: Record<string, FilterValue | null>,
    sorter: SorterResult<ITCustomer> | SorterResult<ITCustomer>[]
  ) => void;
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
      sorter: true,
    },
    {
      title: "ชื่อ",
      dataIndex: "firstName",
      key: "firstName",
      sorter: true,
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: " ร้านค้า",
      dataIndex: "storeName",
      key: "storeName",
      sorter: true,
    },
    {
      title: "ประเภทลูกค้า",
      dataIndex: "cusTypeNo",
      key: "cusTypeNo",
      sorter: true,
    },
    {
      title: "รหัสราคา",
      dataIndex: "cusPriceNo",
      key: "cusPriceNo",
      sorter: true,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      sorter: true,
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
      sorter: true,
    },
    {
      title: "Create Date",
      dataIndex: "createAt",
      key: "createAt",
      sorter: true,
    },
    {
      title: "Update Date",
      dataIndex: "updateAt",
      key: "updateAt",
      sorter: true,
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
