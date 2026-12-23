"use client";
import { tr } from "@/app/lib/pif/i18n";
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
  Modal,
  Space,
  UploadFile,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import { useParams } from "next/navigation";
import { formatDateTimeTh } from "@/utils";
import {
  ExclamationCircleFilled,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { TmanagementDataBillCheck } from "./common/bill-check";
import BillCheckServices from "./services/bill-check.service";
import BillServices from "../../services/bill.service";
import { BillDetailFilter } from "./components/bill-detail-filter";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailImageForm } from "./components/ิิbill-detail-image-form";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [managementData, setManagementData] =
    useState<TmanagementDataBillCheck>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 100,
      },
      params: { billId: params.billid },
      loading: true,
      dataBillCheckDetail: [],
      dataBillCheckDetailCount: 0,
      dataBill: null,
      dataBillCheck: null,
      dataBillCheckImage: [],
    });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const checkFristBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillCheck) {
      await billServices.updateBill(params.billid, {
        billCheckStatus: "NEW",
      });
      await billCheckServices.createBillCheck({
        billId: params.billid,
        status: "NEW",
      });
      await billCheckServices.createManyBillCheckDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เช็คของ",
      });
    }

    const resbBillCheckDetiil = await billCheckServices.findBillCheckDetail(
      { billId: params.billid },
      skip,
      take
    );
    const resBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );

    const billChackImages = await billCheckServices.findCheckImageByBillCheckId(
      resBillCheck.billCheckId
    );
    setManagementData({
      ...managementData,
      dataBillCheckDetail: resbBillCheckDetiil.data,
      dataBillCheckDetailCount: resbBillCheckDetiil.total,
      dataBill: resBill,
      dataBillCheck: resBillCheck || null,
      loading: false,
      dataBillCheckImage: billChackImages,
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
      title: tr("เริ่มเช็คของ"),
      icon: <ExclamationCircleOutlined />,
      content: tr("เริ่มเช็คของ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "CREATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "start-bill-Check",
        });
        await billCheckServices.updateBillCheck(params.billid, {
          status: "INPROGRESS",
        });
        await billServices.updateBill(params.billid, {
          billCheckStatus: "INPROGRESS",
        });
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const stopBillCheck = async () => {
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
          detail: "หยุดเช็คของ",
        });
        await billServices.updateBill(params.billid, {
          billCheckStatus: "PAUSE",
        });
        await billCheckServices.updateBillCheck(params.billid, {
          status: "PAUSE",
          completeAt: new Date(),
        });
        message.success(tr("ดำเนินการเช็คของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const resetBillCheck = async () => {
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
          detail: "รีเซ็ตเช็คของ",
        });
        await billServices.updateBill(params.billid, {
          billCheckStatus: "NEW",
        });
        await billCheckServices.updateBillCheck(params.billid, {
          status: "NEW",
        });
        await billCheckServices.resetBillCheckDetail(params.billid);
        message.success(tr("ดำเนินการเช็คของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const submitBillCheck = async () => {
    const validationFailReason = await billCheckServices.validateEndBillCheck(
      params.billid
    );
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
    modal.confirm({
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการเบิกเช็คของ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "บันทึกเช็คของ",
        });
        await billServices.updateBill(params.billid, {
          billCheckStatus: "COMPLETE",
        });
        await billCheckServices.updateBillCheck(params.billid, {
          status: "COMPLETE",
          completeAt: new Date(),
        });
        message.success(tr("ดำเนินการเช็คของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  async function handleSaveImage(fileList: UploadFile[]) {
    const billCheckId = managementData.dataBillCheck?.billCheckId;
    if (billCheckId) {
      fileList.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);

        await billCheckServices.uploadBillCheckImage(billCheckId, formData);
        setManagementData({
          ...managementData,
          loading: true,
        });
      });
    }
  }

  function handdleDeleteImage(bciId: string): void {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ยืนยันการลบ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        const resDel = await billCheckServices.deleteBillCheckImageByBciId(
          bciId
        );
        if (resDel) {
          message.success(tr("สำเร็จ"));
          setManagementData({
            ...managementData,
            loading: true,
          });
        }
      },
      onCancel() {},
    });
  }

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className=" md:flex md:justify-between space-y-4 ">
            <div className=" text-1xl flex  items-center  mt-2">{tr("รายละเอียดเช็คของ")}</div>
            <div>
              {managementData.dataBillCheck && (
                <Space>
                  <Button
                    type="primary"
                    onClick={confirm}
                    disabled={
                      managementData.dataBillCheck.status === "NEW" ||
                      managementData.dataBillCheck.status === "EDIT" ||
                      managementData.dataBillCheck.status === "PAUSE"
                        ? false
                        : true
                    }
                  >{tr("เริ่มเช็คของ")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillCheck.status === "INPROGRESS"
                        ? false
                        : true
                    }
                    onClick={stopBillCheck}
                  >{tr("หยุด")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillCheck.status === "INPROGRESS" ||
                      managementData.dataBillCheck.status === "COMPLETE"
                        ? false
                        : true
                    }
                    onClick={resetBillCheck}
                  >{tr("รีเซ็ต")}</Button>
                  <Button
                    type="primary"
                    onClick={submitBillCheck}
                    disabled={
                      managementData.dataBillCheck.status === "INPROGRESS"
                        ? false
                        : true
                    }
                  >{tr("บันทึก")}</Button>
                </Space>
              )}
            </div>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4}>{tr("เบิกเช็คของ")}</Title>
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
                label={<div className="font-bold text-base">{tr("ชื่อร้าน")}</div>}
              >
                <Typography className="text-base">{`${managementData.dataBill?.cusName}`}</Typography>
              </Form.Item>
            </Col>

            <Col xs={24} sm={24} md={8} lg={8}>
              <Form.Item
                label={
                  <div className="font-bold text-base">{tr("เลขที่เช็คของ")}</div>
                }
              >
                <Typography className="text-base">{`${managementData.dataBill?.billId}`}</Typography>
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

      <Card title={tr("รูปภาพการเช็คของ")}>
        <BillDetailImageForm
          handleSaveImage={handleSaveImage}
          images={managementData.dataBillCheckImage}
          handdleDeleteImage={handdleDeleteImage}
        />
      </Card>
      {contextHolder}
    </Spin>
  );
}
