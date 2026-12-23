"use client";

import {
  Input,
  Table,
  Form,
  Card,
  Spin,
  Modal,
  Image,
  FormInstance,
  Row,
  Col,
  Divider,
  Badge,
  Typography,
  Space,
  Avatar,
  Tooltip,
} from "antd";
import React from "react";
import {
  TBillCheckImages,
  TDriverDetail,
  TDriverDetailBillImage,
} from "../common";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";
import {
  ShoppingBagIcon,
  PackageIcon,
  CreditCardIcon,
  PenToolIcon,
  RotateCcwIcon,
  ImageIcon,
  DollarSignIcon,
  CalendarIcon,
  UserIcon,
  HashIcon,
  CheckCircleIcon,
  PackageCheckIcon,
  TruckIcon,
  HandCoinsIcon,
  UndoIcon,
} from "lucide-react";

const { Title, Text } = Typography;

type Props = {
  setManageModal: (value: { status: false; dataSource: TDriverDetail }) => void;
  manageModal: { status: boolean; dataSource: TDriverDetail };
  formModal: FormInstance;
};

// Icon Wrapper Component
const IconWrapper: React.FC<{
  children: React.ReactNode;
  className?: string;
  color?: string;
}> = ({ children, className = "w-5 h-5", color = "text-blue-600" }) => (
  <div className={`${className} ${color}`}>{children}</div>
);

// Enhanced Form Item with Icon
const FormItemWithIcon: React.FC<{
  icon: React.ReactNode;
  label: string;
  name: string | string[];
  className?: string;
  children?: React.ReactNode;
}> = ({ icon, label, name, className = "", children }) => (
  <Form.Item
    name={name}
    className={`mb-4 ${className}`}
    label={
      <div className="flex items-center gap-2 text-gray-700 font-medium">
        {icon}
        <span>{label}</span>
      </div>
    }
  >
    {children || (
      <Input
        readOnly
        className="border-gray-200 hover:border-blue-400 focus:border-blue-500 transition-all duration-200 rounded-lg h-11 bg-gray-50"
      />
    )}
  </Form.Item>
);

// Image Gallery Component
const ImageGallery: React.FC<{
  images: any[];
  pathPrefix: string;
  title: string;
  icon: React.ReactNode;
  color: string;
}> = ({ images, pathPrefix, title, icon, color }) => (
  <div
    className={`p-4 rounded-xl border-2 border-dashed ${color} bg-gradient-to-br from-gray-50 to-white`}
  >
    <div className="flex items-center gap-2 mb-3">
      {icon}
      <Text strong className="text-gray-700">
        {title}
      </Text>
      {/* <Badge
        count={images?.length || 0}
        showZero
        color={color.includes("blue") ? "#1890ff" : "#52c41a"}
      /> */}
    </div>

    {images && images.length > 0 ? (
      <div className="flex flex-wrap gap-3">
        {images.map((item: any, index: number) => (
          <div key={item.id || index} className="relative group">
            <div className="p-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border">
              <Image
                width={80}
                height={80}
                src={
                  item.image
                    ? `${process.env.BACKEND_URL}/api/public/${pathPrefix}/${item.image}`
                    : "error"
                }
                className="rounded-md object-cover"
                fallback="data:image/png;base64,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"
              />
            </div>
            {/* <div className="absolute -top-1 -right-1 bg-white rounded-full p-1 shadow-sm">
              <Badge count={index + 1} size="small" />
            </div> */}
          </div>
        ))}
      </div>
    ) : (
      <div className="text-center py-4 text-gray-400">
        <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <Text type="secondary" className="text-xs">
          ไม่มีรูปภาพ
        </Text>
      </div>
    )}
  </div>
);

// Store Information Section
const StoreInfoSection: React.FC<{ dataSource: TDriverDetail }> = ({
  dataSource,
}) => (
  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-200 mb-6">
    <div className="flex items-center gap-3 mb-4">
      <Avatar size={40} className="bg-blue-500">
        <PackageIcon className="w-5 h-5" />
      </Avatar>
      <Title level={4} className="!mb-0 text-gray-800">
        ข้อมูลร้าน
      </Title>
    </div>

    <Row gutter={[16, 16]}>
      <Col xs={24} md={12}>
        <FormItemWithIcon
          icon={
            <IconWrapper>
              <HashIcon />
            </IconWrapper>
          }
          label="รหัสร้าน"
          name="cusIdMembersoft"
        />
      </Col>
      <Col xs={24} md={12}>
        <FormItemWithIcon
          icon={
            <IconWrapper>
              <PackageIcon />
            </IconWrapper>
          }
          label="ชื่อร้าน"
          name="storeName"
        />
      </Col>
    </Row>
  </div>
);

