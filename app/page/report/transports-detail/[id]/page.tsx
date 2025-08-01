"use client";

import {
  Input,
  DatePicker,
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
} from "antd";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { TDriverCarImage, TDriverDetail, TmanageData } from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportDriverServices from "../services/index.service";
import { TDataSource, TDriverUsers } from "../common";
import dayjs from "dayjs";
import { ComponentsModal } from "./components/modal";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";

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
  const [manageModal, setManageModal] = useState<{
    status: boolean;
    dataSource: TDriverDetail | any;
  }>({
    status: false,
    dataSource: undefined,
  });

  useEffect(() => {
    if (manageData.loading) {
      featchData();
    }
  }, [manageData.loading]);

  const featchData = async () => {
    const res = await reportServiceApi.findByDriverId(params.id);
    form.setFieldsValue({
      ...res,
      DriverCarRefuel: res.DriverCarRefuel
        ? {
            ...res.DriverCarRefuel[0],
            createdAt: formatDateTimeTh(res.DriverCarRefuel[0].createdAt),
          }
        : [],
      lastMilesStart: {
        ...res.lastMilesStart,
        updatedAt: formatDateTimeTh(res.lastMilesStart?.updatedAt),
      },
      lastMilesEnd: {
        ...res.lastMilesEnd,
        updatedAt: formatDateTimeTh(res.lastMilesEnd?.updatedAt),
      },
      consumptionRate: res.DriverCarRefuel
        ? `${formatNumberWithCommas(res.consumptionRate)} บาทต่อกิโลเมตร`
        : "",
      startDate: res.startDate ? formatDateTimeTh(res.startDate) : "",
      endDate: res.startDate ? formatDateTimeTh(res.endDate) : "",
      driverUsers: res.driverUsers.map(
        (item: TDriverUsers) => `[ ${item.name} ]`
      ),
    });
    setManagementData({ ...manageData, dataSource: res });
  };

  const onClickStore = async (value: string) => {
    const res = await reportServiceApi.findByDriverDetailId(value);
    formModal.setFieldsValue({
      ...res,
      billPrice: res && formatNumberWithCommas(Number(res.billPrice)),
    });
    setManageModal({ dataSource: { ...res }, status: true });
  };

  const columns: TableProps<TDriverDetail>["columns"] = [
    {
      title: "ลำดับ",
      dataIndex: "index",
      key: "index",
      render: (data: string, records: TDriverDetail, index: number) =>
        index + 1,
    },
    { title: "รหัสร้าน", dataIndex: "cusIdMembersoft", key: "cusIdMembersoft" },
    { title: "ชื่อร้าน", dataIndex: "storeName", key: "storeName" },
    { title: "จำนวนลัง", dataIndex: "numberCrates", key: "numberCrates" },
    {
      title: "การชำระ",
      dataIndex: "payment",
      key: "id",
      render: (value, record) => {
        return (
          <div>
            {record && record.payment ? (
              <div>
                {record.payment.cash && (
                  <div>
                    เงินสด : {formatNumberWithCommas(record.payment.cash)}
                  </div>
                )}
                {record.payment.check && (
                  <div>
                    เช็ค : {formatNumberWithCommas(record.payment.check)}
                  </div>
                )}
                {record.payment.transfer && (
                  <div>
                    โอน : {formatNumberWithCommas(record.payment.transfer)}
                  </div>
                )}
                {record.payment.credit && (
                  <div>
                    เครดิต : {formatNumberWithCommas(record.payment.credit)}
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
      title: "สำเร็จ (เวลา)",
      dataIndex: "updatedAt",
      key: "updatedAt",
      render: (date: string) => formatDateTimeTh(date),
    },
    { title: "ของคืน", dataIndex: "return", key: "return" },
    { title: "ผู้ขนส่ง", dataIndex: "userName", key: "userName" },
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
            >
              รายละเอียด
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <Spin spinning={false} size="large">
      <div className="p-4 space-y-4 max-w-full">
        <div className="space-y-6">
          {/* Transportation Information Card */}
          <Card
            title="ข้อมูลการขนส่ง"
            className="shadow-sm"
            headStyle={{ backgroundColor: "#f8f9fa", fontWeight: 600 }}
          >
            <Form form={form} layout="vertical">
              <TransportationInfoSection form={form} />

              <Divider
                orientation="left"
                orientationMargin="0"
                className="text-gray-700 font-medium"
              >
                ข้อมูลรถ
              </Divider>
              <CarDetailsSection />

              <Divider
                orientation="left"
                orientationMargin="0"
                className="text-gray-700 font-medium"
              >
                ระยะทาง
              </Divider>
              <DistanceSection />

              <Divider
                orientation="left"
                orientationMargin="0"
                className="text-gray-700 font-medium"
              >
                การเติมน้ำมัน
              </Divider>
              <FuelSection manageData={manageData} />

              <Divider
                orientation="left"
                orientationMargin="0"
                className="text-gray-700 font-medium"
              >
                สรุปผล
              </Divider>
              <SummarySection />
            </Form>
          </Card>

          {/* Activity Section */}
          <ActivitySection
            formActivity={formActivity}
            manageData={manageData}
            formatDateTimeTh={formatDateTimeTh}
          />
        </div>
        {/* รายการร้านค้า */}
        <Card title="รายการร้าน">
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              dataSource={manageData.dataSource?.driverDetail}
              pagination={false}
              scroll={{ x: "max-content" }}
              rowKey={"id"}
            />
          </div>
        </Card>
      </div>
      <ComponentsModal
        setManageModal={setManageModal}
        manageModal={manageModal}
        formModal={formModal}
      />
    </Spin>
  );
}

// Component for Transportation Info Section
const TransportationInfoSection: React.FC<{ form: any }> = ({ form }) => (
  <Row gutter={24}>
    <Col span={12}>
      <Form.Item<TDataSource> label="สายขนส่ง" name="name" className="mb-4">
        <Input readOnly placeholder="ชื่อสายขนส่ง" />
      </Form.Item>

      <Form.Item<TDataSource>
        label="คนเช็คโครง"
        name="checkUserName"
        className="mb-4"
      >
        <Input readOnly placeholder="ชื่อเล่น / ชื่อจริง" />
      </Form.Item>

      <Form.Item<TDataSource>
        label="ออกเดินทาง"
        name="startDate"
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col span={12}>
      <Form.Item<TDataSource>
        label="ผู้ขนส่ง"
        name="driverUsers"
        className="mb-4"
      >
        <Input readOnly placeholder="ชื่อผู้ขนส่ง" />
      </Form.Item>

      <Form.Item<TDataSource>
        label="คนอ่านโครง"
        name="readUserName"
        className="mb-4"
      >
        <Input readOnly placeholder="ชื่อเล่น / ชื่อจริง" />
      </Form.Item>

      <Form.Item<TDataSource>
        label="ถึงที่หมาย"
        name="endDate"
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>
  </Row>
);

// Component for Car Details Section
const CarDetailsSection: React.FC = () => (
  <Row gutter={[16, 16]}>
    <Col xs={24} sm={24} md={8}>
      <Form.Item<TDataSource>
        label="ยี่ห้อรถ"
        name={["carDetail", "carBrand"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item<TDataSource>
        label="รุ่น"
        name={["carDetail", "carModel"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item<TDataSource>
        label="ป้ายทะเบียน"
        name={["carDetail", "carRegistration"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>
  </Row>
);

// Component for Distance Section
const DistanceSection: React.FC = () => (
  <div className="space-y-6">
    {/* Starting Miles */}
    <div>
      <h4 className="text-sm font-medium text-gray-700 mb-3">เลขไมล์ออก</h4>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="เลขไมล์"
            name={["lastMilesStart", "number"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>

        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="เวลาบันทึก"
            name={["lastMilesStart", "updatedAt"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>

        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="ผู้กรอก"
            name={["lastMilesStart", "name"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>
      </Row>
    </div>

    {/* Ending Miles */}
    <div>
      <h4 className="text-sm font-medium text-gray-700 mb-3">เลขไมล์กลับ</h4>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="เลขไมล์"
            name={["lastMilesEnd", "number"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>

        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="เวลาบันทึก"
            name={["lastMilesEnd", "updatedAt"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>

        <Col xs={24} sm={24} md={8}>
          <Form.Item<TDataSource>
            label="ผู้กรอก"
            name={["lastMilesEnd", "name"]}
            className="mb-4"
          >
            <Input readOnly />
          </Form.Item>
        </Col>
      </Row>
    </div>
  </div>
);

// Component for Fuel Section
const FuelSection: React.FC<{ manageData: any }> = ({ manageData }) => (
  <Row gutter={[16, 16]}>
    <Col xs={24} sm={24} md={8}>
      <Form.Item
        label="ยอดเติม (บาท)"
        name={["DriverCarRefuel", "price"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item
        label="วันที่เวลากรอก"
        name={["DriverCarRefuel", "createdAt"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item
        label="ผู้กรอก"
        name={["DriverCarRefuel", "updatedName"]}
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item
        label="รูปใบเสร็จ"
        name={["DriverCarRefuel", "image"]}
        className="mb-4"
      >
        {manageData.dataSource &&
          manageData.dataSource.DriverCarRefuel?.[0]?.image && (
            <div className="border rounded-lg p-2 bg-gray-50">
              <Image
                style={{ width: 100, height: 100, objectFit: "cover" }}
                src={`${process.env.BACKEND_URL}/api/public/driver/refuel/${manageData.dataSource.DriverCarRefuel[0].image}`}
                fallback="data:image/png;base64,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"
              />
            </div>
          )}
      </Form.Item>
    </Col>
  </Row>
);

// Component for Summary Section
const SummarySection: React.FC = () => (
  <Row gutter={[16, 16]}>
    <Col xs={24} sm={24} md={8}>
      <Form.Item<TDataSource>
        label="รวมระยะทาง (กม.)"
        name="distance"
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>

    <Col xs={24} sm={24} md={8}>
      <Form.Item
        label="อัตราการสิ้นเปลือง"
        name="consumptionRate"
        className="mb-4"
      >
        <Input readOnly />
      </Form.Item>
    </Col>
  </Row>
);

// Component for Activity Section
const ActivitySection: React.FC<{
  formActivity: any;
  manageData: any;
  formatDateTimeTh: (date: string) => string;
}> = ({ formActivity, manageData, formatDateTimeTh }) => (
  <Card title="เหตุการณ์" className="">
    <Form layout="vertical" form={formActivity}>
      {manageData.dataSource?.driverCarImage?.length > 0 ? (
        <div className="space-y-2">
          {manageData.dataSource.driverCarImage.map(
            (item: TDriverCarImage, index: number) => (
              <div
                key={item.id}
                className="bg-gray-50 pl-1 pr-1 pt-[5px] pb-[5px] rounded-lg border"
              >
                <h4 className="text-sm font-bold text-gray-700 mb-2">
                  กิจกรรมที่ {index + 1}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Form.Item
                    label="วันที่"
                    name={`driverCarImageCreatedAt_${item.id}`}
                    initialValue={formatDateTimeTh(item.createdAt as string)}
                  >
                    <Input readOnly />
                  </Form.Item>

                  <Form.Item
                    label="ข้อความ"
                    name={`driverCarImageMessage_${item.id}`}
                    initialValue={item.remark}
                  >
                    <Input readOnly />
                  </Form.Item>

                  <Form.Item
                    label="รูปภาพ"
                    name={`driverCarImageImage_${item.id}`}
                  >
                    <div className="border rounded-lg p-2 bg-white">
                      <Image
                        style={{ width: 100, height: 100, objectFit: "cover" }}
                        src={
                          item.image
                            ? `${process.env.BACKEND_URL}/api/public/driver/car/${item.image}`
                            : "error"
                        }
                        fallback="data:image/png;base64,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"
                      />
                    </div>
                  </Form.Item>
                </div>
              </div>
            )
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">ไม่มีข้อมูลกิจกรรม</div>
      )}
    </Form>
  </Card>
);
