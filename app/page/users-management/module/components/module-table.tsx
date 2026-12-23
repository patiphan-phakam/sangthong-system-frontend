import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TdataModule, TmanagementData } from "../common";
import { formatDateTimeTh } from "@/utils";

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
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (id: number, row: TdataModule, index: number) => {
        if (
          managementData.pagination.current &&
          managementData.pagination.pageSize
        ) {
          return (
            managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            1 +
            index
          );
        }
        return null;
      },
    },
    {
      title: tr("ชื่อ"),
      dataIndex: "name",
      key: "name",
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "description",
      key: "description",
    },
    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createAt",
      key: "createAt",
      render: (_: Date) => formatDateTimeTh(_),
    },
    {
      title: tr("วันที่แก้ไข"),
      dataIndex: "updateAt",
      key: "updateAt",
      render: (_: Date) => formatDateTimeTh(_),
    },
    {
      title: tr("จัดการ"),
      dataIndex: "id",
      key: "id",
      render: (id: number, record: TdataModule) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("edit", record)}
          >
            {tr("แก้ไข")}
          </Button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <Table scroll={{ x: "max-content" }}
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