// Order Details Section
const OrderDetailsSection: React.FC<{ dataSource: TDriverDetail }> = ({
  dataSource,
}) => (
  <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-200 mb-6">
    <div className="flex items-center gap-3 mb-4">
      <Avatar size={40} className="bg-green-500">
        <PackageIcon className="w-5 h-5" />
      </Avatar>
      <Title level={4} className="!mb-0 text-gray-800">
        รายละเอียดคำสั่งซื้อ
      </Title>
    </div>
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <FormItemWithIcon
          icon={
            <IconWrapper color="text-green-600">
              <PackageIcon />
            </IconWrapper>
          }
          label="จำนวนลัง"
          name="numberCrates"
        />
      </Col>
      <Col xs={24} md={8}>
        <FormItemWithIcon
          icon={
            <IconWrapper color="text-green-600">
              <DollarSignIcon />
            </IconWrapper>
          }
          label="ราคารวม"
          name="billPrice"
        />
      </Col>
      <Col xs={24} md={8}>
        <FormItemWithIcon
          icon={
            <IconWrapper color="text-green-600">
              <CreditCardIcon />
            </IconWrapper>
          }
          label="จำนวนเงินที่ชำระ"
          children={
            <div>
              {dataSource.payment ? (
                <>
                  {dataSource.payment.cash && (
                    <div>
                      เงินสด :{" "}
                      {formatNumberWithCommas(dataSource.payment.cash || 0)} บาท
                    </div>
                  )}
                  {dataSource.payment.check && (
                    <div>
                      เช็ค : {formatNumberWithCommas(dataSource.payment.check)}{" "}
                      บาท
                    </div>
                  )}
                  {dataSource.payment.transfer && (
                    <div>
                      โอน :{" "}
                      {formatNumberWithCommas(dataSource.payment.transfer)} บาท
                    </div>
                  )}
                  {dataSource.payment.credit && (
                    <div>
                      เครดิต :{" "}
                      {dataSource.payment.credit
                        ? formatNumberWithCommas(dataSource.payment.credit)
                        : "-"}{" "}
                      บาท
                    </div>
                  )}
                </>
              ) : (
                ""
              )}
            </div>
          }
          name={""}
        />
      </Col>
    </Row>
  </div>
);

// Signature and Return Section
const SignatureReturnSection: React.FC<{ dataSource: TDriverDetail }> = ({
  dataSource,
}) => (
  <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-200 mb-6">
    <div className="flex items-center gap-3 mb-4">
      <Avatar size={40} className="bg-purple-500">
        <PenToolIcon className="w-5 h-5" />
      </Avatar>
      <Title level={4} className="!mb-0 text-gray-800">
        ลายเซ็นและของคืน
      </Title>
    </div>

    <Row gutter={[16, 16]}>
      <Col xs={24} md={12}>
        <FormItemWithIcon
          icon={
            <IconWrapper color="text-purple-600">
              <PenToolIcon />
            </IconWrapper>
          }
          label="ลายเซ็นลูกค้า"
          name="signatureImage"
        >
          <div className="p-4 bg-white rounded-xl border-2 border-dashed border-purple-300">
            {dataSource?.signatureImage ? (
              <Image
                width={120}
                height={80}
                src={`${process.env.BACKEND_URL}/api/public/driver-detail/signature/${dataSource.signatureImage}`}
                className="rounded-lg object-cover"
                fallback="data:image/png;base64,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"
              />
            ) : (
              <div className="text-center py-4 text-gray-400">
                <PenToolIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <Text type="secondary" className="text-xs">
                  ไม่มีลายเซ็น
                </Text>
              </div>
            )}
          </div>
        </FormItemWithIcon>
      </Col>
      <Col xs={24} md={12}>
        <FormItemWithIcon
          icon={
            <IconWrapper color="text-purple-600">
              <RotateCcwIcon />
            </IconWrapper>
          }
          label="ของคืน"
          name="return"
        />
      </Col>
    </Row>
  </div>
);

// Images Section
const ImagesSection: React.FC<{ dataSource: TDriverDetail }> = ({
  dataSource,
}) => (
  <div className="space-y-6">
    <Divider orientation="left" className="!text-lg !font-bold !text-gray-800">
      <Space>
        <ImageIcon className="w-5 h-5" />
        รูปภาพประกอบ
      </Space>
    </Divider>

    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <ImageGallery
          images={dataSource?.billCheckImages || []}
          pathPrefix="bill/check"
          title="รูปเช็คของ"
          icon={<CheckCircleIcon className="w-4 h-4 text-blue-600" />}
          color="border-blue-300"
        />
      </Col>
      <Col xs={24} lg={12}>
        <ImageGallery
          images={dataSource?.billPackImages || []}
          pathPrefix="bill/pack"
          title="รูปแพ็คของ"
          icon={<PackageCheckIcon className="w-4 h-4 text-green-600" />}
          color="border-green-300"
        />
      </Col>
    </Row>

    <Row gutter={[16, 16]}>
      <Col xs={24} lg={8}>
        <ImageGallery
          images={dataSource?.driverDetailBillImage || []}
          pathPrefix="driver-detail/bill"
          title="รูปส่งของ"
          icon={<TruckIcon className="w-4 h-4 text-orange-600" />}
          color="border-orange-300"
        />
      </Col>
      <Col xs={24} lg={8}>
        <ImageGallery
          images={dataSource?.driverDetailPaymentImage || []}
          pathPrefix="driver-detail/payment"
          title="รูปรับเงิน"
          icon={<HandCoinsIcon className="w-4 h-4 text-yellow-600" />}
          color="border-yellow-300"
        />
      </Col>
      <Col xs={24} lg={8}>
        <ImageGallery
          images={dataSource?.driverDetailReturnImage || []}
          pathPrefix="driver-detail/return"
          title="รูปของคืน"
          icon={<UndoIcon className="w-4 h-4 text-red-600" />}
          color="border-red-300"
        />
      </Col>
    </Row>
  </div>
);

