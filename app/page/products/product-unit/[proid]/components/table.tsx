import { Button, message, Popconfirm, PopconfirmProps, Table } from "antd";
import React from "react";
import { formatDateTimeTh } from "@/utils";
import { IProductUnit } from "../../types";

type Props = {
  onClickModal: (status: "create" | "edit", record: IProductUnit) => void;
  confirmDelete: (unitId: string) => void;
  data: IProductUnit[];
  loading?: boolean;
};

export const ProductUnitTable: React.FC<Props> = ({
  data,
  onClickModal,
  confirmDelete,
  loading,
}) => {
  const confirm = (unitId: string) => {
    confirmDelete(unitId);
  };

  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
      render: (value: number, data: IProductUnit, index: number) => index + 1,
    },
    {
      title: "รหัสสินค้า",
      dataIndex: "proId",
      key: "proId",
      width: "5%",
    },
    {
      title: "ชื่อหน่วย",
      dataIndex: "unitName",
      key: "unitName",
      width: "10%",
    },
    {
      title: "ลำดับหน่วย",
      dataIndex: "orderUnit",
      key: "orderUnit",
      width: "10%",
    },

    {
      title: "จำนวนต่อหน่วย",
      dataIndex: "unitNum",
      key: "unitNum",
      width: "10%",
    },
    {
      title: "จำนวนต่อหน่วย (เช็ค)",
      dataIndex: "unitNumCheck",
      key: "unitNumCheck",
      width: "10%",
    },
    {
      title: "จำนวนต่อหน่วย (ราคา)",
      dataIndex: "unitNumPrice",
      key: "unitNumPrice",
      width: "10%",
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
    {
      title: "จัดการ",
      dataIndex: "id",
      key: "id",
      width: "10%",
      render: (value: string, record: IProductUnit, index: number) => {
        return (
          <div className="flex justify-center gap-2">
            <Button
              type="primary"
              size="small"
              onClick={() => onClickModal("edit", record)}>{`อัพเดต`}</Button>
            <Popconfirm
              title="ลบหน่วยนี้?"
              description="ต้องการลบรายการนี้หรือไม่?"
              onConfirm={() => confirm(record.unitId)}
              okText="ยืนยัน"
              cancelText="ยกเลิก">
              <Button type="primary" size="small" danger>
                ลบ
              </Button>
            </Popconfirm>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <div className="flex justify-end">
        <Button
          type="primary"
          onClick={() => onClickModal("create", {} as IProductUnit)}
          className="mb-2">{`เพิ่มหน่วยสินค้า`}</Button>
      </div>
      <div>
        <Table scroll={{ x: "max-content" }}
          size="small"
          loading={loading}
          dataSource={data}
          columns={columns}
          pagination={false}
          rowKey={`id`}
        />
      </div>
    </>
  );
};
