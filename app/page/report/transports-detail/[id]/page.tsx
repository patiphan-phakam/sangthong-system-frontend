"use client";

import { tr } from "@/app/lib/pif/i18n";
import {
  Input,
  Table,
  Form,
  Card,
  Spin,
  Col,
  Row,
  Divider,
  Image,
  TableProps,
  Button,
  Typography,
  Space,
  Badge,
  Tag,
} from "antd";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CarOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  FileImageOutlined,
  ShopOutlined,
  UserOutlined,
  CalendarOutlined,
  DashboardOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import { TDriverCarImage, TDriverDetail, TmanageData } from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportDriverServices from "../services/index.service";
import { TDataSource, TDriverUsers } from "../common";
import dayjs from "dayjs";
import { ComponentsModal } from "./components/modal";
import {
  formatDateTimeTh,
  formatNumber,
  formatNumberWithCommas,
} from "@/utils";
import { number } from "framer-motion";

const { Title, Text } = Typography;

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  color = "blue",
}) => (
  <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <Text type="secondary" className="text-sm">
          {title}
        </Text>
        <div className="text-xl font-semibold text-gray-800 mt-1">{value}</div>
      </div>
      <div className={`text-2xl text-${color}-500`}>{icon}</div>
    </div>
  </Card>
);

