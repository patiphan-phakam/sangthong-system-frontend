"use client";
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Modal,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ProductServices from "./services/product.service ";
import { ProductTable } from "./components/table";
import { TproductData } from "../product/common";

export default function ProductPage() {
  const useAxiosAuth = UseAxiosAuth();
  const [form] = useForm();
  const [formFilter] = Form.useForm();
  const [dataSource, setDataSource] = useState<TproductData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<any>({});
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const productServices = ProductServices(useAxiosAuth);

  useEffect(() => {
    if (loading) featchData();
  }, [loading]);

  const featchData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const result = await productServices.findAll(filter, skip, take);
    if (!result) {
      message.error(tr("ไม่สามารถดึงข้อมูลได้"));
      setLoading(false);
      return;
    }
    setDataSource(result.data);
    setPagination((prev) => ({
      ...prev,
      total: result.total,
    }));
    setLoading(false);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination((prev) => ({ ...prev, ...pagination }));
  };

  const onSubmitFilters = (values: any) => {
    const { proId, nameThai } = values;
    setFilter({
      proId: proId ? { contains: proId } : undefined,
      nameThai: nameThai ? { contains: nameThai } : undefined,
    });
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };
  return (
    <Card
      styles={{ body: { padding: 5 } }}
      title={
        <div className=" flex justify-between pb-2">
          <div className=" font-bold text-2xl ">{tr("หน่วยสินค้า")}</div>
        </div>
      }
    >
      <Card styles={{ body: { padding: 5 } }}>
        <Form
          form={formFilter}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitFilters}
        >
          <div className=" grid grid-cols-2 gap-2">
            <Form.Item label="Pro Id:" name={"proId"} className="m-1">
              <Input />
            </Form.Item>
            <Form.Item label="Pro Name:" name={"nameThai"} className="m-1">
              <Input />
            </Form.Item>
          </div>

          <div className=" flex justify-end">
            <Form.Item className=" m-1">
              <Button htmlType="submit">{tr("ค้นหา")}</Button>
            </Form.Item>
          </div>
        </Form>
      </Card>
      <Spin spinning={loading} size="large">
        <Card styles={{ body: { padding: 5 } }}>
          <ProductTable
            dataSource={dataSource}
            onChangePagination={onChangePagination}
            pagination={pagination}
          />
        </Card>
      </Spin>
    </Card>
  );
}
