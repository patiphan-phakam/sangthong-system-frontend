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

interface CarManagementModalDetailProps {
  detail: ITypeCar;
}

export const CarManagementModalDetail: React.FC<
  CarManagementModalDetailProps
> = ({ detail }): React.ReactElement => {
  const [modalOpen, setModalOpen] = useState(false);
  const [formDetail] = Form.useForm();
  useEffect(() => {
    formDetail.setFieldsValue(detail);
  }, [formDetail]);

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
      key: ["user", "username"],
      dataIndex: ["user", "username"],
      title: "คนทำรายการ",
    },
    {
      key: ["carActivity", "createdAt"],
      dataIndex: ["carActivity", "createdAt"],
      title: "วันที่ทำรายการ",
    },
  ];

  return (
    <>
      <Button type="primary" ghost onClick={() => setModalOpen(true)}>
        {`รายละเอียด`}
      </Button>
      <Modal
        title="รายละเอียด"
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        footer={false}
        width={1000}
      >
        <Divider orientation="left" plain>
          <Typography className="font-bold"> {`รายละเอียดรถยนต์`}</Typography>
        </Divider>
        <Form
          name={`detail-car`}
          layout="horizontal"
          autoComplete="off"
          form={formDetail}
        >
          <Row gutter={[8, 8]}>
            <Col span={24}>
              <Form.Item name={"carImage"} label={`รูปภาพ :`}>
                {detail?.pathImageAny.length > 0
                  ? detail?.pathImageAny.map((event: Blob) => {
                      return (
                        <Avatar
                          shape="square"
                          size={150}
                          src={event ? URL.createObjectURL(event) : ""}
                        />
                      );
                    })
                  : null}
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={"carName"} label={`ชื่อรถยนต์ :`}>
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={"carBrand"} label={`ยี่ห้อรถยนต์`}>
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={"carModel"} label={`รุ่นที่ผลิต`}>
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={"carMileage"} label={`ระยะไมล์ที่ใช้งาน`}>
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={"status"} label={`สถานะรถยนต์`}>
                <Tag color={detail.status === true ? "green" : "red"}>
                  {detail.status === true ? "พร้อมใช้งาน" : "ไม่พร้อมใช้งาน"}
                </Tag>
              </Form.Item>
            </Col>
          </Row>
        </Form>
        <Divider orientation="left" plain>
          <Typography className="font-bold">{`ตารางประวัติการซ่อมบำรุง`}</Typography>
        </Divider>
        <Table
          dataSource={detail?.carActivityLog}
          columns={columns as any}
          rowKey={(e: ITypeCar) => e.id}
          size="small"
        />
      </Modal>
    </>
  );
};
