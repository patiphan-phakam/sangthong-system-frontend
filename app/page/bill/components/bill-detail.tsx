import { tr } from "@/app/lib/pif/i18n";
import {
  Col,
  Divider,
  Form,
  Modal,
  Row,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Typography,
} from "antd";
import React from "react";
import { TdataBillDetail, TmanagementData } from "../common";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { formatDateTimeTh } from "@/utils";

type Props = {
  managementData: TmanagementData;
  form: any;
  onCancelModal: () => void;
  dataBillDetail: any;
};

export const BillDetail: React.FC<Props> = ({
  managementData,
  form,
  onCancelModal,
  dataBillDetail,
}) => {
  const columns: TableProps<TdataBillDetail>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (value: number, row: TdataBillDetail, index: number) => index + 1,
    },
    {
      title: tr("สถานะ"),
      dataIndex: "status",
      key: "status",
      render: (value) =>
        value ? (
          <CheckCircleFilled style={{ color: "green" }} />
        ) : (
          <CloseCircleFilled style={{ color: "red" }} />
        ),
    },
    {
      title: tr("รหัสสินค้า"),
      dataIndex: "proId",
      key: "proId",
    },
    {
      title: tr("ชื่อสินค้า"),
      dataIndex: "proName",
      key: "proName",
    },
    {
      title: tr("จำนวน"),
      dataIndex: "proNum",
      key: "proNum",
      align: "right",
    },
    {
      title: tr("หน่วย"),
      dataIndex: "proUnit",
      key: "proUnit",
    },
    {
      title: tr("ราคาต่อหน่วย"),
      dataIndex: "proPrice",
      key: "proPrice",
      align: "right",
    },
    {
      title: tr("ราคารวมต่อสินค้า"),
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
      align: "right",
    },
    {
      title: tr("ส่วนลด"),
      dataIndex: "discount",
      key: "discount",
      align: "right",
    },
  ];
  return (
    <Modal
      open={managementData.statusModal}
      footer={[]}
      onCancel={onCancelModal}
      style={{ top: 30 }}
      width={900}
      title={
        <div className="font-bold text-xl underline">{tr("รายละเอียดบิล")}</div>
      }
    >
      <Form labelCol={{ span: 6 }} wrapperCol={{ span: 18 }}>
        <Row gutter={[2, 0]}>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("รหัสลูกค้า")}</div>}
            >
              <Typography className="text-base">{`${
                form?.cusIdMembersoft ?? form?.cusIdMembersoft
              }`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("เลขที่บิล")}</div>}
            >
              <Typography className="text-base">{`${
                form?.billId ?? form?.billId
              }`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("ชื่อลูกค้า")}</div>}
            >
              <Typography className="text-base">{`${
                form?.cusName ?? form?.cusName
              }`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("วันที่")}</div>}
            >
              <Typography className="text-base">{`${formatDateTimeTh(
                form?.createdAt ?? form?.createdAt
              )}`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("ชื่อร้าน")}</div>}
            >
              <Typography className="text-base">{`${
                form?.storeName ?? form?.storeName
              }`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{tr("หมายเหตุ")}</div>}
            >
              <Typography className="text-base">{`${
                form?.remark ? form?.remark : "-"
              }`}</Typography>
            </Form.Item>
          </Col>
        </Row>
      </Form>
      <Divider orientation="left" plain>
        {tr("ตารางสินค้า")}
      </Divider>
      <div className="mt-5">
        <Table
          dataSource={dataBillDetail}
          columns={columns}
          rowKey={(e) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
      </div>
    </Modal>
  );
};
