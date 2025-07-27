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
  Modal,
} from "antd";
import React, { useEffect } from "react";

export default function ComponentsModal() {
    
  useEffect(() => {}, []);

  const columns = [
    { title: "วันที่เวลา", dataIndex: "date", key: "index" },
    { title: "Action", dataIndex: "action", key: "storeCode" },
    { title: "Detail", dataIndex: "detail", key: "storeName" },
    { title: "ผู้ขนส่ง", dataIndex: "transporter", key: "transporter" },
  ];

  return (
    <Spin spinning={false} size="large">
      <Modal
        title="Basic Modal"
        closable={{ "aria-label": "Custom Close Button" }}
        // open={isModalOpen}
        // onOk={handleOk}
        // onCancel={handleCancel}
      >
        <Form layout="vertical">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="รหัสร้าน" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item label="ชื่อร้าน" name="activityMessage">
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Form.Item label="จำนวนลัง" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item label="ราคารวม" name="activityMessage">
              <Input />
            </Form.Item>
            <Form.Item label="จำนวนเงินที่ชำระ" name="activityMessage">
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="ลายเซ็นลกค้า" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item label="ของคืน" name="activityMessage">
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="รูปเช็คของ" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item label="รูปแพ็คของ" name="activityMessage">
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-ๅ gap-4">
            <Form.Item label="รูปส่งของ" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-ๅ gap-4">
            <Form.Item label="รูปรับเงิน" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-ๅ gap-4">
            <Form.Item label="รูปของคืน" name="activityDate">
              <DatePicker className="w-full" />
            </Form.Item>
          </div>
        </Form>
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
      </Modal>
    </Spin>
  );
}
