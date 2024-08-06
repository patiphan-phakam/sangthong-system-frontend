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
  DatePicker,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TbillDetailFilter, TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";
import dayjs from "dayjs";
import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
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
    dataBill: null,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resBill = await billServices.findBillById(params.billid);
    const resbillDetailAll = await billServices.findBillDetails(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataBillDetail: resbillDetailAll.data,
      dataBillDetailCount: resbillDetailAll.total,
      dataBill: resBill,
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
          <div className="flex justify-between ">
            <div className=" text-1xl">รายละเอียดบิล</div>
            <Button type="primary">บันทึก</Button>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4} style={{ marginTop: "15px", marginBottom: "15px" }}>
            แพ็กของ
          </Title>
        </div>
        <Form size="small" labelCol={{ span: 6 }} wrapperCol={{ span: 18 }}>
          <Row gutter={[2, 0]}>
            <Col lg={20} md={20} sm={24}>
              <Row gutter={[2, 0]}>
                <Col xs={24} sm={24} md={12} lg={12}>
                  <Form.Item
                    label={
                      <div className="font-bold text-base">{`รหัสลูกค้า`}</div>
                    }
                  >
                    <Typography className="text-base">{`${managementData.dataBill?.cusId}`}</Typography>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={24} md={12} lg={12}>
                  <Form.Item
                    label={
                      <div className="font-bold text-base">{`เลขที่บิล`}</div>
                    }
                  >
                    <Typography className="text-base">{`${managementData.dataBill?.billId}`}</Typography>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={24} md={12} lg={12}>
                  <Form.Item
                    label={
                      <div className="font-bold text-base">{`ชื่อลูกค้า`}</div>
                    }
                  >
                    <Typography className="text-base">{`${managementData.dataBill?.cusName}`}</Typography>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={24} md={12} lg={12}>
                  <Form.Item
                    label={
                      <div className="font-bold text-base">{`วันที่`}</div>
                    }
                  >
                    <Typography className="text-base">{`${formatDateTimeTh(
                      managementData?.dataBill?.createdAt
                    )}`}</Typography>
                  </Form.Item>
                </Col>
              </Row>
            </Col>
            <Col lg={4} md={4} sm={24}>
              <Col span={24} className="flex justify-center">
                <Image
                  width={100}
                  src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
                />
              </Col>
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
