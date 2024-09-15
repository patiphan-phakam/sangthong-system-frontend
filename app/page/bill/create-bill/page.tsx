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
import { useParams, useRouter } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailProduct } from "./components/bill-detail-product";
import dayjs from "dayjs";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";
import TransportServices from "../../transportation-line/services/index.service";
import { ITCustomer } from "../../transportation-line/common";
import ProductServices from "../../products/product/services/product.service";
import {
  TmanageData,
  TproductData,
  TproductFilter,
} from "../../products/product/common";
import CustomerServices from "../../customers-management/customers/services/index.service";

const { Title, Text } = Typography;

export default function PageDetail() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const transportServices = TransportServices(useAxiosAuth);
  const customerServices = CustomerServices(useAxiosAuth);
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
  const [customerPriceKey, setCustomerPriceKey] = useState<string | undefined>(
    undefined
  );
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [customerList, setCustomerList] = useState<ITCustomer[]>([]);
  useEffect(() => {
    featchData();
  }, []);
  useEffect(() => {
    if (managementProduct.loading) featchProduct();
  }, [managementProduct.loading]);
  const featchData = async () => {
    const customers = await transportServices.findCustomerList();
    setCustomerList(customers);
  };
  const featchProduct = async () => {
    const skip =
      (Number(managementProduct.pagination.current) - 1) *
      Number(managementProduct.pagination.pageSize);
    const take = Number(managementProduct.pagination.pageSize);
    const productSelectedId = billProducts.map((data) => data.proId);
    const resProdct = await productServices.findProduct(
      {
        AND: [
          { ...managementProduct.params },
          { proId: { notIn: productSelectedId } },
        ],
      },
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

  async function selectCustomer(cusId: string): Promise<void> {
    setBillProducts([]);
    const cust = customerList.find((cus) => cus.cusId === cusId);

    if (cust) {
      if (cust?.cusPriceNo) {
        const resPrice = await customerServices.findCustomerPrice(
          cust?.cusPriceNo
        );
        setCustomerPriceKey(resPrice.priceKey);
      } else {
        setCustomerPriceKey(undefined);
      }

      form.setFieldsValue({
        cusIdMembersoft: cust?.cusIdMembersoft,
        storeName: cust?.storeName,
      });
    } else {
      form.resetFields();
    }
  }
  const onChangePaginationProduct = (pagination: TablePaginationConfig) => {
    setManagementProduct({
      ...managementProduct,
      pagination: { ...pagination },
      loading: true,
    });
  };
  function handleSearchProduct(value: TproductFilter): void {
    const param = {
      ...(value.proId && { proId: { contains: value.proId } }),
      ...(value.nameThai && { nameThai: { contains: value.nameThai } }),
    };
    setManagementProduct({
      ...managementProduct,
      params: param,
      loading: true,
    });
  }
  const selectProduct = async (
    row: TproductData,
    index: number | undefined
  ) => {
    if (customerPriceKey) {
      const resProductUnit = await billServices.findProductUnit(row.proId);
      const resPrice = await billServices.findPriceBySelectProduct(
        row.proId,
        customerPriceKey
      );
      const product = {
        proId: row.proId,
        nameThai: row.nameThai,
        unitList: resProductUnit,
        priceCal: Number(resPrice.price) ? Number(resPrice.price) : 0,
      };
      setBillProducts([...billProducts, product]);
    }
  };
  function removeProductItems(index: number): void {
    setBillProducts((prevState) => {
      // Create a new array excluding the element at the specified index
      const billProduct = [...prevState];
      billProduct.splice(index, 1);
      return billProduct;
    });
  }
  const onSelectProductUnit = (
    index: number,
    unitId: number | string | null
  ) => {
    const products = billProducts;
    const unitCalPrice = products[index].unitList.find(
      (unit) => unit.id === unitId
    );
    const proPrice =
      products[index].priceCal && unitCalPrice?.unitNumPrice
        ? products
          ? products[index].priceCal
          : 0 / unitCalPrice.unitNumPrice
        : 0;
    products[index] = { ...products[index], proPrice: proPrice };

    setBillProducts([...products]);
  };
  function updateBillProductsNum(
    index: number,
    value: string | number | null
  ): void {
    const data: TBillProducts[] = billProducts;
    const proPrice = data?.[index]?.proPrice ?? 0;
    const proPriceTotal = (value ? Number(value) : 0) * proPrice;
    data[index] = {
      ...data[index],
      proNum: value,
      proPriceTotal: proPriceTotal,
    };
    const total = data.reduce(
      (sum, current) => sum + Number(current.proPriceTotal),
      0
    );
    setTotalPrice(total + proPriceTotal);
    setBillProducts([...data]);
  }

  async function handleSaveBill(values: any) {
    const bill = {
      cusId: values.cusId,
      storeName: values.storeName,
      totalPrice: totalPrice,
      billStatus: "NEW",
      paymentType: values.paymentType,
      paymentPeriod: String(values.paymentPeriod),
      remark: values.remark,
      deliveryStatus: values.deliveryStatus,
      shippingAddress: "",
    };
    const billDetail = billProducts.map((data) => ({
      proId: data.proId,
      proName: data.nameThai,
      proNum: data.proNum,
      proUnit: data.proUnit,
      proPrice: String(data.proPrice),
      proPriceTotal: String(data.proPriceTotal),
    }));
    const form = { ...bill, billDetail: billDetail };
    await billServices
      .createBill(form)
      .then((data) => {
        message.success("สำเร็จ");
        router.push("/page/bill");
      })
      .catch((err) => {
        message.error(err.message);
      });
  }

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" text-1xl">รายละเอียดบิล {customerPriceKey} </div>
            <div></div>
          </div>
        }
        styles={{ body: { paddingTop: "0px" } }}
      >
        <Form
          layout="vertical"
          size="small"
          form={form}
          onFinish={handleSaveBill}
        >
          <div className=" mt-5 flex justify-between ">
            <Title
              level={4}
              style={{ marginTop: "15px", marginBottom: "15px" }}
            >
              เบิกบิล
            </Title>
            <Button type="primary" htmlType="submit">
              Save
            </Button>
          </div>
          <Row gutter={[20, 0]}>
            <Col span={24} md={8}>
              <Form.Item
                label="ลูกค้า"
                name={"cusId"}
                rules={[{ required: true, message: "กรุณาเลือกลูกค้า" }]}
              >
                <Select
                  onSelect={selectCustomer}
                  showSearch
                  optionFilterProp="label"
                  options={customerList.map((data) => ({
                    value: data.cusId,
                    label: `${data.cusIdMembersoft} : ${data.storeName}`,
                  }))}
                />
              </Form.Item>
              <Form.Item name={"storeName"} hidden>
                <Input readOnly />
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
              <Form.Item
                label="ประเภทการชำระ"
                name={"paymentType"}
                rules={[{ required: true, message: "กรุณาเลือก" }]}
              >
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
                rules={[{ required: true, message: "กรุณากรอก" }]}
              >
                <InputNumber />
              </Form.Item>
            </Col>
            <Col span={24} md={8}>
              <Form.Item
                label="ประเภทการจัดส่ง"
                name={"deliveryStatus"}
                rules={[{ required: true, message: "กรุณาเลือก" }]}
              >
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
              <Form.Item label="หมายเหตุ" name={"remark"}>
                <TextArea />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>
      <Card>
        <BillDetailProduct
          managementProduct={managementProduct}
          setManagementData={function (data: TmanageData): void {
            throw new Error("Function not implemented.");
          }}
          featchProduct={featchProduct}
          resetProduct={resetProduct}
          onChangePagination={onChangePaginationProduct}
          selectProduct={selectProduct}
          customerPriceKey={customerPriceKey}
          handleSearchProduct={handleSearchProduct}
        />
      </Card>
      <Card title="ข้อมูล">
        <BillDetailTable
          // managementData={managementData}
          // onChangePagination={onChangePagination}
          billProducts={billProducts}
          removeProductItems={removeProductItems}
          updateBillProductsNum={updateBillProductsNum}
          onSelectProductUnit={onSelectProductUnit}
        />
      </Card>

      {contextHolder}
    </Spin>
  );
}
