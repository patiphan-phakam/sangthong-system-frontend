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
  Tabs,
  Select,
  Tag,
} from "antd";
import React, { useEffect, useRef, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import { useParams, useRouter } from "next/navigation";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";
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
import { BillDetailImageForm } from "./components/bill-detail-image-form";
import { BillDetailImagCheck } from "./components/bill-detail-image-check";
import BillCheckServices from "../check/services/bill-check.service";
import { TdataBillCheckImages } from "../check/common/bill-check";
import CustomerServices from "@/app/page/customers-management/customers/services/index.service";
import { TdataBill } from "../../common";
import { ITCustomer } from "@/app/page/frame/common";
import { playAudio } from "../playVoice";

const { Title, Text } = Typography;

export default function PageDetail() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const billPackServices = BillPackServices(useAxiosAuth);
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const customerServices = CustomerServices(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [packForm] = useForm();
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
    const packFristBillPack = await billPackServices.findPackByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!packFristBillPack) {
      await billServices.updateBill(params.billid, {
        billStatus: "INPROGRESS",
        billPackingStatus: "INPROGRESS",
      });
      await billPackServices.createBillPack({
        billId: params.billid,
        status: "INPROGRESS",
      });
      await billPackServices.createManyBillPackDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: tr("แพ็คของ"),
      });
    }
    // กรณีถูกสร้างแล้วแต่ยังเป็น NEW
    if (packFristBillPack.status === "NEW") {
      await billServices.updateBill(params.billid, {
        billPackingStatus: "INPROGRESS",
      });
      await billPackServices.updateBillPack(params.billid, {
        status: "INPROGRESS",
      });
    }

    const resbBillPackDetiil = await billPackServices.findBillPackDetailNoPage({
      billId: params.billid,
    });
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
    if (resBill?.numberCrates) {
      packForm.setFieldValue("numberCrates", resBill.numberCrates);
    }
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

  // const confirm = () => {
  //   modal.confirm({
  //     title: "เริ่มแพ็กของ",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "เริ่มแพ็กของ",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "CREATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "start-bill-pack",
  //       });
  //       await billPackServices.updateBillPack(params.billid, {
  //         status: "INPROGRESS",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billPackingStatus: "INPROGRESS",
  //       });
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const stopBillPack = async () => {
  //   modal.confirm({
  //     title: "ยืนยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยืนยันการหยุด",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "หยุดแพ็กของ",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billPackingStatus: "PAUSE",
  //       });
  //       await billPackServices.updateBillPack(params.billid, {
  //         status: "PAUSE",
  //         completeAt: new Date(),
  //       });
  //       message.success("ดำเนินการแพ็กของสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const resetBillPack = async () => {
  //   modal.confirm({
  //     title: "ยืนยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยืนยันการรีเซ็ต",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "รีเซ็ตแพ็กของ",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billPackingStatus: "NEW",
  //       });
  //       await billPackServices.updateBillPack(params.billid, {
  //         status: "NEW",
  //       });
  //       await billPackServices.resetBillPackDetail(params.billid);
  //       message.success("ดำเนินการแพ็กของสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };

  // const submitBillPack = async () => {
  //   modal.confirm({
  //     title: "ยืนยัน",
  //     icon: <ExclamationCircleOutlined />,
  //     content: "ยืนยันการเบิกแพ็กของ",
  //     okText: "ยืนยัน",
  //     cancelText: "ยกเลิก",
  //     onOk: async () => {
  //       await billPackServices.saveBillPack(params.billid);
  //       await billServices.createBillLog({
  //         billId: params.billid,
  //         action: "UPDATE",
  //         cusId: managementData.dataBill?.cusId,
  //         storeName: managementData.dataBill?.storeName,
  //         detail: "บันทึกแพ็กของ",
  //       });
  //       await billServices.updateBill(params.billid, {
  //         billPackingStatus: "COMPLETE",
  //       });
  //       await billPackServices.updateBillPack(params.billid, {
  //         status: "COMPLETE",
  //         completeAt: new Date(),
  //       });
  //       message.success("ดำเนินการแพ็กของสำเร็จ");
  //       setManagementData({
  //         ...managementData,
  //         loading: true,
  //       });
  //     },
  //   });
  // };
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
      // ดึงจำนวนลังล่าสุดจาก database ตรงๆ ตอนกดพิมพ์ (กันกรณีค่าใน state เก่ากว่าใน DB)
      const resBill = await billServices.findBillById(params.billid);
      const numberCrates = Number(resBill?.numberCrates) || 1;
      const printSection = printRef.current.innerHTML;
      const printContent = Array.from({ length: numberCrates })
        .map(() => printSection)
        .join("");
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(`\n          <html>\n            <head>\n              <title>Print</title>\n              <style>\n                @media print {\n                  @page {\n                    size: A4;\n                    margin: 0;\n                  }\n                  body, html {\n                    width: 100%;\n                    margin: 0;\n                    padding: 0;\n                    font-family: Arial, sans-serif;\n                  }\n                  .print-section {\n                    width: 50mm; /* กำหนดความกว้างเท่ากับ 1/6 ของหน้ากระดาษ A4 */\n                    padding: 10px;\n                    border: 1px solid #000;\n                    box-sizing: border-box;\n                    display: flex;\n                    flex-direction: column;\n                    gap: 8px;\n                    font-size: 12px;\n                    margin: 2mm auto 0; /* จัดกึ่งกลางแนวนอน + เว้นระยะจากขอบบน */\n                    page-break-after: always; /* ขึ้นหน้าใหม่ต่อ 1 ลัง */\n                  }\n                  .print-section:last-child {\n                    page-break-after: auto;\n                  }\n                  .header {\n                    font-size: 16px;\n                    font-weight: bold;\n                    text-align: center;\n                  }\n                  .info-label {\n                    font-size: 12px;\n                    text-transform: uppercase;\n                  }\n                }\n              </style>\n            </head>\n            <body>\n                ${printContent}\n            </body>\n          </html>\n        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const onChangeNumberCrates = async (value: number) => {
    if (value === undefined || value === null) return;
    const resSave = await billServices.updateBill(params.billid, {
      numberCrates: value.toString(),
    });
    if (resSave) {
      message.success(tr("บันทึกจำนวนลังสำเร็จ"));
      setManagementData((prev) => ({
        ...prev,
        dataBill: prev.dataBill
          ? { ...prev.dataBill, numberCrates: value.toString() }
          : prev.dataBill,
      }));
    } else {
      message.error(tr("บันทึกจำนวนลังไม่สำเร็จ"));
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

  async function handleAudioPlayback() {
    try {
      const storeName = managementData.dataBill?.storeName?.replace(
        /[^a-zA-Z0-9ก-ฮะ-์\s]/g,
        ""
      );
      if (storeName) {
        await playAudio(storeName, useAxiosAuth);
        await playAudio(tr("แพ็กของสำเร็จ"), useAxiosAuth);
      }
    } catch (error) {
      console.error("Error handling audio playback:", error);
    }
  }
  const submitBillPack = async (event: { numberCrates: string }) => {
    if (event) {
      const newEvent = { numberCrates: event.numberCrates.toString() };
      const resCrete = await billServices.updateBill(params.billid, newEvent);
      if (resCrete) {
        setManagementData({
          ...managementData,
          loading: true,
        });
        formCrates.resetFields();
        await billPackServices.saveBillPack(params.billid);
        await billServices.createBillLog({
          billId: params.billid,
          action: "UPDATE",
          cusId: managementData.dataBill?.cusId,
          storeName: managementData.dataBill?.storeName,
          detail: tr("บันทึกแพ็คของ"),
        });
        await billServices.updateBill(params.billid, {
          billPackingStatus: "COMPLETE",
        });
        await billPackServices.updateBillPack(params.billid, {
          status: "COMPLETE",
          completeAt: new Date(),
        });
        await handleAudioPlayback();
        message.success(tr("ดำเนินการแพ็กของสำเร็จ"));
        setManagementData({
          ...managementData,
          loading: true,
        });
      } else {
        message.success(tr("ผิดพลาด"));
      }
    }
    router.push("/page/bill-mobile");
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card>
        <div className=" w-full flex justify-center">
          <div className=" text-xl  items-center font-bold">
            {managementData.dataBill?.billId || ""} /{" "}
            {managementData.dataBill?.cusIdMembersoft || ""} :{" "}
            {managementData.dataBill?.storeName || ""}
          </div>
        </div>
        <div className=" w-full flex justify-center mb-3 ">
          {managementData.dataBill?.remark !== "null" ? (
            <Tag color="#cd201f">{managementData.dataBill?.remark}</Tag>
          ) : (
            "-"
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>{tr("รายการทั้งหมด")}{" "}{managementData.dataBill?.billDetail?.length}</div>
          <div>{tr("ราคารวม")}{" "}
            {formatNumberWithCommas(managementData.dataBill?.totalPrice)}{" "}{tr("บาท")}</div>{" "}
          <Form onFinish={submitBillPack} form={packForm}>
            <div>
              <Form.Item
                name={"numberCrates"}
                rules={[{ required: true, message: tr("เลือกค่า") }]}
              >
                <Select
                  allowClear
                  size="small"
                  placeholder={tr("เลือก")}
                  options={Array.from({ length: 150 }, (_, i) => i + 1).map(
                    (number) => ({ value: number })
                  )}
                  onChange={onChangeNumberCrates}
                />
              </Form.Item>
            </div>
            <div>
              <Button type="primary" size="small" htmlType="submit">{tr("บันทึก")}</Button>
            </div>
          </Form>
        </div>
        <Row className="flex justify-start mt-2">
          <Col xs={24} sm={24} md={8} lg={8}>
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={handlePrint}
              danger
            >{tr("พิมพ์")}</Button>
          </Col>
        </Row>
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
      {/* <Modal
        title="จำนวนลัง"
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
              <Button htmlType="submit" type="primary">
                ยืนยัน
              </Button>
              <Button
                onClick={() => {
                  setModalCrates(false), formCrates.resetFields();
                }}
              >
                ยกเลิก
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal> */}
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
