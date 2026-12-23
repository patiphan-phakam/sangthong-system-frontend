import { tr } from "@/app/lib/pif/i18n";
import {
  Col,
  ConfigProvider,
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
import React, { useState } from "react";
import { TdataBillDetail, TmanagementData } from "../common";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { formatDateTimeTh } from "@/utils";

type Props = {
  managementData: TmanagementData;
  form: any;
  onCancelModal: () => void;
  dataBillDetail: any;
  setPaginationDetail: (data: any) => void;
  paginationDetail: any;
};

export const BillDetail: React.FC<Props> = ({
  managementData,
  form,
  onCancelModal,
  dataBillDetail,
  setPaginationDetail,
  paginationDetail,
}) => {
  const [loadingTable, setloadingTable] = useState<boolean>(false);

  const layout = {
    labelCol: {
      xs: { span: 8 },
      sm: { span: 8 },
      md: { span: 8 },
      lg: { span: 8 },
    },
    wrapperCol: {
      xs: { span: 16 },
      sm: { span: 16 },
      md: { span: 16 },
      lg: { span: 16 },
    },
  };
  const columns: TableProps<TdataBillDetail>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (value: number, row: TdataBillDetail, index: number) => {
        if (paginationDetail.current && paginationDetail.pageSize) {
          return (
            paginationDetail.pageSize * (paginationDetail.current - 1) +
            1 +
            index
          );
        }
        return null;
      },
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

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setloadingTable(true);
    setPaginationDetail({ ...pagination });
    setloadingTable(false);
  };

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
      <ConfigProvider theme={{ components: { Form: { itemMarginBottom: 2 } } }}>
        <Form {...layout}>
          <Row gutter={[2, 0]}>
            <Col xs={24} sm={12} md={12} lg={12}>
              <Form.Item
                label={
                  <div className="font-bold text-base">{tr("รหัสลูกค้า")}</div>
                }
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
                label={
                  <div className="font-bold text-base">{tr("ชื่อลูกค้า")}</div>
                }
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
      </ConfigProvider>
      <Divider orientation="left" plain>
        {tr("ตารางสินค้า")}
      </Divider>
      <div className="mt-5">
        <Table
          dataSource={dataBillDetail}
          columns={columns}
          rowKey={(e) => e.id}
          size="small"
          onChange={onChangePagination}
          scroll={{ x: "max-content" }}
          pagination={{
            defaultPageSize: 100,
            total: dataBillDetail?.length,
            showSizeChanger: false,
            current: paginationDetail.current,
          }}
          loading={loadingTable}
        />
      </div>
    </Modal>
  );
};
