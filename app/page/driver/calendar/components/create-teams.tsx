"use client";

import { CarOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  PopconfirmProps,
  Select,
  Table,
} from "antd";
import React, { useState, useEffect } from "react";
import { TUser } from "../types/driverCalendar.type";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DriverCalendarServices from "../services/index.service";

export interface ICalendarUser {
  id?: number;
  calendarUserId?: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface Props {
  userAll: TUser[];
  loading: boolean;
  setLoading: (loading: boolean) => void;
  dataSource?: ICalendarUser[];
}

const CalendarUserManagement: React.FC<Props> = ({
  userAll,
  loading,
  setLoading,
  dataSource,
}) => {
  const [form] = Form.useForm();
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);

  const useAxiosAuth = UseAxiosAuth();
  const driverCalendarServices = DriverCalendarServices(useAxiosAuth);

  const onSubmit = (values: any) => {
    form.validateFields().then(() => {
      const data = {
        users: values.users,
        description: values.description,
      };
      driverCalendarServices.createCalendarUser(data).finally(() => {
        setOpenModalAdd(false);
        form.resetFields();
        setLoading(true);
      });
    });
  };

  const confirmDelete = (calendarUserId: string) => {
    if (calendarUserId) {
      driverCalendarServices
        .deleteCalendarUser(calendarUserId)
        .then(() => {
          message.success("ลบข้อมูลเรียบร้อยแล้ว");
          setLoading(true);
        })
        .catch((error) => {
          message.error(`ไม่สามารถลบข้อมูลได้: ${error.message}`);
        });
    }
  };

  const columns = [
    {
      title: "รหัส",
      dataIndex: "calendarUserId",
      key: "calendarUserId",
      width: 120,
      render: (text: string) => (
        <span style={{ fontFamily: "monospace", fontSize: "12px" }}>
          {text}
        </span>
      ),
    },
    {
      title: "ชื่อ",
      dataIndex: "name",
      key: "name",
      width: 150,
    },
    {
      title: "รายละเอียด",
      dataIndex: "description",
      key: "description",
      width: 200,
      render: (text: string) => text || "-",
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 180,
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: "วันที่แก้ไข",
      dataIndex: "updatedAt",
      key: "updatedAt",
      width: 180,
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: "จัดการ",
      dataIndex: "calendarUserId",
      key: "actions",
      width: 100,
      render: (calendarUserId: string) => (
        <Popconfirm
          title="ลบทีมนี้?"
          description="ต้องการลบทีมนี้หรือไม่?"
          onConfirm={() => confirmDelete(calendarUserId)}
          okText="ยืนยัน"
          cancelText="ยกเลิก">
          <Button type="primary" danger>
            Delete
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <>
      <div>
        <div className="mb-4">
          <Button
            type="primary"
            onClick={() => {
              setOpenModalAdd(true);
            }}>{`เพิ่ม`}</Button>
        </div>
        <Table scroll={{ x: "max-content" }}
          columns={columns}
          dataSource={dataSource}
          pagination={false}
          loading={loading}
        />
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {`สร้าง Teams`}
          </div>
        }
        open={openModalAdd}
        onCancel={() => {
          setOpenModalAdd(false), form.resetFields();
        }}
        footer={false}>
        <Form
          form={form}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmit}>
          <Form.Item
            name={`users`}
            label={`ชื่อ :`}
            rules={[{ required: true, message: "กรุณากรอกข้อมูล" }]}>
            <Select
              showSearch
              mode="multiple"
              options={userAll.map((user) => ({
                value: user.userId,
                label: user.nickname,
              }))}
            />
          </Form.Item>

          <Form.Item name={`description`} label={`หมายเหตุ :`}>
            <Input.TextArea />
          </Form.Item>
          <div className="flex justify-end gap-2">
            <Form.Item>
              <Button
                onClick={() => {
                  setOpenModalAdd(false), form.resetFields();
                }}
                type="primary"
                danger>{`ยกเลิก`}</Button>
            </Form.Item>
            <Form.Item>
              <Button htmlType="submit" type="primary">{`ยืนยัน`}</Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default CalendarUserManagement;
