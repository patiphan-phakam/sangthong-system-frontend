import { Button, Checkbox, Modal, Table, TablePaginationConfig } from "antd";
import React, { useState } from "react";
import { TdataTransport, TmanagementDataDescription } from "../../common";
import { formatDate } from "@/utils";
import Link from "next/link";
import { Key } from "antd/es/table/interface";
type Props = {
  onCloseFrameManagement: () => void;
  selectedFrames: TdataTransport[];
};
export const FrameDescriptionManage: React.FC<Props> = ({
  onCloseFrameManagement,
  selectedFrames,
}) => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) => index + 1,
    },

    {
      title: "ชื่อสายขนส่ง",
      dataIndex: "tptlName",
      key: "tptlName",
    },
  ];
  return (
    <Modal
      title={"จัดการข้อมูลขึ้นโครง"}
      open={true}
      onCancel={onCloseFrameManagement}
      footer={false}
    >
      <Table
        size="small"
        dataSource={selectedFrames}
        columns={columns}
        pagination={false}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
        // rowSelection={rowSelection}
      />
    </Modal>
  );
};
