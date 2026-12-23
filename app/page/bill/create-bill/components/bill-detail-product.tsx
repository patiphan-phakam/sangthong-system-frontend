import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Col,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Spin,
  Table,
  TablePaginationConfig,
  TableProps,
} from "antd";
import React, { useState } from "react";
import {
  TdataBillWithdrawDetailCreate,
  TdataBillWithDrawDetail,
} from "../../common";
import BillServices from "../../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import {
  TmanageData,
  TproductData,
  TproductFilter,
} from "../../../products/product/common";

type Props = {
  managementProduct: TmanageData;
  setManagementData: (data: TmanageData) => void;
  resetProduct: () => void;
  featchProduct: () => void;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  selectProduct: (row: TproductData, index: number | undefined) => void;
  customerPriceKey: string | undefined;
  handleSearchProduct: (value: TproductFilter) => void;
};

export const BillDetailProduct: React.FC<Props> = ({
  managementProduct,
  setManagementData,
  resetProduct,
  featchProduct,
  onChangePagination,
  selectProduct,
  customerPriceKey,
  handleSearchProduct,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [formSearch] = useForm();
  const [modalConfrim, setModalConfrim] = useState<boolean>(false);
  const [dataSearch, setDataSearch] = useState<TdataBillWithDrawDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [optionProductUnit, setOptionProductUnit] = useState<
    {
      id: number;
      unitId: null;
      orderUnit: number;
      unitName: string;
      unitNum: number;
      unitNumPrice: number;
      unitNumCheck: number;
      createdAt: string;
      updatedAt: null;
      proId: string;
    }[]
  >([]);

  function showProductModal(): void {
    resetProduct();
    onChangePagination({ total: 0, pageSize: 10, current: 1 });
    setModalConfrim(true);
  }
  function cancelProductModal(): void {
    setModalConfrim(false);
    resetProduct();
  }
  const columns: TableProps<TproductData>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (id, record, index: number) => index + 1,
      width: 10,
    },

    {
      title: tr("รหัสสินค้า"),
      dataIndex: "proId",
      key: "proId",
      width: 20,
    },

    {
      title: tr("ชื่อสินค้า"),
      dataIndex: "nameThai",
      key: "nameThai",
      width: 50,
    },
    // {
    //   title: "ชื่อสินค้า TH",
    //   dataIndex: "indications",
    //   key: "indications",
    //   width: 50,
    // },
  ];
  return (
    <>
      <div className=" flex justify-end">
        <Button
          type="primary"
          onClick={showProductModal}
          disabled={customerPriceKey ? false : true}
        >{tr("เพิ่มสินค้า")}</Button>
      </div>
      <Modal
        width={1200}
        title={tr("ข้อมูลสินค้า")}
        open={modalConfrim}
        // onOk={handleOk}
        onCancel={cancelProductModal}
        footer={[]}
      >
        <Form
          form={formSearch}
          onFinish={handleSearchProduct}
          layout="vertical"
        >
          <div className=" grid md:grid-cols-4 gap-4">
            <div>
              <Form.Item<TproductFilter>
                label={tr("รหัสสินค้า")}
                name={`proId`}
                className="m-0"
              >
                <Input />
              </Form.Item>
            </div>
            <div>
              <Form.Item<TproductFilter>
                label={tr("ชื่อสินค้า")}
                name={`nameThai`}
                className="m-0"
              >
                <Input />
              </Form.Item>
            </div>
            <div></div>
          </div>
          <div className=" flex justify-end">
            <Form.Item className="m-0 pt-1">
              <Space>
                <Button type="primary" htmlType="submit">
                  {tr("ค้นหา")}
                </Button>
              </Space>
            </Form.Item>
          </div>
        </Form>
        <Table
          loading={managementProduct.loading}
          rowKey={"id"}
          columns={columns}
          dataSource={managementProduct.dataProduct}
          pagination={managementProduct.pagination}
          onChange={onChangePagination}
          scroll={{ x: 80 }}
          onRow={(record, rowIndex) => {
            function handleSelectPeoduct(
              record: TproductData,
              rowIndex: number | undefined
            ): void {
              selectProduct(record, rowIndex);
              setModalConfrim(false);
              resetProduct();
            }

            return {
              onClick: (event) => handleSelectPeoduct(record, rowIndex), // click row
              // onDoubleClick: (event) => {}, // double click row
              // onContextMenu: (event) => {}, // right button click row
              // onMouseEnter: (event) => {}, // mouse enter row
              // onMouseLeave: (event) => {}, // mouse leave row
            };
          }}
        />
      </Modal>
    </>
  );
};
