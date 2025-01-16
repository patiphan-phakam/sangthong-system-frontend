import {
  Avatar,
  Button,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
  Tooltip,
} from "antd";
import React from "react";
import { ITypeCar } from "../common";
import { CarManagementModalDetail } from "./car-management-modal-detail";

export interface prop {
  dataSource: ITypeCar[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (form: ITypeCar | undefined, status: boolean) => void;
  onShowDeleteModal: (carId: string | undefined) => void;
}

export const CarManagementTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
  onShowEditModal,
  onShowDeleteModal,
}): React.ReactElement => {
  const columns: TableColumnsType<ITypeCar> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      fixed: "left",
      align: "center",
      width: "5%",
      render: (value: number, row: ITypeCar, index: number) => {
        return (
          index +
          1 +
          (Number(pagination.current) - 1) * Number(pagination.pageSize)
        );
      },
    },
    {
      title: "ชื่อรถยนต์",
      dataIndex: "carName",
      key: "carName",
      fixed: "left",
    },
    {
      title: "รูปรถยนต์",
      dataIndex: "id",
      key: "id",
      width: "10%",
      render: (values: number, events: ITypeCar, index: number) => {
        return (
          <Tooltip
            placement="top"
            title={
              <>
                <Avatar
                  shape="square"
                  size={150}
                  src={
                    events.pathImage instanceof Blob
                      ? URL.createObjectURL(events.pathImage)
                      : ""
                  }
                />
              </>
            }
          >
            <Avatar
              shape="square"
              size={50}
              src={
                events.pathImage instanceof Blob
                  ? URL.createObjectURL(events.pathImage)
                  : ""
              }
            />
          </Tooltip>
        );
      },
    },
    {
      title: "ยี่ห้อ",
      dataIndex: "carBrand",
      key: "carBrand",
    },
    {
      title: "รุ่นที่ผลิต",
      dataIndex: "carModel",
      key: "carModel",
    },
    {
      title: "ป้ายทะเบียน",
      dataIndex: "carRegistration",
      key: "carRegistration",
    },
    {
      title: "เลขไมล์",
      dataIndex: "carMileage",
      key: "carMileage",
    },
    {
      title: "สถานะของรถยนต์",
      dataIndex: "status",
      key: "status",
      width: "10%",
      align: "center",
      render: (value: boolean) => {
        return value === true ? (
          <Tag color="success">{`พร้อมใช้งาน`}</Tag>
        ) : (
          <Tag color="error">{`ไม่พร้อมใช้งาน`}</Tag>
        );
      },
    },
    {
      title: "รายละเอียด",
      dataIndex: "id",
      key: "id",
      width: "10%",
      align: "center",
      render: (value: string, events: ITypeCar, index: number) => {
        return <CarManagementModalDetail detail={events} />;
      },
    },
    {
      title: "การจัดการ",
      dataIndex: "id",
      width: "10%",
      key: "id",
      fixed: "right",
      align: "center",
      render: (id: number, row: ITypeCar) => (
        <div className=" flex space-x-2 justify-center">
          <Button
            onClick={() => onShowEditModal(row, true)}
            size="small"
            type="primary"
          >
            {`แก้ไข`}
          </Button>
          <Button
            onClick={() => onShowDeleteModal(row.carId)}
            size="small"
            danger
            type="primary"
          >
            {`ลบ`}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        // loading={loading}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(e: ITypeCar) => e.id}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
