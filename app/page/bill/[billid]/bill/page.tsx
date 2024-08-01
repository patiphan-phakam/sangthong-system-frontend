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
import {
  TbillDetailFilter,
  TdataBillWithdraw,
  TdataBillWithdrawDetailCreate,
  TmanagementDataDetail,
} from "../../common";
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
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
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
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);

    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "NEW",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "NEW",
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: managementData.dataBill?.cusId,
        storeName: managementData.dataBill?.storeName,
        detail: "เบิคบิล",
      });
    }

    const resbBillWithDrawDetiil = await billServices.findBillWithDrawDetail(
      { billId: params.billid },
      skip,
      take
    );
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    setManagementData({
      ...managementData,
      dataBillWithDrawDetail: resbBillWithDrawDetiil.data,
      dataBillWithDrawDetailCount: resbBillWithDrawDetiil.total,
      dataBill: resBill,
      dataBillWithdraw: resBillWithdraw || null,
      loading: false,
    });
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
        await billServices.createBillLog({
          billId: params.billid,
          action: "CREATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "start bill withdraw",
        });
        await billServices.updateBillWithdraw(params.billid, {
          status: "INPROGRESS",
        });
        await billServices.updateBill(params.billid, {
          billWithdrawStatus: "INPROGRESS",
        });
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const stopBillWithdraw = async () => {
    modal.confirm({
      title: "ยินยัน",
      icon: <ExclamationCircleOutlined />,
      content: "ยินยันการหยุด",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "หยุดบิล",
        });
        await billServices.updateBill(params.billid, {
          billWithdrawStatus: "PAUSE",
        });
        await billServices.updateBillWithdraw(params.billid, {
          status: "PAUSE",
          completeAt: new Date(),
        });
        message.success("ดำเนินการเบิลบิลสำเร็จ");
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const resetBillWithdraw = async () => {
    modal.confirm({
      title: "ยินยัน",
      icon: <ExclamationCircleOutlined />,
      content: "ยินยันการรีเซ็ต",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "รีเซ็ตบิล",
        });
        await billServices.updateBill(params.billid, {
          billWithdrawStatus: "NEW",
        });
        await billServices.updateBillWithdraw(params.billid, {
          status: "NEW",
        });
        await billServices.resetBillWithdrawDetail(params.billid);
        message.success("ดำเนินการเบิลบิลสำเร็จ");
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const submitBillWithdraw = async () => {
    const validationFailReason = await billServices.validateEndBillWithDraw(
      params.billid
    );
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
    modal.confirm({
      title: "ยินยัน",
      icon: <ExclamationCircleOutlined />,
      content: "ยินยันการเบิกบิล",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "บันทึกบิล",
        });
        await billServices.updateBill(params.billid, {
          billWithdrawStatus: "COMPLETE",
        });
        await billServices.updateBillWithdraw(params.billid, {
          status: "COMPLETE",
          completeAt: new Date(),
        });
        message.success("ดำเนินการเบิลบิลสำเร็จ");
        setManagementData({
          ...managementData,
          loading: true,
        });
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
              {managementData.dataBillWithdraw && (
                <Space>
                  <Button
                    type="primary"
                    onClick={confirm}
                    disabled={
                      managementData.dataBillWithdraw.status === "NEW" ||
                      managementData.dataBillWithdraw.status === "EDIT" ||
                      managementData.dataBillWithdraw.status === "PAUSE"
                        ? false
                        : true
                    }
                  >
                    เริ่มบิล
                  </Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS"
                        ? false
                        : true
                    }
                    onClick={stopBillWithdraw}
                  >
                    หยุด
                  </Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS" ||
                      managementData.dataBillWithdraw.status === "COMPLETE"
                        ? false
                        : true
                    }
                    onClick={resetBillWithdraw}
                  >
                    รีเซ็ต
                  </Button>
                  <Button
                    type="primary"
                    onClick={submitBillWithdraw}
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS"
                        ? false
                        : true
                    }
                  >
                    บันทึก
                  </Button>
                </Space>
              )}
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
                <Text>{managementData.dataBill?.cusName}</Text>
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="เลขที่บิล">
                <Text>{managementData.dataBill?.billId}</Text>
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
                <Text>{managementData.dataBill?.remark}</Text>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>
      <Card>
        <BillDetailFilter
          formFilter={formFilter}
          managementData={managementData}
          setManagementData={setManagementData}
        />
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
