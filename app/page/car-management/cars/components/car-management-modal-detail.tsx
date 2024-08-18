import React, { useEffect, useState } from "react";
import { ITypeCar } from "../common";
import {
  Avatar,
  Button,
  Col,
  Divider,
  Form,
  Input,
  Modal,
  Row,
  Table,
  Tag,
  Typography,
} from "antd";
import { formatDate, formatNumberWithCommas } from "@/utils";
import { render } from "react-dom";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "../services";

interface CarManagementModalDetailProps {
  detail: ITypeCar;
}

export const CarManagementModalDetail: React.FC<
  CarManagementModalDetailProps
> = ({ detail }): React.ReactElement => {
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const [modalOpen, setModalOpen] = useState(false);
  const [dataActivityTimeExpired, setdataActivityTimeExpired] = useState<any>();

  const [formDetail] = Form.useForm();
  useEffect(() => {
    formDetail.setFieldsValue(detail);
    if (detail) {
      data();
    }
  }, [formDetail]);

  const data = async () => {
    const res = await carmanagementservice.findCarActivityLogManageByCarId(
      detail.id,
      detail.carId
    );
    setdataActivityTimeExpired(res[0]);
  };

  console.log(dataActivityTimeExpired);

  const columns = [
    {
      key: ["carActivity", "name"],
      dataIndex: ["carActivity", "name"],
      title: "ประเภทการซ่อมบำรุง",
    },
    {
      key: ["carActivity", "wayOfCalculator"],
      dataIndex: ["carActivity", "wayOfCalculator"],
      title: "รอบตรวจเช็ค",
    },
    {
      key: ["carActivity", "numbersOrDays"],
      dataIndex: ["carActivity", "numbersOrDays"],
      title: "กำหนดที่ต้องไปตรวจ",
      render: formatNumberWithCommas,
    },
    {
      key: ["user", "username"],
      dataIndex: ["user", "username"],
      title: "คนทำรายการ",
    },
    {
      key: ["carActivity", "createdAt"],
      dataIndex: ["carActivity", "createdAt"],
      title: "วันที่ทำรายการ",
      render: (e: string) => formatDate(e),
    },
  ];

  const columnsCal = [
    {
      key: ["carActivity", "name"],
      dataIndex: ["carActivity", "name"],
      title: "ประเภทการซ่อมบำรุง",
    },
    {
      key: ["carActivity", "wayOfCalculator"],
      dataIndex: ["carActivity", "wayOfCalculator"],
      title: "รอบตรวจเช็ค",
    },
    {
      key: ["carActivity", "numbersOrDays"],
      dataIndex: ["carActivity", "numbersOrDays"],
      title: "กำหนดที่ต้องไปตรวจ",
      render: formatNumberWithCommas,
    },
    {
      key: ["user", "username"],
      dataIndex: ["user", "username"],
      title: "คนทำรายการ",
    },
    {
      key: ["carActivity", "createdAt"],
      dataIndex: ["carActivity", "createdAt"],
      title: "วันที่ทำรายการ",
      render: (e: string) => formatDate(e),
    },
    {
      key: ["carActivity", "totalSum"],
      dataIndex: ["carActivity", "totalSum"],
      title: "กำหนดรายการ",
    },
  ];

  return (
    <>
      <Button type="primary" ghost onClick={() => setModalOpen(true)}>
        {`รายละเอียด`}
      </Button>
      <Modal
        style={{ top: 20 }}
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        footer={false}
        width={1000}
      >
        <Divider orientation="left" plain>
          <Typography className="font-bold text-lg">
            {`รายละเอียดรถยนต์`}
          </Typography>
        </Divider>
        <Form
          name={`detail-car`}
          layout="vertical"
          autoComplete="off"
          form={formDetail}
        >
          <Row gutter={[8, 8]}>
            <Col md={24} sm={24}>
              <Form.Item
                name={"carImage"}
                label={<div className="font-bold">{`รูปภาพ :`}</div>}
                className="text-center"
              >
                {detail?.pathImageAny.length > 0
                  ? detail?.pathImageAny.map((event: Blob) => {
                      return (
                        <Avatar
                          shape="square"
                          size={200}
                          src={event ? URL.createObjectURL(event) : ""}
                        />
                      );
                    })
                  : null}
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carName"}
                label={<div className="font-bold">{`ชื่อรถยนต์ :`}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carBrand"}
                label={<div className="font-bold">{`ยี่ห้อรถยนต์ :`}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carModel"}
                label={<div className="font-bold">{`รุ่นที่ผลิต :`}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carMileage"}
                label={<div className="font-bold">{`ระยะไมล์ที่ใช้งาน :`}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"status"}
                label={<div className="font-bold">{`สถานะรถยนต์ :`}</div>}
              >
                <Tag color={detail.status === true ? "green" : "red"}>
                  {detail.status === true ? "พร้อมใช้งาน" : "ไม่พร้อมใช้งาน"}
                </Tag>
              </Form.Item>
            </Col>
          </Row>
        </Form>
        <Divider orientation="left" plain>
          <Typography className="font-bold  text-lg">{`รายละเอียดและกำหนดเวลา`}</Typography>
        </Divider>
        <Table
          dataSource={dataActivityTimeExpired?.carActivityLog}
          columns={columnsCal as any}
          rowKey={(e: ITypeCar) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
        <Divider orientation="left" plain>
          <Typography className="font-bold  text-lg">{`ตารางประวัติการซ่อมบำรุง`}</Typography>
        </Divider>
        <Table
          dataSource={detail?.carActivityLog}
          columns={columns as any}
          rowKey={(e: ITypeCar) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
      </Modal>
    </>
  );
};
