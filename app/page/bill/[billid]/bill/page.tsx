"use client";
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Col,
  Form,
  Row,
  Spin,
  TablePaginationConfig,
  message,
  Typography,
  Space,
  Modal,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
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
        cusId: resBill.cusId,
        storeName: resBill.storeName,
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
      title: tr("เริ่มเดินบิล"),
      icon: <ExclamationCircleOutlined />,
      content: tr("เริ่มเดินบิล"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "CREATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "start-bill-withdraw",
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
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการหยุด"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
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
        message.success(tr("ดำเนินการเบิลบิลสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const resetBillWithdraw = async () => {
    modal.confirm({
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการรีเซ็ต"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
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
        message.success(tr("ดำเนินการเบิลบิลสำเร็จ"));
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
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการเบิกบิล"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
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
        message.success(tr("ดำเนินการเบิลบิลสำเร็จ"));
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
          <div className="md:flex md:justify-between space-y-4">
            <div className=" text-1xl   items-center  mt-2">{tr("รายละเอียดบิล")}</div>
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
                  >{tr("เริ่มบิล")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS"
                        ? false
                        : true
                    }
                    onClick={stopBillWithdraw}
                  >{tr("หยุด")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS" ||
                      managementData.dataBillWithdraw.status === "COMPLETE"
                        ? false
                        : true
                    }
                    onClick={resetBillWithdraw}
                  >{tr("รีเซ็ต")}</Button>
                  <Button
                    type="primary"
                    onClick={submitBillWithdraw}
                    disabled={
                      managementData.dataBillWithdraw.status === "INPROGRESS"
                        ? false
                        : true
                    }
                  >{tr("บันทึก")}</Button>
                </Space>
              )}
            </div>
          </div>
        }
        // styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4}>{tr("เบิกบิล")}</Title>
        </div>
        <Form size="small" labelCol={{ span: 6 }} wrapperCol={{ span: 18 }}>
          <Row gutter={[2, 0]}>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={
                  <div className="font-bold text-base">{tr("รหัสลูกค้า")}</div>
                }
              >
                <Typography className="text-base">{`${
                  managementData.dataBill?.cusIdMembersoft
                    ? managementData.dataBill?.cusIdMembersoft
                    : `-`
                }`}</Typography>
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={<div className="font-bold text-base">{tr("เลขที่บิล")}</div>}
              >
                <Typography className="text-base">{`${managementData.dataBill?.billId}`}</Typography>
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={<div className="font-bold text-base">{tr("ชื่อร้าน")}</div>}
              >
                <Typography className="text-base">{`${managementData.dataBill?.cusName}`}</Typography>
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={<div className="font-bold text-base">{tr("วันที่")}</div>}
              >
                <Typography className="text-base">{`${formatDateTimeTh(
                  managementData?.dataBill?.createdAt
                )}`}</Typography>
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={<div className="font-bold text-base">{tr("หมายเหตุ")}</div>}
              >
                <Typography className="text-base">{`${managementData.dataBill?.remark}`}</Typography>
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
      <Card title={tr("ข้อมูล")}>
        <BillDetailTable
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
      </Card>

      {contextHolder}
    </Spin>
  );
}
