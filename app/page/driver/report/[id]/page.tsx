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
} from "antd";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { TDriverCarImage, TDriverDetail, TmanageData } from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportDriverServices from "../services/index.service";
import { TDataSource } from "../common";
import dayjs from "dayjs";

const { TextArea } = Input;

export default function DriverReportPageById() {
  const [formActivity] = Form.useForm();
  const [form] = Form.useForm();
  const params = useParams<{ id: string }>();
  const useAxiosAuth = UseAxiosAuth();
  const reportServiceApi = ReportDriverServices(useAxiosAuth);
  const [manageData, setManagementData] = useState<TmanageData>({
    loading: true,
    dataSource: undefined,
  });

  useEffect(() => {
    if (manageData.loading) {
      featchData();
    }
  }, [manageData.loading]);

  const featchData = async () => {
    const res = await reportServiceApi.findByDriverId(params.id);
    form.setFieldsValue(res)
    setManagementData({ ...manageData, dataSource: res });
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
    { title: "ชื่อร้าน", dataIndex: "cusName", key: "cusName" },
    { title: "จำนวนลัง", dataIndex: "numberCrates", key: "numberCrates" },
    { title: "การชำระ", dataIndex: ["payment", "cash"], key: "id" },
    { title: "สำเร็จ (เวลา)", dataIndex: "updatedAt", key: "updatedAt" },
    { title: "ของคืน", dataIndex: "return", key: "return" },
    { title: "ผู้ขนส่ง", dataIndex: "userName", key: "userName" },
    { title: "timeline", dataIndex: "longitude", key: "longitude" },
  ];

  return (
    <Spin spinning={false} size="large">
      <div className="p-4 space-y-4 max-w-full">
        {/* ข้อมูลการขนส่ง */}
        <Card title="ข้อมูลการขนส่ง">
          <Form form={form} layout="vertical">
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item<TDataSource> label="สายขนส่ง" name="name">
                  <Input placeholder="ชื่อสายขนส่ง" />
                </Form.Item>
                <Form.Item<TDataSource> label="คนเช็คโครง" name="checkUserName">
                  <Input placeholder="ชื่อเล่น / ชื่อจริง" />
                </Form.Item>
                <Form.Item<TDataSource> label="ออกเดินทาง" name="updatedAt">
                  ยังไม่มี
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item<TDataSource> label="ผู้ขนส่ง" name="driverUsers">
                  <Input placeholder="ชื่อผู้ขนส่ง" />
                </Form.Item>
                <Form.Item<TDataSource> label="คนอ่านโครง" name="readUserName">
                  <Input placeholder="ชื่อเล่น / ชื่อจริง" />
                </Form.Item>
                <Form.Item<TDataSource> label="ถึงที่หมาย" name="name">
                  ยังไม่มี
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">ข้อมูลรถ</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="ยี่ห้อรถ"
                  name={["carDetail", "carBrand"]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="รุ่น"
                  name={["carDetail", "carModel"]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="ป้ายทะเบียน"
                  name={["carDetail", "carRegistration"]}
                >
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">ระยะทาง</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เลขไมล์ออก"
                  name="lastMilesStart"
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เวลาบันทึก"
                  name="lastMilesStart"
                >
                  ยังไม่มี <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource> label="ผู้กรอก" name="lastMilesStart">
                  ยังไม่มี <Input />
                </Form.Item>
              </Col>

              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource> label="เลขไมล์กลับ" name="lastMilesEnd">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เวลาบันทึก"
                  name="lastMilesStart"
                >
                  ยังไม่มี <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource> label="ผู้กรอก" name="lastMilesStart">
                  ยังไม่มี <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">การเติมน้ำมัน</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="ยอดเติม (บาท)"
                  name="DriverCarRefuel"
                >
                  ยังไม่มี
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เวลาบันทึก"
                  name="DriverCarRefuel"
                >
                  ยังไม่มี
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource> label="ผู้กรอก" name="DriverCarRefuel">
                  ยังไม่มี
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เวลาที่เติมจริง"
                  name="DriverCarRefuel"
                >
                  ยังไม่มี <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="รูปใบเสร็จ"
                  name="DriverCarRefuel"
                >
                  ยังไม่มี <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">สรุปผล</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="รวมระยะทาง (กม.)"
                  name="totalDistance"
                >
                  ยังไม่มี <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item<TDataSource>
                  label="เกณฑ์ 300 กม."
                  name="targetDistance"
                >
                  ยังไม่มี <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item
                  label="อัตราการสิ้นเปลือง"
                  name="fuelConsumptionRate"
                >
                  <Input />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        </Card>

        {/* กิจกรรม */}
        <Card title="กิจกรรม">
          <Form layout="vertical" form={formActivity}>
            {manageData.dataSource &&
              manageData.dataSource.driverCarImage?.map(
                (item: TDriverCarImage) => {
                  return (
                    <div key={item.id}>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Form.Item
                          label="วันที่"
                          name="driverCarImageCreatedAt"
                          initialValue={dayjs(item.createdAt)}
                        >
                          <DatePicker className="w-full" />
                        </Form.Item>
                        <Form.Item
                          label="ข้อความ"
                          name="driverCarImageMessage"
                          initialValue={item.remark}
                        >
                          <Input />
                        </Form.Item>
                        <Form.Item label="รูปภาพ" name="driverCarImageImage">
                          <Image
                            style={{ width: 100 }}
                            src={
                              item.image
                                ? `${process.env.BACKEND_URL}/api/public/transport-route/car/${item.image}`
                                : "error"
                            }
                            fallback="data:image/png;base64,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"
                          />
                        </Form.Item>
                      </div>
                    </div>
                  );
                }
              )}
          </Form>
        </Card>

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
    </Spin>
  );
}