export default function DriverReportPageById() {
  const [formActivity] = Form.useForm();
  const [form] = Form.useForm();
  const [formModal] = Form.useForm();
  const params = useParams<{ id: string }>();
  const useAxiosAuth = UseAxiosAuth();
  const reportServiceApi = ReportDriverServices(useAxiosAuth);

  const [manageData, setManagementData] = useState<TmanageData>({
    loading: true,
    dataSource: undefined,
  });
  const [totalPayments, setTotalPayments] = useState<{
    cash: number;
    check: number;
    transfer: number;
    credit: number;
  }>({
    cash: 0,
    check: 0,
    transfer: 0,
    credit: 0,
  });

  const [manageModal, setManageModal] = useState<{
    status: boolean;
    dataSource: TDriverDetail | any;
  }>({
    status: false,
    dataSource: undefined,
  });

  useEffect(() => {
    if (manageData.loading) {
      fetchData();
    }
  }, [manageData.loading]);

  const fetchData = async () => {
    try {
      const res = await reportServiceApi.findByDriverId(params.id);
      const data = {
        ...res,
        DriverCarRefuel: res?.DriverCarRefuel[0]
          ? {
              ...res.DriverCarRefuel[0],
              createdAt: formatDateTimeTh(res.DriverCarRefuel[0].createdAt),
              price: formatNumberWithCommas(res.DriverCarRefuel[0].price),
            }
          : undefined,
        lastMilesStart: res.lastMilesStart
          ? {
              ...res.lastMilesStart,
              updatedAt: formatDateTimeTh(res.lastMilesStart?.updatedAt),
              number: res.lastMilesStart?.number
                ? formatNumber(res.lastMilesStart?.number || 0)
                : "-",
            }
          : undefined,
        lastMilesEnd: res.lastMilesEnd
          ? {
              ...res.lastMilesEnd,
              updatedAt: formatDateTimeTh(res.lastMilesEnd?.updatedAt),
              number: res.lastMilesEnd?.number
                ? formatNumber(res.lastMilesEnd?.number || 0)
                : "-",
            }
          : undefined,
        consumptionRate: res?.DriverCarRefuel[0]
          ? tr("{0} บาทต่อกิโลเมตร", formatNumberWithCommas(res.consumptionRate))
          : "",
        startDate: res.startDate ? formatDateTimeTh(res.startDate) : "",
        endDate: res.startDate ? formatDateTimeTh(res.endDate) : "",
        driverUsers: res.driverUsers.map(
          (item: TDriverUsers) => `[ ${item.name} ]`
        ),
      };
      form.setFieldsValue(data);
      setManagementData({ loading: false, dataSource: res });
      calculatePayment(res.driverDetail);
    } catch (error) {
      console.error("Error fetching data:", error);
      setManagementData({ loading: false, dataSource: undefined });
    }
  };
  const calculatePayment = (details: TDriverDetail[] | undefined) => {
    if (!details) {
      setTotalPayments({ cash: 0, check: 0, transfer: 0, credit: 0 });
    } else {
      const totalPayment = details.reduce(
        (acc, curr) => {
          const payment = curr.payment || {};
          acc.cash += payment.cash || 0;
          acc.check += payment.check || 0;
          acc.transfer += payment.transfer || 0;
          acc.credit += payment.credit || 0;
          return acc;
        },
        { cash: 0, check: 0, transfer: 0, credit: 0 }
      );
      setTotalPayments(totalPayment);
    }
  };
  const onClickStore = async (value: string) => {
    try {
      const res = await reportServiceApi.findByDriverDetailId(value);
      formModal.setFieldsValue({
        ...res,
        billPrice: res && formatNumberWithCommas(Number(res.billPrice)),
      });
      setManageModal({ dataSource: { ...res }, status: true });
    } catch (error) {
      console.error("Error fetching store details:", error);
    }
  };

  const columns: TableProps<TDriverDetail>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "index",
      key: "index",
      render: (data: string, records: TDriverDetail, index: number) =>
        index + 1,
    },
    { title: tr("รหัสร้าน"), dataIndex: "cusIdMembersoft", key: "cusIdMembersoft" },
    { title: tr("ชื่อร้าน"), dataIndex: "storeName", key: "storeName" },
    { title: tr("จำนวนลัง"), dataIndex: "numberCrates", key: "numberCrates" },
    {
      title: tr("หมายเหตุ"),
      dataIndex: "frameRemark",
      key: "frameRemark",
      render: (value: string) => (
        <div className=" text-red-600">{value || "-"}</div>
      ),
    },
    {
      title: tr("การชำระ"),
      dataIndex: "payment",
      key: "id",
      render: (value, record) => {
        return (
          <div>
            {record && record.payment ? (
              <div>
                {record.payment.cash && (
                  <div className="text-[#1e8449] font-bold">{tr("เงินสด :")}{" "}{formatNumberWithCommas(record.payment.cash)}
                  </div>
                )}
                {record.payment.check && (
                  <div className="text-[#21618c] font-bold">{tr("เช็ค :")}{" "}{formatNumberWithCommas(record.payment.check)}
                  </div>
                )}
                {record.payment.transfer && (
                  <div className="text-[#b9770e] font-bold">{tr("โอน :")}{" "}{formatNumberWithCommas(record.payment.transfer)}
                  </div>
                )}
                {record.payment.credit && (
                  <div className="text-[#922b21] font-bold">{tr("เครดิต :")}{" "}{formatNumberWithCommas(record.payment.credit)}
                  </div>
                )}
              </div>
            ) : (
              "-"
            )}
          </div>
        );
      },
    },
    {
      title: tr("สำเร็จ (เวลา)"),
      dataIndex: "updatedAt",
      key: "updatedAt",
      render: (date: string) => formatDateTimeTh(date),
    },
    { title: tr("ของคืน"), dataIndex: "return", key: "return" },
    { title: tr("ผู้ขนส่ง"), dataIndex: "userName", key: "userName" },
    {
      title: "timeline",
      dataIndex: "driverDetailId",
      key: "driverDetailId",
      render: (driverDetailId: string) => {
        return (
          <div className=" flex space-x-2">
            <Button
              size="small"
              type="primary"
              onClick={() => onClickStore(driverDetailId)}
            >{tr("รายละเอียด")}</Button>
          </div>
        );
      },
    },
  ];

  if (manageData.loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Spin size="large" />
      </div>
    );
  }

  const data = manageData.dataSource;

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6">
      <div className="max-w-full mx-auto space-y-6">
        {/* Header */}
        {/* <div className="bg-white rounded-lg shadow-sm p-6">
          <Title level={2} className="text-gray-800 mb-2">
            <CarOutlined className="mr-3" />
            รายงานการขนส่ง
          </Title>
          <Text type="secondary">รหัสการขนส่ง: {params.id}</Text>
        </div> */}

        {/* Stats Cards */}
        {/* {data && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="รวมระยะทาง"
              value={`${data.distance || 0} กม.`}
              icon={<DashboardOutlined />}
              color="blue"
            />
            <StatCard
              title="จำนวนร้าน"
              value={data.driverDetail?.length || 0}
              icon={<ShopOutlined />}
              color="green"
            />
            <StatCard
              title="ยอดเติมน้ำมัน"
              value={
                data.DriverCarRefuel?.[0]?.price
                  ? `${formatNumberWithCommas(
                      data.DriverCarRefuel[0].price
                    )} บาท`
                  : "0 บาท"
              }
              icon={<DollarOutlined />}
              color="orange"
            />
            <StatCard
              title="อัตราสิ้นเปลือง"
              value={data.consumptionRate || "ไม่ระบุ"}
              icon={<EnvironmentOutlined />}
              color="purple"
            />
          </div>
        )} */}

        {/* Transport Information */}
        <Card
          title={
            <div className="flex items-center gap-2">
              <CarOutlined />
              <span>{tr("ข้อมูลการขนส่ง")}</span>
            </div>
          }
          className="shadow-sm"
        >
          <Form form={form} layout="vertical">
            <Row gutter={[24, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("สายขนส่ง")} name="name">
                  <Input readOnly placeholder={tr("ชื่อสายขนส่ง")} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("ผู้ขนส่ง")} name="driverUsers">
                  <Input readOnly placeholder={tr("ชื่อผู้ขนส่ง")} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("คนเช็คโครง")} name="checkUserName">
                  <Input readOnly placeholder={tr("ชื่อเล่น / ชื่อจริง")} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("คนอ่านโครง")} name="readUserName">
                  <Input readOnly placeholder={tr("ชื่อเล่น / ชื่อจริง")} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("ออกเดินทาง")} name="startDate">
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource> label={tr("ถึงที่หมาย")} name="endDate">
                  <Input readOnly />
                </Form.Item>
              </Col>
            </Row>
            <Divider orientation="left">
              <div className="flex items-center gap-2">
                <CarOutlined />
                <span>{tr("ข้อมูลรถ")}</span>
              </div>
            </Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("ยี่ห้อรถ")}
                  name={["carDetail", "carBrand"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("รุ่น")}
                  name={["carDetail", "carModel"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("ป้ายทะเบียน")}
                  name={["carDetail", "carRegistration"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
            </Row>
            <Divider orientation="left">
              <div className="flex items-center gap-2">
                <DashboardOutlined />
                <span>{tr("ระยะทาง")}</span>
              </div>
            </Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("เลขไมล์ออก")}
                  name={["lastMilesStart", "number"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("เวลาบันทึก")}
                  name={["lastMilesStart", "updatedAt"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("ผู้กรอก")}
                  name={["lastMilesStart", "name"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>

              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("เลขไมล์กลับ")}
                  name={["lastMilesEnd", "number"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("เวลาบันทึก")}
                  name={["lastMilesEnd", "updatedAt"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label={tr("ผู้กรอก")}
                  name={["lastMilesEnd", "name"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
            </Row>
            <Divider orientation="left">
              <div className="flex items-center gap-2">
                <DollarOutlined />
                <span>{tr("การเติมน้ำมัน")}</span>
              </div>
            </Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item
                  label={tr("ยอดเติม (บาท)")}
                  name={["DriverCarRefuel", "price"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item
                  label={tr("วันที่เวลากรอก")}
                  name={["DriverCarRefuel", "createdAt"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item
                  label={tr("ผู้กรอก")}
                  name={["DriverCarRefuel", "updatedName"]}
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item
                  label={tr("รูปใบเสร็จ")}
                  name={["DriverCarRefuel", "image"]}
                >
                  {data?.DriverCarRefuel?.[0]?.image && (
                    <Image
                      style={{ width: 100 }}
                      src={`${process.env.BACKEND_URL}/api/public/driver/refuel/${data.DriverCarRefuel[0].image}`}
                    />
                  )}
                </Form.Item>
              </Col>
            </Row>
            <Divider orientation="left">
              <div className="flex items-center gap-2">
                <EnvironmentOutlined />
                <span>{tr("สรุปผล")}</span>
              </div>
            </Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Form.Item<TDataSource>
                  label={tr("รวมระยะทาง (กม.)")}
                  name="distance"
                >
                  <Input readOnly />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label={tr("อัตราการสิ้นเปลือง")} name="consumptionRate">
                  <Input readOnly />
                </Form.Item>
              </Col>
            </Row>
            <Divider orientation="left">
              <div className="flex items-center gap-2">
                <ShoppingCartOutlined />
                <span>{tr("จำนวนเงินที่ชำระ")}</span>
              </div>
            </Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <div className="text-[#1e8449] font-bold">{tr("เงินสด :")}{" "}{formatNumberWithCommas(totalPayments.cash)}{" "}{tr("บาท")}</div>
                <div className="text-[#21618c] font-bold">{tr("เช็ค :")}{" "}{formatNumberWithCommas(totalPayments.check)}{" "}{tr("บาท")}</div>
                <div className="text-[#b9770e] font-bold">{tr("โอน :")}{" "}{formatNumberWithCommas(totalPayments.transfer)}{" "}{tr("บาท")}</div>
                <div className="text-[#922b21] font-bold">{tr("เครดิต :")}{" "}{formatNumberWithCommas(totalPayments.credit)}{" "}{tr("บาท")}</div>
              </Col>
            </Row>
          </Form>
        </Card>

        {/* Activity Section */}
        {data?.driverCarImage && data.driverCarImage.length > 0 && (
          <Card
            title={
              <div className="flex items-center gap-2">
                <FileImageOutlined />
                <span>{tr("กิจกรรม")}</span>
              </div>
            }
            className="shadow-sm"
          >
            <Form layout="vertical" form={formActivity}>
              {data.driverCarImage.map((item: TDriverCarImage) => (
                <div key={item.id}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Form.Item
                      label={tr("วันที่")}
                      name="driverCarImageCreatedAt"
                      initialValue={formatDateTimeTh(item.createdAt)}
                    >
                      <Input readOnly />
                    </Form.Item>
                    <Form.Item
                      label={tr("ข้อความ")}
                      name="driverCarImageMessage"
                      initialValue={item.remark}
                    >
                      <Input readOnly />
                    </Form.Item>
                    <Form.Item label={tr("รูปภาพ")} name="driverCarImageImage">
                      <Image
                        style={{ width: 100 }}
                        src={
                          item.image
                            ? `${process.env.BACKEND_URL}/api/public/driver/car/${item.image}`
                            : "error"
                        }
                      />
                    </Form.Item>
                  </div>
                </div>
              ))}
            </Form>
          </Card>
        )}

        {/* Store List */}
        <Card
          title={
            <div className="flex items-center gap-2">
              <ShopOutlined />
              <span>{tr("รายการร้าน")}</span>
              <Badge
                count={data?.driverDetail?.length || 0}
                style={{ backgroundColor: "#52c41a" }}
              />
            </div>
          }
          className="shadow-sm"
        >
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              dataSource={data?.driverDetail}
              pagination={false}
              scroll={{ x: "max-content" }}
              rowKey="id"
            />
          </div>
        </Card>
      </div>

      <ComponentsModal
        setManageModal={setManageModal}
        manageModal={manageModal}
        formModal={formModal}
      />

      <style jsx global>{`
        .ant-input[readonly] {
          border: none !important;
          box-shadow: none !important;
          background: transparent !important;
          padding-left: 0 !important;
          font-weight: 500;
          color: #262626 !important;
        }
        
        .ant-input[readonly]:focus {
          border: none !important;
          box-shadow: none !important;
        }
        
        .ant-card {
          border-radius: 8px;
        }
        
        .ant-divider-horizontal.ant-divider-with-text-left::before {
          width: 5%;
        }
        
        .ant-form-item-label > label {
          font-weight: 500;
          color: #595959;
        }
      }</style>tbody > tr:hover > td {
          background: #f0f9ff;
        }
        
        .ant-card {
          border-radius: 8px;
        }
        
        .ant-divider-horizontal.ant-divider-with-text-left::before {
          width: 5%;
        }
        
        .ant-form-item-label > label {
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
