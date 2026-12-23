import { tr } from "@/app/lib/pif/i18n";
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
  Image,
  TablePaginationConfig,
  Tag,
  Typography,
  InputNumber,
} from "antd";
import { formatDate, formatNumber, formatNumberWithCommas } from "@/utils";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "../services";
import CarActivityLogService from "../../cars-activity-log/services";
import { ITypeCarActivitylog } from "../../cars-activity-log/common";
import CarActivityService from "../../cars-activity/services";
import { number } from "framer-motion";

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
      title: tr("ประเภทการซ่อมบำรุง"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "wayOfCalculator"],
      title: tr("รอบตรวจเช็ค"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "numbersOrDays"],
      title: tr("กำหนดที่ต้องไปตรวจ"),
      render: formatNumber,
    },
    {
      key: "username",
      dataIndex: "username",
      title: tr("คนทำรายการ"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "createdAt"],
      title: tr("วันที่ทำรายการ"),
      render: (e: string) => formatDate(e),
    },
  ];

  const columnsCal = [
    {
      key: "id",
      dataIndex: ["carActivity", "activityName"],
      title: tr("ประเภทการซ่อมบำรุง"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "wayOfCalculator"],
      title: tr("รอบตรวจเช็ค"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "numbersOrDays"],
      title: tr("กำหนดที่ต้องไปตรวจ"),
      render: formatNumber,
    },
    {
      key: "username",
      dataIndex: "username",
      title: tr("คนทำรายการ"),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "createdAtLog"],
      title: tr("วันที่ทำรายการ"),
      render: (e: string) => formatDate(e),
    },
    {
      key: "id",
      dataIndex: ["carActivity", "totalSum"],
      title: tr("กำหนดรายการ"),
      render: (e: string) => {
        if (typeof e === "number") {
          return formatNumber(e);
        } else {
          return e;
        }
      },
    },
  ];

  return (
    <>
      <Button type="primary" ghost onClick={() => setModalOpen(true)}>
        {tr("รายละเอียด")}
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
            {tr("รายละเอียดรถยนต์")}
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
                label={<div className="font-bold">{tr("รูปภาพ :")}</div>}
                className="text-center"
              >
                <Image
                  src={
                    detail.pathImage
                      ? `${process.env.BACKEND_URL}/api/car/get-image/${detail.pathImage.carImageId}`
                      : "error"
                  }
                  width={125}
                  fallback="data:image/png;base64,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"
                />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carName"}
                label={<div className="font-bold">{tr("ชื่อรถยนต์ :")}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carBrand"}
                label={<div className="font-bold">{tr("ยี่ห้อรถยนต์ :")}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carModel"}
                label={<div className="font-bold">{tr("รุ่นที่ผลิต :")}</div>}
              >
                <Input className="border-none" />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"carMileage"}
                label={<div className="font-bold">{tr("ระยะไมล์ที่ใช้งาน :")}</div>}
              >
                <InputNumber
                  className="border-none w-full"
                  formatter={(value) => {
                    if (value === undefined || value === null) return "";
                    return value
                      .toString()
                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                  }}
                  parser={(value) => {
                    if (!value) return "";
                    return value.replace(/,/g, "");
                  }}
                />
              </Form.Item>
            </Col>
            <Col md={6} sm={12} xs={12}>
              <Form.Item
                name={"status"}
                label={<div className="font-bold">{tr("สถานะรถยนต์ :")}</div>}
              >
                <Tag color={detail.status === true ? "green" : "red"}>
                  {detail.status === true ? tr("พร้อมใช้งาน") : tr("ไม่พร้อมใช้งาน")}
                </Tag>
              </Form.Item>
            </Col>
          </Row>
        </Form>
        <Divider orientation="left" plain>
          <Typography className="font-bold  text-lg">{tr("รายละเอียดและกำหนดเวลา")}</Typography>
        </Divider>
        <Table
          dataSource={dataActivityTimeExpired}
          columns={columnsCal as any}
          rowKey={(e: ITypeCar) => e.id}
          size="small"
          scroll={{ x: "max-content" }}
        />
        <Divider orientation="left" plain>
          <Typography className="font-bold  text-lg">{tr("ตารางประวัติการซ่อมบำรุง")}</Typography>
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
