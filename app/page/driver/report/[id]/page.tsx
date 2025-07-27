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
} from "antd";
import React from "react";
import { useParams } from "next/navigation";

const { TextArea } = Input;

export default function DriverReportPageById() {
  const params = useParams<{ id: string }>();

  const columns = [
    { title: "ลำดับ", dataIndex: "index", key: "index" },
    { title: "รหัสร้าน", dataIndex: "storeCode", key: "storeCode" },
    { title: "ชื่อร้าน", dataIndex: "storeName", key: "storeName" },
    { title: "จำนวนลัง", dataIndex: "crateCount", key: "crateCount" },
    { title: "การชำระ", dataIndex: "payment", key: "payment" },
    { title: "สำเร็จ (เวลา)", dataIndex: "successTime", key: "successTime" },
    { title: "ของคืน", dataIndex: "returned", key: "returned" },
    { title: "ผู้ขนส่ง", dataIndex: "transporter", key: "transporter" },
    { title: "timeline", dataIndex: "timeline", key: "timeline" },
  ];

  return (
    <Spin spinning={false} size="large">
      <div className="p-4 space-y-4 max-w-full">
        {/* ข้อมูลการขนส่ง */}
        <Card title="ข้อมูลการขนส่ง">
          <Form layout="vertical">
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item label="สายขนส่ง" name="route">
                  <Input placeholder="ชื่อสายขนส่ง" />
                </Form.Item>
                <Form.Item label="คนเช็คโครง" name="checker">
                  <Input placeholder="ชื่อเล่น / ชื่อจริง" />
                </Form.Item>
                <Form.Item label="ออกเดินทาง" name="departureTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="ผู้ขนส่ง" name="transporter">
                  <Input placeholder="ชื่อผู้ขนส่ง" />
                </Form.Item>
                <Form.Item label="คนอ่านโครง" name="reader">
                  <Input placeholder="ชื่อเล่น / ชื่อจริง" />
                </Form.Item>
                <Form.Item label="ถึงที่หมาย" name="arrivalTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">ข้อมูลรถ</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ยี่ห้อรถ" name="brand">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="รุ่น" name="model">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ป้ายทะเบียน" name="licensePlate">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">ระยะทาง</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เลขไมล์ออก" name="mileageOut">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เวลาบันทึก" name="mileageOutTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ผู้กรอก" name="mileageOutBy">
                  <Input />
                </Form.Item>
              </Col>

              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เลขไมล์กลับ" name="mileageBack">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เวลาบันทึก" name="mileageBackTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ผู้กรอก" name="mileageBackBy">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">การเติมน้ำมัน</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ยอดเติม (บาท)" name="fuelAmount">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เวลาบันทึก" name="fuelInputTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="ผู้กรอก" name="fuelInputBy">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เวลาที่เติมจริง" name="fuelTime">
                  <DatePicker showTime className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="รูปใบเสร็จ" name="receiptImage">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="left">สรุปผล</Divider>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="รวมระยะทาง (กม.)" name="totalDistance">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} sm={24} md={8}>
                <Form.Item label="เกณฑ์ 300 กม." name="targetDistance">
                  <Input />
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
          <Form layout="vertical">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Form.Item label="วันที่" name="activityDate">
                <DatePicker className="w-full" />
              </Form.Item>
              <Form.Item label="ข้อความ" name="activityMessage">
                <Input />
              </Form.Item>
              <Form.Item label="รูปภาพ" name="activityImage">
                <Input />
              </Form.Item>
            </div>
            <Form.Item label="หมายเหตุ" name="activityNote">
              <TextArea rows={4} />
            </Form.Item>
          </Form>
        </Card>

        {/* รายการร้านค้า */}
        <Card title="รายการร้าน">
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              dataSource={[]}
              pagination={false}
              bordered
              scroll={{ x: "max-content" }}
            />
          </div>
        </Card>
      </div>
    </Spin>
  );
}
