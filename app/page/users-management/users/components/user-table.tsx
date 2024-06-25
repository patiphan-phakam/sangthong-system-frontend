import { Divider, Table, TablePaginationConfig } from "antd";
import React from "react";
export interface prop {
  dataSource:any[]
  pagination :TablePaginationConfig;
  onChangePagination:(pagination:TablePaginationConfig)=>void;
}
const UserTable:React.FC<prop>=({ dataSource,pagination ,onChangePagination})=>{
  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Age',
      dataIndex: 'age',
      key: 'age',
    },
    {
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
    },
  ];
  return (
    <>
      <Table dataSource={dataSource} columns={columns} pagination={pagination} onChange={onChangePagination} />
    </>
  );
}
export default UserTable