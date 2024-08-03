"use client";
import {
  Button,
  Card,
  Col,
  Collapse,
  Divider,
  Form,
  Input,
  Row,
  Spin,
  TablePaginationConfig,
  message,
  Image,
  Typography,
  DatePicker,
  Space,
  Modal,
  Select,
  InputNumber,
} from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../services/bill.service";
import {
  TbillDetailFilter,
  TBillProducts,
  TdataBillWithdraw,
  TdataBillWithdrawDetailCreate,
  TmanagementDataDetail,
} from "../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailProduct } from "./components/bill-detail-product";
import dayjs from "dayjs";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";
import TransportServices from "../../transportation-line/services/index.service";
import { ITCustomer } from "../../transportation-line/common";
import ProductServices from "../../products/product/services/product.service";
import { TmanageData, TproductData } from "../../products/product/common";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const transportServices = TransportServices(useAxiosAuth);
  const productServices = ProductServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [form] = useForm();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [billProducts, setBillProducts] = useState<TBillProducts[]>([]);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: { billId: params.billid },
    loading: false,
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
    dataBill: null,
    dataBillWithdraw: null,
  });
  const [managementProduct, setManagementProduct] = useState<TmanageData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: false,
    statusModal: false,
    dataProduct: [],
    dataProductCount: 0,
  });

  const [customerList, setCustomerList] = useState<ITCustomer[]>([]);
  useEffect(() => {
    featchData();
  }, []);
  useEffect(() => {
    if (managementProduct.loading) featchProduct();
  }, [managementProduct.loading]);
  const featchData = async () => {
    const customers = await transportServices.findCustomerList();
    console.log(customers);
    setCustomerList(customers);
  };
  const featchProduct = async () => {
    const skip =
      (Number(managementProduct.pagination.current) - 1) *
      Number(managementProduct.pagination.pageSize);
    const take = Number(managementProduct.pagination.pageSize);
    const productSelectedId = billProducts.map((data) => data.proId);
    const resProdct = await productServices.findProduct(
      { ...managementProduct.params, proId: { notIn: productSelectedId } },
      skip,
      take
    );
    setManagementProduct({
      ...managementProduct,
      loading: false,
      dataProduct: resProdct.data,
      dataProductCount: resProdct.total,
      pagination: { ...managementProduct.pagination, total: resProdct.total },
    });
  };
  const resetProduct = async () => {
    setManagementProduct({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 10,
      },
      params: {},
      titleModal: "",
      loading: false,
      statusModal: false,
      dataProduct: [],
      dataProductCount: 0,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  function selectCustomer(cusId: string): void {
    const cust = customerList.find((cus) => cus.cusId === cusId);
    form.setFieldsValue({
      cusIdMembersoft: cust?.cusIdMembersoft,
    });
  }
  const onChangePaginationProduct = (pagination: TablePaginationConfig) => {
    setManagementProduct({
      ...managementProduct,
      pagination: { ...pagination },
      loading: true,
    });
  };
  const selectProduct = (row: TproductData, index: number | undefined) => {
    const product = { proId: row.proId, nameThai: row.nameThai };
    setBillProducts([...billProducts, product]);
  };
  function removeProductItems(index: number): void {
    setBillProducts((prevState) => {
      // Create a new array excluding the element at the specified index
      const billProduct = [...prevState];
      billProduct.splice(index, 1);
      return billProduct;
    });
  }

  function updateBillProductsNum(
    index: number,
    value: string | number | null
  ): void {
    const data: TBillProducts[] = billProducts;
    data[index] = { ...data[index], proNum: value };
    // setBillProducts()
  }

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" text-1xl">รายละเอียดบิล</div>
            <div></div>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <div className=" flex justify-center">
          <Title level={4} style={{ marginTop: "15px", marginBottom: "15px" }}>
            เบิกบิล
          </Title>
        </div>
        <Form layout="vertical" size="small" form={form}>
          <Row gutter={[20, 0]}>
            <Col span={24} md={8}>
              <Form.Item
                label="ลูกค้า"
                name={"cusId"}
                rules={[{ required: true, message: "กรุณาเลือกลูกค้า" }]}
              >
                <Select
                  onSelect={selectCustomer}
                  options={customerList.map((data) => ({
                    value: data.cusId,
                    label: data.storeName,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="รหัสลูกค้า" name={"cusId"}>
                <Input readOnly />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item label="cusIdMembersoft" name={"cusIdMembersoft"}>
                <Input readOnly />
              </Form.Item>
            </Col>

            {/* <Col span={24} md={8}>
              <Form.Item label="ชื่อร้าน" name={""}>
                <Input readOnly />
              </Form.Item>
            </Col> */}
            <Col span={24} md={8}>
              <Form.Item label="ประเภทการชำระ" name={"paymentType"}>
                <Select
                  allowClear
                  options={[
                    { value: "เช็ค", option: "เช็ค" },
                    { value: "เงินสด", option: "เงินสด" },
                    { value: "เงินโอน", option: "เงินโอน" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                label="ระยะเวลาการชำระ (วัน)"
                name={"paymentPeriod"}
                className=" w-full"
              >
                <InputNumber />
              </Form.Item>
            </Col>
            <Col span={24} md={8}></Col>
            <Col span={24} md={8}>
              <Form.Item label="ประเภทการจัดส่ง" name={"deliveryStatus"}>
                <Select
                  allowClear
                  options={[
                    { value: "ขนส่งร้าน", option: "ขนส่งร้าน" },
                    { value: "ขนส่งเอกชน", option: "ขนส่งเอกชน" },
                    { value: "มารับเอง", option: "มารับเอง" },
                    { value: "ส่งรอบเมือง", option: "ส่งรอบเมือง" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24} md={24}>
              <Form.Item label="หมายเหตุ">
                <TextArea />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>
      <Card>
        <BillDetailProduct
          formFilter={formFilter}
          managementProduct={managementProduct}
          setManagementData={function (data: TmanageData): void {
            throw new Error("Function not implemented.");
          }}
          featchProduct={featchProduct}
          resetProduct={resetProduct}
          onChangePagination={onChangePaginationProduct}
          selectProduct={selectProduct}
        />
      </Card>
      <Card title="ข้อมูล">
        <BillDetailTable
          // managementData={managementData}
          // onChangePagination={onChangePagination}
          billProducts={billProducts}
          removeProductItems={removeProductItems}
          updateBillProductsNum={updateBillProductsNum}
        />
      </Card>

      {contextHolder}
    </Spin>
  );
}
