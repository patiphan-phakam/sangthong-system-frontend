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
  Space,
  Modal,
  Select,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TbillDetailFilter, TdataBillWithdrawDetailCreate, TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";
import dayjs from "dayjs";
import { ExclamationCircleOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [form] = useForm();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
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
    dataBillWithdraw: null,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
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
      dataBillWithdraw: resBillWithdraw,
    });
  };
  const onSubmitProduct = async (event: TdataBillWithdrawDetailCreate) => {
    console.log(event)
    // setManagementData({
    //   ...managementData,
    //   params: event,
    //   loading: true,
    // });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  const confirm = () => {
    modal.confirm({
      title: "เริ่มเดินบิล",
      icon: <ExclamationCircleOutlined />,
      content: "เริ่มเดินบิล",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      onOk: async () => {
        const dataCreate = {
          billId: params.billid,
          status: "NEW",
        };
        const resStartBill = await billServices.createBillWithdraw(dataCreate);
      },
    });
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" text-1xl">รายละเอียดบิล</div>
            <div>
              <Space>
                <Button
                  type="primary"
                  onClick={confirm}
                  disabled={
                    managementData.dataBillWithdraw === null ? false : true
                  }
                >
                  เริ่มบิล
                </Button>
                <Button
                  type="primary"
                  disabled={
                    managementData.dataBillWithdraw === null ? true : false
                  }
                >
                  บันทึก
                </Button>
              </Space>
            </div>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4} style={{ marginTop: "15px", marginBottom: "15px" }}>
            เบิกบิล
          </Title>
        </div>
        <Form size="small" labelCol={{ sm: 4, md: 6 }}>
          <Row gutter={[20, 0]}>
            <Col span={24} md={8}>
              <Form.Item label="รหัสลูกค้า">
                <Text>{managementData.dataBill?.cusId}</Text>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="ชื่อร้าน">
                <Text>{managementData.dataBill?.billId}</Text>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="เลขที่บิล">
                <Text>{managementData.dataBill?.cusName}</Text>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="วันที่">
                <Text>
                  {dayjs(managementData.dataBill?.createdAt).toString()}
                </Text>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="หมายเหตุ">
                <Text>
                  {dayjs(managementData.dataBill?.createdAt).toString()}
                </Text>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>
      <Card>
        <BillDetailFilter formFilter={formFilter} onSubmitProduct={onSubmitProduct} />
      </Card>
      <Card title="ข้อมูล">
        <BillDetailTable
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
      </Card>

      {contextHolder}
    </Spin>
  );
}
