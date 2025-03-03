import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TdataModule, TmanagementData } from "../common";

type Props = {
  onClickModal: (status: "create" | "edit", record: TdataModule) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const ModuleTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
}) => {
  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      width: "30%",
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      width: "30%",
    },
    {
      title: "createAt",
      dataIndex: "createAt",
      key: "createAt",
      width: "10%",
    },
    {
      title: "updateAt",
      dataIndex: "updateAt",
      key: "updateAt",
      width: "10%",
    },
    {
      title: "Action",
      dataIndex: "id",
      width: "20%",
      key: "id",
      render: (id: number, record: TdataModule) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("edit", record)}
          >
            Edit
          </Button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={managementData.dataModule}
        columns={columns}
        pagination={managementData.pagination}
        onChange={onChangePagination}
        rowKey={(data, index?: number) => data.id}
      />
    </div>
  );
};
