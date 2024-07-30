import {
  Col,
  Divider,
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
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      render: (value: number, row: TdataBillDetail, index: number) => index + 1,
    },
    {
      title: "สถานะ",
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
      title: "รหัสสินค้า",
      dataIndex: "proId",
      key: "proId",
    },
    {
      title: "ชื่อสินค้า",
      dataIndex: "proName",
      key: "proName",
    },
    {
      title: "จำนวน",
      dataIndex: "proNum",
      key: "proNum",
      align: "right",
    },
    {
      title: "หน่วย",
      dataIndex: "proUnit",
      key: "proUnit",
    },
    {
      title: "ราคาต่อหน่วย",
      dataIndex: "proPrice",
      key: "proPrice",
      align: "right",
    },
    {
      title: "ราคารวมต่อสินค้า",
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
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
        <div className="font-bold text-xl underline">{`รายละเอียดบิล`}</div>
      }
    >
      <div className="mt-5">
        <Row gutter={[8, 8]} className="flex justify-start">
          <Col xs={24} sm={24} md={10} className="flex justify-start">
            <Space>
              <Typography className="font-bold text-base">
                {`รหัสลูกค้า:`}
              </Typography>
              <Typography className="text-base">{`${form?.cusId}`}</Typography>
            </Space>
          </Col>
          <Col xs={24} sm={24} md={14} className="flex justify-start">
            <Space>
              <Typography className="font-bold text-base">
                {`เลขที่บิล:`}
              </Typography>
              <Typography className="text-base">{`${form?.billId}`}</Typography>
            </Space>
          </Col>
        </Row>
      </div>
      <div className="mt-5">
        <Row gutter={[8, 8]} className="flex justify-start">
          <Col xs={24} sm={24} md={10} className="flex justify-start">
            <Space>
              <Typography className="font-bold text-base">
                {`ชื่อลูกค้า:`}
              </Typography>
              <Typography className="text-base">{`${form?.cusName}`}</Typography>
            </Space>
          </Col>
          <Col xs={24} sm={24} md={14} className="flex justify-start">
            <Space>
              <Typography className="font-bold text-base">
                {`วันที่:`}
              </Typography>
              <Typography className="text-base">{`${formatDateTimeTh(
                form?.createdAt
              )}`}</Typography>
            </Space>
          </Col>
        </Row>
      </div>
      <div className="mt-5">
        <Row gutter={[8, 8]} className="flex justify-start">
          <Col xs={24} sm={24} md={10} className="flex justify-start">
            <Space>
              <Typography className="font-bold text-base">
                {`ชื่อร้าน:`}
              </Typography>
              <Typography className="text-base">{`${form?.storeName}`}</Typography>
            </Space>
          </Col>
          <Col xs={24} sm={24} md={14}>
            <Space>
              <Typography className="font-bold text-base">
                {`หมายเหตุ:`}
              </Typography>
              <Typography className="text-base">{`${form?.remark}`}</Typography>
            </Space>
          </Col>
        </Row>
      </div>
      <Divider orientation="left" plain>
        {`ตารางสินค้า`}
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
