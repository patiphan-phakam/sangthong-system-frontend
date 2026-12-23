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
  InputNumber,
} from "antd";
import React, { useEffect, useRef, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import { useParams } from "next/navigation";
import { formatDateTimeTh } from "@/utils";
import {
  ExclamationCircleFilled,
  ExclamationCircleOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import { TmanagementDataBillPack } from "./common/bill-pack";
import BillServices from "../../services/bill.service";
import { BillDetailFilter } from "./components/bill-detail-filter";
import { BillDetailTable } from "./components/bill-detail-table";
import BillPackServices from "./services/bill-pack.service";
import { BillDetailImageForm } from "./components/ิิbill-detail-image-form";
import { BillDetailImagCheck } from "./components/ิิbill-detail-image-check";
import BillCheckServices from "../inprogress/services/bill-check.service";
import { TdataBillCheckImages } from "../inprogress/common/bill-check";
import CustomerServices from "@/app/page/customers-management/customers/services/index.service";
import { TdataBill } from "../../common";
import { ITCustomer } from "@/app/page/frame/common";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billPackServices = BillPackServices(useAxiosAuth);
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const customerServices = CustomerServices(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [modalCrates, setModalCrates] = useState(false);
  const [formFilter] = useForm();
  const [formCrates] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const printRef = useRef<HTMLDivElement>(null);
  const [managementData, setManagementData] = useState<TmanagementDataBillPack>(
    {
      pagination: {
        total: 0,
        current: 1,
        pageSize: 100,
      },
      params: { billId: params.billid },
      loading: true,
      dataBillPackDetail: [],
      dataBillPackDetailCount: 0,
      dataBill: null,
      dataBillPack: null,
      dataBillPackImage: [],
    }
  );
  const [billCheckImages, setBillCheckImages] = useState<
    TdataBillCheckImages[]
  >([]);
  const [billCheckDetail, setBillCheckDetail] = useState<TdataBill>({
    id: 0,
    billId: "undefined",
    cusId: "undefined",
    cusIdMembersoft: "undefined",
    cusName: "undefined",
    storeName: "undefined",
    totalPrice: 0,
    remark: "undefined",
    billStatus: "NEW",
    billWithdrawStatus: "undefined",
    billCheckStatus: "undefined",
    billPackingStatus: "undefined",
    packingStatus: "undefined",
    paymentType: "undefined",
    paymentPeriod: "undefined",
    shippingAddress: "undefined",
    createdAt: "undefined",
    updatedAt: "undefined",
    billDetail: [],
  });
  const [customer, setCustomer] = useState<ITCustomer>({
    id: 0,
    cusId: "undefined",
    titleName: "undefined",
    firstName: "undefined",
    lastName: "undefined",
    storeName: "undefined",
    cusIdMembersoft: "undefined",
    cusPriceNo: "undefined",
    address: "undefined",
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const PackFristBillPack = await billPackServices.findPackByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!PackFristBillPack) {
      await billServices.updateBill(params.billid, {
        billPackingStatus: "NEW",
      });
      await billPackServices.createBillPack({
        billId: params.billid,
        status: "NEW",
      });
      await billPackServices.createManyBillPackDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: tr("แพ็กของ"),
      });
    }

    const resbBillPackDetiil = await billPackServices.findBillPackDetail(
      { billId: params.billid },
      skip,
      take
    );
    const resBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );

    const resCustomer = await customerServices.findCustomerByCustomerId(
      resBill.cusId
    );
    const billChackImages = await billCheckServices.findCheckImageByBillCheckId(
      resBillCheck.billCheckId
    );
    setBillCheckImages(billChackImages);
    const resBillPack = await billPackServices.findPackByBillId(params.billid);
    const billPackImages = await billPackServices.findPackImageByBillPackId(
      resBillPack.billPackId
    );
    setBillCheckDetail(resBill);
    setCustomer(resCustomer);
    setManagementData({
      ...managementData,
      dataBillPackDetail: resbBillPackDetiil.data,
      dataBillPackDetailCount: resbBillPackDetiil.total,
      dataBill: resBill,
      dataBillPack: resBillPack || null,
      loading: false,
      dataBillPackImage: billPackImages,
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
      title: tr("เริ่มแพ็กของ"),
      icon: <ExclamationCircleOutlined />,
      content: tr("เริ่มแพ็กของ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        await billServices.createBillLog({
          billId: params.billid,
          action: "CREATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: "start-bill-pack",
        });
        await billPackServices.updateBillPack(params.billid, {
          status: "INPROGRESS",
        });
        await billServices.updateBill(params.billid, {
          billPackingStatus: "INPROGRESS",
        });
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const stopBillPack = async () => {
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
          detail: tr("หยุดแพ็กของ"),
        });
        await billServices.updateBill(params.billid, {
          billPackingStatus: "PAUSE",
        });
        await billPackServices.updateBillPack(params.billid, {
          status: "PAUSE",
          completeAt: new Date(),
        });
        message.success(tr("ดำเนินการแพ็กของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const resetBillPack = async () => {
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
          detail: tr("รีเซ็ตแพ็กของ"),
        });
        await billServices.updateBill(params.billid, {
          billPackingStatus: "NEW",
        });
        await billPackServices.updateBillPack(params.billid, {
          status: "NEW",
        });
        await billPackServices.resetBillPackDetail(params.billid);
        message.success(tr("ดำเนินการแพ็กของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };

  const submitBillPack = async () => {
    modal.confirm({
      title: tr("ยืนยัน"),
      icon: <ExclamationCircleOutlined />,
      content: tr("ยืนยันการเบิกแพ็กของ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        await billPackServices.saveBillPack(params.billid);
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: tr("บันทึกแพ็กของ"),
        });
        await billServices.updateBill(params.billid, {
          billPackingStatus: "COMPLETE",
        });
        await billPackServices.updateBillPack(params.billid, {
          status: "COMPLETE",
          completeAt: new Date(),
        });
        message.success(tr("ดำเนินการแพ็กของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      },
    });
  };
  async function handleSaveImage(fileList: UploadFile[]) {
    const billPackId = managementData.dataBillPack?.billPackId;
    if (billPackId) {
      fileList.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);

        await billPackServices.uploadBillPackImage(billPackId, formData);
        setManagementData({
          ...managementData,
          loading: true,
        });
      });
    }
  }

  function handdleDeleteImage(bpiId: string): void {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ยืนยันการลบ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        const resDel = await billPackServices.deleteBillPackImageByBpiId(bpiId);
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

  const handlePrint = async () => {
    if (customer && printRef.current) {
      const printContent = printRef.current.innerHTML;
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(`\n          <html>\n            <head>\n              <title>Print</title>\n              <style>\n                @media print {\n                  @page {\n                    size: A4;\n                    margin: 0;\n                  }\n                  body, html {\n                    width: 100%;\n                    height: 100%;\n                    margin: 0;\n                    padding: 0;\n                    font-family: Arial, sans-serif;\n                    display: flex;\n                    justify-content: center;\n                    align-items: flex-start; /* จัดให้ชิดขอบบน */\n                  }\n                  .print-section {\n                    width: 50mm; /* กำหนดความกว้างเท่ากับ 1/6 ของหน้ากระดาษ A4 */\n                    padding: 10px;\n                    border: 1px solid #000;\n                    box-sizing: border-box;\n                    display: flex;\n                    flex-direction: column;\n                    gap: 8px;\n                    font-size: 12px;\n                    margin-top: 2mm; /* เพิ่มระยะห่างจากขอบบนกระดาษเล็กน้อย */\n                  }\n                  .header {\n                    font-size: 16px;\n                    font-weight: bold;\n                    text-align: center;\n                  }\n                  .info-label {\n                    font-size: 12px;\n                    text-transform: uppercase;\n                  }\n                }\n              </style>\n            </head>\n            <body>\n                ${printContent}\n            </body>\n          </html>\n        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const onFinishCrates = async (event: { numberCrates: number }) => {
    if (event) {
      const newEvent = { numberCrates: event.numberCrates.toString() };
      const resCrete = await billServices.updateBill(params.billid, newEvent);
      if (resCrete) {
        message.success(tr("สำเร็จ"));
      }
      setManagementData({
        ...managementData,
        loading: true,
      });
      formCrates.resetFields();
    }
    setModalCrates(false);
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="md:flex md:justify-between space-y-4">
            <div className=" text-1xl  items-center mt-2">{tr("รายละเอียดแพ็กของ")}</div>
            <div>
              {managementData.dataBillPack && (
                <Space>
                  <Button
                    type="primary"
                    onClick={confirm}
                    disabled={
                      managementData.dataBillPack.status === "NEW" ||
                      managementData.dataBillPack.status === "EDIT" ||
                      managementData.dataBillPack.status === "PAUSE"
                        ? false
                        : true
                    }
                  >{tr("เริ่มแพ็กของ")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillPack.status === "INPROGRESS"
                        ? false
                        : true
                    }
                    onClick={stopBillPack}
                  >{tr("หยุด")}</Button>
                  <Button
                    type="primary"
                    disabled={
                      managementData.dataBillPack.status === "INPROGRESS" ||
                      managementData.dataBillPack.status === "COMPLETE"
                        ? false
                        : true
                    }
                    onClick={resetBillPack}
                  >{tr("รีเซ็ต")}</Button>
                  <Button
                    type="primary"
                    onClick={submitBillPack}
                    // disabled={
                    //   managementData.dataBillPack.status === "INPROGRESS"
                    //     ? false
                    //     : true
                    // }
                  >{tr("บันทึก")}</Button>
                  <Button
                    type="primary"
                    onClick={() => {
                      formCrates.setFieldValue(
                        "numberCrates",
                        billCheckDetail.numberCrates
                      ),
                        setModalCrates(true);
                    }}
                    // disabled={
                    //   managementData.dataBillPack.status === "INPROGRESS"
                    //     ? false
                    //     : true
                    // }
                  >{tr("กำหนดลังแพ็กของ")}</Button>
                </Space>
              )}
            </div>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4}>{tr("เบิกแพ็กของ")}</Title>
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
                  <div className="font-bold text-base">{tr("เลขที่แพ็กของ")}</div>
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
          <Row>
            <Col xs={24} sm={24} md={8} lg={8}>
              <Button
                size="small"
                icon={<PrinterOutlined />}
                onClick={handlePrint}
                danger
              >{tr("พิมพ์")}</Button>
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
        <BillDetailImagCheck images={billCheckImages} />
      </Card>

      <Card title={tr("รูปภาพการแพ็กของ")}>
        <BillDetailImageForm
          handleSaveImage={handleSaveImage}
          images={managementData.dataBillPackImage}
          handdleDeleteImage={handdleDeleteImage}
        />
      </Card>
      {contextHolder}
      <Modal
        title={tr("จำนวนลัง")}
        open={modalCrates}
        footer={[]}
        onCancel={() => {
          setModalCrates(false), formCrates.resetFields();
        }}
      >
        <Form form={formCrates} onFinish={onFinishCrates}>
          <Form.Item name={"numberCrates"}>
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item className=" flex justify-center">
            <Space>
              <Button htmlType="submit" type="primary">{tr("ยืนยัน")}</Button>
              <Button
                onClick={() => {
                  setModalCrates(false), formCrates.resetFields();
                }}
              >{tr("ยกเลิก")}</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      <div hidden>
        <div ref={printRef} className="print-section">
          <div className="print-section">
            <div>
              <span className="header">{tr("รหัสลูกค้า:")}{" "}{customer.cusIdMembersoft}
              </span>
            </div>
            <div>
              <span className="header">{tr("ชื่อร้าน:")}{" "}{customer.storeName}</span>
            </div>
            <div>
              <span className="header">{tr("จำนวนลัง:")}{" "}
                {managementData && managementData.dataBill?.numberCrates
                  ? managementData.dataBill?.numberCrates.toString()
                  : "0"}{" "}{tr("ลัง")}</span>
            </div>
            <div>
              <span className="info-label">{tr("ที่อยู่:")}{" "}{customer.address}</span>
            </div>
          </div>
        </div>
      </div>
    </Spin>
  );
}
