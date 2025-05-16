import {
  Col,
  Divider,
  Form,
  FormInstance,
  Modal,
  Row,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Typography,
} from "antd";
import React from "react";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { formatDateTimeTh } from "@/utils";
import { TmanagementDataReportBill, TReportBillDetail } from "../common";

type Props = {
  formDetail: FormInstance;
  setModalDetailStatus: (status: boolean) => void;
  modalDetailStatus: boolean;
};

export const ReportDetail: React.FC<Props> = ({
  formDetail,
  setModalDetailStatus,
  modalDetailStatus,
}) => {
  return (
    <Modal
      open={modalDetailStatus}
      footer={[]}
      onCancel={() => setModalDetailStatus(false)}
      style={{ top: 30 }}
      width={900}
      title={
        <div className="font-bold text-xl underline">{`รายละเอียดบิล`}</div>
      }
    >
      <Form labelCol={{ span: 6 }} wrapperCol={{ span: 18 }}>
        <Row gutter={[2, 0]}>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{`วันที่`}</div>}
            >
              <Typography className="text-base">{`${formDetail.getFieldValue(
                "date"
              )}`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{`เวลา`}</div>}
            >
              <Typography className="text-base">{`${formDetail.getFieldValue(
                "time"
              )}`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{`action`}</div>}
            >
              <Typography className="text-base">{`${formDetail.getFieldValue(
                "action"
              )}`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{`ชื่อจริง`}</div>}
            >
              <Typography className="text-base">{`${formDetail.getFieldValue(
                "name"
              )}`}</Typography>
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Form.Item
              label={<div className="font-bold text-base">{`ชื่อเล่น`}</div>}
            >
              <Typography className="text-base">{`${formDetail.getFieldValue(
                "nickName"
              )}`}</Typography>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
