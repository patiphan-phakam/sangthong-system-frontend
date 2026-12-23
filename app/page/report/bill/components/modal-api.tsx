import { tr } from "@/app/lib/pif/i18n";
import {
  Col,
  Form,
  FormInstance,
  Modal,
  Row,
  Table,
  TableProps,
  Typography,
} from "antd";
import React from "react";
import { formatDateTimeTh } from "@/utils";
import { TReportBillApiDetail } from "../common";

type Props = {
  dataReportApi: TReportBillApiDetail[];
  setModalApiStatus: (status: boolean) => void;
  modalApiStatus: boolean;
};

export const ReportBillApiDetail: React.FC<Props> = ({
  dataReportApi,
  setModalApiStatus,
  modalApiStatus,
}) => {
  const columns: TableProps<TReportBillApiDetail>["columns"] = [
    {
      title: tr("วันที่"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: formatDateTimeTh,
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "detail",
      key: "createdAt",
    },
  ];

  return (
    <Modal
      open={modalApiStatus}
      footer={[]}
      onCancel={() => setModalApiStatus(false)}
      style={{ top: 30 }}
      width={1000}
      title={
        <div className="font-bold text-xl underline">{tr("รายละเอียดบิล")}</div>
      }
    >
      <Table
        scroll={{ x: " max-content" }}
        columns={columns}
        pagination={false}
        dataSource={dataReportApi}
        rowKey={`id`}
      />
    </Modal>
  );
};
