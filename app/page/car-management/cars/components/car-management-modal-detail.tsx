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
  TablePaginationConfig,
  Tag,
  Typography,
} from "antd";
import { formatDate, formatNumberWithCommas } from "@/utils";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "../services";
import CarActivityLogService from "../../cars-activity-log/services";
import { ITypeCarActivitylog } from "../../cars-activity-log/common";
import CarActivityService from "../../cars-activity/services";

interface CarManagementModalDetailProps {
  detail: ITypeCar;
}

export const CarManagementModalDetail: React.FC<
  CarManagementModalDetailProps
> = ({ detail }): React.ReactElement => {
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const caractivitylogservice = CarActivityLogService(useAuth);
  const caractivityservice = CarActivityService(useAuth);
  const [modalOpen, setModalOpen] = useState(false);
  const [dataActivityTimeExpired, setdataActivityTimeExpired] = useState<any>();
  const [loading, setLoading] = useState<boolean>(true);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [dataSource, setDataSource] = useState<ITypeCarActivitylog[]>([]);

  const [formDetail] = Form.useForm();
  useEffect(() => {
    formDetail.setFieldsValue(detail);
    if (detail) {
      data();
    }
  }, [formDetail]);
  useEffect(() => {
    if (loading) fectData();
  }, [loading]);

  const fectData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result: any = await caractivitylogservice.findAll(take, skip, {
      carId: detail.carId,
    });
    const mapData = await Promise.all(
      result?.data.map(async (e: any) => {
        const carActivity = await caractivityservice.findFirst(e.acId);
        return {
          ...e,
          carActivity: carActivity,
        };
      })
    );
    setDataSource(mapData);
    setLoading(false);
  };

  const data = async () => {
    const res = await carmanagementservice.findCarActivityLogManageByCarId(
      detail.id,
      detail.carId
    );
    setdataActivityTimeExpired(res);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };
  const columns = [
    {
      key: "activityName",
      dataIndex: "activityName",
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
      key: "username",
      dataIndex: "username",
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
      key: ["carActivity", "activityName"],
      dataIndex: ["carActivity", "activityName"],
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
      key: "username",
      dataIndex: "username",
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
          dataSource={dataActivityTimeExpired}
          columns={columnsCal as any}
          rowKey={(e: ITypeCar) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
        <Divider orientation="left" plain>
          <Typography className="font-bold  text-lg">{`ตารางประวัติการซ่อมบำรุง`}</Typography>
        </Divider>
        <Table
          dataSource={dataSource}
          columns={columns as any}
          pagination={pagination}
          onChange={onChangePagination}
          rowKey={(e: ITypeCarActivitylog) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
      </Modal>
    </>
  );
};
