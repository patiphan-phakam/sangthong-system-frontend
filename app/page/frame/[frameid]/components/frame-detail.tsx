import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Divider,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Table,
  TableProps,
  Upload,
  UploadFile,
  UploadProps,
  Image,
  Row,
  Col,
} from "antd";
import React, { useState } from "react";
import { checkBillStatus } from "@/utils/check-status";
import { formatDateTime, formatNumberWithCommas } from "@/utils";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { now } from "next-auth/client/_utils";
import dayjs from "dayjs";
import {
  ITFrameForm,
  TFrameCarImage,
  TFrameDetail,
  TmanagementData,
} from "../../common";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import TransportServices from "@/app/page/transportation-line/services/index.service";
import { useSession } from "next-auth/react";
import FrameService from "../../services/index.service";

type Props = {
  framTotal: number;
  frameData: ITFrameForm;
  imageCars: TFrameCarImage[];
  managementData: TmanagementData;
  setManagementData: (managementData: TmanagementData) => void;
  frameDetailData: TFrameDetail[];
  setFrameManagementStatus: (status: boolean) => void;
};

export const FrameDetail: React.FC<Props> = ({
  framTotal,
  frameData,
  imageCars,
  managementData,
  setManagementData,
  frameDetailData,
  setFrameManagementStatus,
}) => {
  const [formAdd] = useForm();
  const { data: session } = useSession();
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const transportServices = TransportServices(useAxiosAuth);
  const [dataSource, setDataSource] = useState<
    {
      bill_id: string;
      cus_id_membersoft: string;
      store_name: string;
      create_at: string;
    }[]
  >([]);
  const [loading, setLoading] = useState<boolean>(false);

  const uploadButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>{tr("อัปโหลด")}</div>
    </button>
  );

  const beforUploadImageFiles = (file: RcFile) => {
    return false;
  };

  const showModal = () => {
    setIsModalOpen(true);
  };

  const handleOk = async () => {
    if (
      frameDetailData.filter((item) => item.billId === dataSource[0].bill_id)
        .length > 0
    )
      return message.warning(tr("มีเลขที่บิลนี้อยู่แล้ว"));
    const frameId = frameData.frameId;
    if (frameId) {
      await frameServices.createFrameDetail({
        frame: {
          connect: {
            frameId: frameId,
          },
        },
        billId: dataSource[0].bill_id,
        cusIdMembersoft: dataSource[0].cus_id_membersoft,
        level: Number(framTotal) + 1,
        userId: session?.user.userId,
      });
    }
    message.success(tr("สำเร็จ"));
    formAdd.resetFields();
    setDataSource([]);
    setManagementData({ ...managementData, loading: true });
    setIsModalOpen(false);
  };

  const handleCancel = () => {
    formAdd.resetFields();
    setDataSource([]);
    setIsModalOpen(false);
  };

  const onSearch = async (form: { billId: string }) => {
    setLoading(true);
    const result = await transportServices.findListBillByBillId(form.billId);
    setDataSource(result);
    setLoading(false);
  };

  const columns: TableProps<{
    bill_id: string;
    cus_id_membersoft: string;
    store_name: string;
    create_at: string;
  }>["columns"] = [
    {
      title: tr("เลขที่บิล"),
      dataIndex: "bill_id",
      key: "bill_id",
      align: "center",
    },
    {
      title: tr("รหัสร้าน"),
      dataIndex: "cus_id_membersoft",
      key: "cus_id_membersoft",
      align: "center",
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "store_name",
      key: "store_name",
    },
  ];

  return (
    <ConfigProvider theme={{ components: { Form: { itemMarginBottom: 1 } } }}>
      <div className=" flex justify-end ">
        <Button type="primary" onClick={showModal}>{tr("เพิ่ม")}</Button>
        <Button onClick={() => setFrameManagementStatus(true)}>{tr("แก้ไข")}</Button>
      </div>
      <Form className="pl-4">
        <Row gutter={[8, 8]}>
          <Col span={12}>
            <Form.Item label={tr("วันที่ :")} name={"date"}>
              <span> {dayjs(frameData.createdAt).format("DD/MM/YYYY")}</span>
            </Form.Item>
          </Col>
          {/* <Col span={12}>
            <Form.Item label="รถ :">
              <span>{frameData.carName}</span>
            </Form.Item>
          </Col> */}
          <Col span={12}>
            <Form.Item label={tr("สายขนส่ง :")}>
              <span>{frameData.tptlName}</span>
            </Form.Item>
          </Col>
          {/* <Col span={12}>
            <Form.Item label="ทะเบียนรถ :">
              <span>{frameData.carRegistration}</span>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="เลขไมค์ :" name={"carMileage"}>
              <span>{frameData.carMileage}</span>
            </Form.Item>
          </Col> */}
        </Row>
      </Form>
      {/* <div className="pl-4">
        <div className="mb-2">รูปภาพรถ :</div>
        <div className=" flex gap-2">
          {imageCars &&
            imageCars.map((img) => (
              <div className="flex h-25">
                <Image
                  style={{ width: 100 }}
                  src={
                    img.image
                      ? `${process.env.BACKEND_URL}/api/public/frame/car/${img.image}`
                      : "error"
                  }
                  fallback="data:image/png;base64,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"
                />
              </div>
            ))}
        </div>
      </div> */}
      <Modal
        title={tr("เพิ่มข้อมูล")}
        closable={{ "aria-label": "Custom Close Button" }}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
      >
        <Form name="basic" form={formAdd} onFinish={onSearch}>
          <Form.Item
            label={tr("เลขที่บิล")}
            name="billId"
            rules={[{ required: true, message: tr("กรุณากรอก เลขที่บิล!") }]}
          >
            <Input />
          </Form.Item>
          <div className=" flex justify-end">
            <Form.Item>
              <Button type="primary" htmlType="submit" className=" m-2">
                {tr("ค้นหา")}
              </Button>
            </Form.Item>
          </div>
          <Table
            loading={loading}
            dataSource={dataSource}
            columns={columns}
            rowKey="id"
            scroll={{ x: "max-content" }}
            size="small"
            pagination={false}
          />
        </Form>
      </Modal>
    </ConfigProvider>
  );
};
