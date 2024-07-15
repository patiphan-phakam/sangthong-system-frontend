"use client";
import {
  Button,
  Card,
  Col,
  Collapse,
  Divider,
  Form,
  Input,
  Row,
  Spin,
  TablePaginationConfig,
  message,
  Image,
  Typography,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TbillDetailFilter, TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";

const { Title } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
    status: "NEW" | "INPROGRESS" | "CLOSE";
  }>();
  const [form] = useForm();
  const [formFilter] = useForm();
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: { billId: params.billid },
    loading: true,
    dataBillDetail: [],
    dataBillDetailCount: 0,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resbillAll = await billServices.findBillDetails(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataBillDetail: resbillAll.data,
      dataBillDetailCount: resbillAll.total,
    });
  };
  const onFilter = async (event: TbillDetailFilter) => {
    setManagementData({
      ...managementData,
      params: event,
      loading: true,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" text-1xl">รายละเอียดบิล</div>
            {/* <Button type="primary" onClick={() => onClickModal("create", null)}>
              Add
            </Button> */}
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4} style={{ marginTop: "15px", marginBottom: "15px" }}>
            {params.status === "NEW"
              ? "เบิกบิล"
              : params.status === "INPROGRESS"
              ? "เช็คสินค้า"
              : "แพ็กของ"}
          </Title>
        </div>
        <Form size="small" labelCol={{ sm: 4, md: 6 }}>
          <Row gutter={[20, 0]}>
            <Col span={12} md={9}>
              <Form.Item label="รหัสลูกค้า">
                <Input readOnly />
              </Form.Item>
              <Form.Item label="เลขที่บิล">
                <Input readOnly />
              </Form.Item>
            </Col>
            <Col span={12} md={9}>
              <Form.Item label="ชื่อลูกค้า">
                <Input readOnly />
              </Form.Item>
              <Form.Item label="วันที่">
                <Input readOnly />
              </Form.Item>
            </Col>
            <Col span={12} md={6}>
              <Image
                width={150}
                src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
              />
            </Col>
          </Row>
        </Form>
      </Card>
      <Card title="ค้นหาข้อมูล">
        <BillDetailFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card title="ข้อมูล">
        <BillDetailTable
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
