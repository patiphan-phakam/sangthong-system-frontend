import {
  Avatar,
  Button,
  Divider,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Image,
  Tag,
} from "antd";
import { ColumnType } from "antd/es/table";
import React from "react";
import { ITUsers } from "../common";
import { checkModle } from "@/utils/check-module";
export interface prop {
  dataSource: ITUsers[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const UserTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}) => {
  const moduleUserEdit = checkModle("um-u-e");
  const columns: TableColumnsType<ITUsers> = [
    {
      title: "Image",
      dataIndex: "profileImage",
      key: "profileImage",
      align: "center",
      render: (profileImage) => (
        <div>
          <Avatar
            size={50}
            src={profileImage ? URL.createObjectURL(profileImage) : ""}
          />
        </div>
      ),
    },
    {
      title: "User",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "ชื่อ - สกุล",
      dataIndex: "age",
      key: "age",
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Status",
      dataIndex: "accountStatus",
      key: "accountStatus",
      render: (data: string) =>
        data === "Active" ? (
          <Tag color="blue">Active</Tag>
        ) : (
          <Tag color="red">In Active</Tag>
        ),
    },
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

    {
      title: "Actiion",
      dataIndex: "userId",
      width: "200",
      key: "userId",
      render: (userId: string) => (
        // moduleUserEdit && (
        //   <div className=" flex space-x-2">
        //     <Button
        //       href={`/page/users-management/users/${userId}`}
        //       size="small"
        //       type="primary"
        //     >
        //       Edit
        //     </Button>
        //     {/* <Button
        //     onClick={() => onShowEditModal(id)}
        //     size="small"
        //     danger
        //     type="primary"
        //   >
        //     Delete
        //   </Button> */}
        //   </div>
        // ),
        <div className=" flex space-x-2">
          <Button
            href={`/page/users-management/users/${userId}`}
            size="small"
            type="primary"
          >
            Edit
          </Button>
          {/* <Button
            onClick={() => onShowEditModal(id)}
            size="small"
            danger
            type="primary"
          >
            Delete
          </Button> */}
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
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(data) => data.id}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
export default UserTable;
