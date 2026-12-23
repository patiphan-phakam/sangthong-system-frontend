import { tr } from "@/app/lib/pif/i18n";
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
      title: tr("ลำดับ"),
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
      title: tr("ชื่อ"),
      dataIndex: "firstName",
      key: "firstName",
      sorter: true,
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: tr(" ร้านค้า"),
      dataIndex: "storeName",
      key: "storeName",
      sorter: true,
    },
    {
      title: tr("ประเภทลูกค้า"),
      dataIndex: "cusTypeNo",
      key: "cusTypeNo",
      sorter: true,
    },
    {
      title: tr("รหัสราคา"),
      dataIndex: "cusPriceNo",
      key: "cusPriceNo",
      sorter: true,
    },
    {
      title: tr("อีเมล"),
      dataIndex: "email",
      key: "email",
      sorter: true,
    },
    // {
    //   title: "สถานะ",
    //   dataIndex: "accountStatus",
    //   key: "accountStatus",
    //   render: (data: string) =>
    //     data === "Active" ? (
    //       <Tag color="blue">{tr("ใช้งาน")}</Tag>
    //     ) : (
    //       <Tag color="red">{tr("ไม่ใช้งาน")}</Tag>
    //     ),
    // },
    {
      title: tr("ที่อยู่"),
      dataIndex: "address",
      key: "address",
      sorter: true,
    },
    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createAt",
      key: "createAt",
      sorter: true,
    },
    {
      title: tr("วันที่แก้ไข"),
      dataIndex: "updateAt",
      key: "updateAt",
      sorter: true,
    },

    {
      title: tr("จัดการ"),
      dataIndex: "cusId",
      width: "200",
      key: "cusId",
      render: (cusId: string) => (
        <div className=" flex space-x-2">
          <Button
            href={`/page/customers-management/customers/${cusId}`}
            size="small"
            type="primary"
          >
            {tr("แก้ไข")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        pagination={{ ...pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={"id"}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
export default CustomerTable;