// Enhanced Table with better styling
const LogsTable: React.FC<{ dataSource: any[] }> = ({ dataSource }) => {
  const columns = [
    {
      title: (
        <Space>
          <CalendarIcon className="w-4 h-4" />
          วันที่เวลา
        </Space>
      ),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => (
        <div className="flex items-center gap-2">
          {/* <Badge color="blue" /> */}
          <Text className="text-sm">{formatDateTimeTh(date)}</Text>
        </div>
      ),
      width: 180,
    },
    {
      title: "จัดการ",
      dataIndex: "action",
      key: "action",
      render: (action: string) => <Badge color="green" text={action || "-"} />,
    },
    {
      title: "รายละเอียด",
      dataIndex: "detail",
      key: "detail",
      render: (detail: string) => (
        <Tooltip title={detail}>
          <Text ellipsis className="max-w-xs">
            {detail || "-"}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: (
        <Space>
          <UserIcon className="w-4 h-4" />
          ผู้ขนส่ง
        </Space>
      ),
      dataIndex: "username",
      key: "username",
      render: (username: string) => (
        <div className="flex items-center gap-2">
          <Avatar size="small" className="bg-blue-500">
            {username?.charAt(0)?.toUpperCase() || "?"}
          </Avatar>
          <Text>{username || "-"}</Text>
        </div>
      ),
    },
  ];

  return (
    <Card
      title={
        <div className="flex items-center gap-3">
          <Avatar size={32} className="bg-indigo-500">
            <ShoppingBagIcon className="w-4 h-4" />
          </Avatar>
          <Title level={4} className="!mb-0">
            รายการร้าน
          </Title>
          {/* <Badge count={dataSource?.length || 0} showZero /> */}
        </div>
      }
      className="shadow-sm rounded-2xl border-0"
      headStyle={{
        background: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
        borderRadius: "16px 16px 0 0",
        borderBottom: "2px solid #e2e8f0",
      }}
    >
      <div className="overflow-x-auto">
        <Table
          columns={columns}
          dataSource={dataSource || []}
          pagination={false}
          bordered={false}
          scroll={{ x: "max-content" }}
          className="ant-table-striped"
          rowClassName={(_, index) =>
            index % 2 === 0 ? "bg-gray-50" : "bg-white"
          }
        />
      </div>
    </Card>
  );
};

export const ComponentsModal: React.FC<Props> = ({
  setManageModal,
  manageModal,
  formModal,
}) => {
  return (
    <Spin spinning={false} size="large">
      <Modal
        title={
          <div className="flex items-center gap-3 py-2">
            <Avatar
              size={40}
              className="bg-gradient-to-r from-blue-500 to-purple-600"
            >
              <TruckIcon className="w-5 h-5" />
            </Avatar>
            <div>
              <Title level={3} className="!mb-0 text-gray-800">
                รายละเอียดการขนส่ง
              </Title>
              <Text type="secondary" className="text-sm">
                ข้อมูลการส่งมอบและการชำระเงิน
              </Text>
            </div>
          </div>
        }
        open={manageModal.status}
        onOk={() => setManageModal({ ...manageModal, status: false })}
        onCancel={() => setManageModal({ ...manageModal, status: false })}
        width={1200}
        className="top-4"
        style={{ maxHeight: "90vh" }}
        bodyStyle={{
          padding: "24px",
          maxHeight: "80vh",
          overflowY: "auto",
        }}
        okText="ปิด"
        cancelButtonProps={{ style: { display: "none" } }}
        okButtonProps={{
          className:
            "bg-blue-500 hover:bg-blue-600 border-blue-500 hover:border-blue-600",
        }}
      >
        <div className="space-y-6">
          <Form form={formModal} layout="vertical">
            <StoreInfoSection dataSource={manageModal.dataSource} />
            <OrderDetailsSection dataSource={manageModal.dataSource} />
            <SignatureReturnSection dataSource={manageModal.dataSource} />
            <ImagesSection dataSource={manageModal.dataSource} />
          </Form>

          <LogsTable dataSource={manageModal.dataSource?.driverLogs} />
        </div>
      </Modal>
    </Spin>
  );
};
