import { tr } from "@/app/lib/pif/i18n";
import {
  Avatar,
  Button,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
  Tooltip,
} from "antd";
import React from "react";
import { ITypeCarActivitylog } from "../common";
import { CarActivityLogModalDetail } from "./car-activity-log-modal-detail";

export interface prop {
  dataSource: ITypeCarActivitylog[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (
    form: ITypeCarActivitylog | undefined,
    status: boolean
  ) => void;
  onShowDeleteModal: (carId: string | undefined) => void;
}

export const CarActivityLogTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
  onShowEditModal,
  onShowDeleteModal,
}): React.ReactElement => {
  const columns: TableColumnsType<ITypeCarActivitylog> = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      fixed: "left",
      align: "center",
      width: "5%",
      render: (value: number, row: ITypeCarActivitylog, index: number) => {
        return (
          index +
          1 +
          (Number(pagination.current) - 1) * Number(pagination.pageSize)
        );
      },
    },
    {
      title: tr("ชื่อรถยนต์"),
      dataIndex: "carName",
      key: "id",
    },
    {
      title: tr("ชื่อการจัดการ"),
      dataIndex: "activityName",
      key: "id",
    },
    {
      title: tr("ชื่อผู้ใช้"),
      dataIndex: "username",
      key: "id",
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "detail",
      key: "detail",
    },
    {
      title: tr("หมายเหตุ"),
      dataIndex: "note",
      key: "note",
    },
    // {
    //   title: "การจัดการ",
    //   dataIndex: "id",
    //   width: "10%",
    //   key: "id",
    //   fixed: "right",
    //   align: "center",
    //   render: (id: number, row: ITypeCarActivitylog) => (
    //     <div className=" flex space-x-2 justify-center">
    //       <Button
    //         onClick={() => onShowEditModal(row, true)}
    //         size="small"
    //         type="primary"
    //       >
    //         {`แก้ไข`}
    //       </Button>
    //       <Button
    //         onClick={() => onShowDeleteModal(row.aclId)}
    //         size="small"
    //         danger
    //         type="primary"
    //       >
    //         {`ลบ`}
    //       </Button>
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
        pagination={{ ...pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={(e: ITypeCarActivitylog) => e.id}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
