import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TdataTransport, TmanagementData } from "../common";

type Props = {
  onClickModal: (status: "create" | "edit", record: TdataTransport) => void;
  onManageLine: (tptlId: string) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const TransportTable: React.FC<Props> = ({
  onClickModal,
  onManageLine,
  managementData,
  onChangePagination,
}) => {
  const columns = [
    {
      title: "No",
      dataIndex: "name",
      key: "name",
      width: "10%",
      render: (id: number, record: TdataTransport, index: number) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? (managementData.pagination.current - 1) *
              managementData.pagination.pageSize +
            index +
            1
          : "",
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      width: "30%",
    },
    {
      title: "Level",
      dataIndex: "level",
      key: "level",
      width: "10%",
    },
    {
      title: "Create Date",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
    },
    {
      title: "Update Date",
      dataIndex: "updatedAt",
      key: "updatedAt",
      width: "10%",
    },
    {
      title: "View",
      dataIndex: "tptlId",
      key: "tptlId",
      width: "10%",
      render: (tptlId: string) => (
        <Button type="link" href={`/page/transportation-line/${tptlId}`}>
          Show
        </Button>
      ),
    },
    {
      title: "Actiion",
      dataIndex: "id",
      width: "20%",
      key: "id",
      render: (id: number, record: TdataTransport) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("edit", record)}
          >
            Edit
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => onManageLine(record.tptlId)}
          >
            Manage
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataTransport}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
    />
  );
};
