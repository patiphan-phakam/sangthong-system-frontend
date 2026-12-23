"use client";
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Form,
  message,
  Spin,
  TablePaginationConfig,
  UploadFile,
  UploadProps,
} from "antd";
import React, { useEffect, useState } from "react";
import { TproductCreateDto, TproductData } from "./common";
import { useForm } from "antd/es/form/Form";
import { ProductCreate } from "./components/product-create";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ProductServices from "./services/product.service";
import { ProductTable } from "./components/product-table";
import { ProductFilter } from "./components/product-filter";
import dayjs from "dayjs";
export default function ProductPage() {
  const [FormFilter] = Form.useForm();
  const useAxiosAuth = UseAxiosAuth();
  const productServices = ProductServices(useAxiosAuth);
  const [form] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [dataSource, setDataSource] = useState<{
    data: TproductData[];
    total: number;
  }>({ data: [], total: 0 });
  const [params, setParams] = useState<{
    nameThai?: string;
    barcode?: string;
    TypeNo?: string;
  }>({});
  const [isModalOpen, setIsModalOpen] = useState<{
    open: boolean;
    type: "create" | "edit" | "delete" | "close";
  }>({ open: false, type: "create" });
  useEffect(() => {
    if (loading) {
      fecthData();
    }
  }, [loading]);

  const onClickModal = async (
    open: boolean,
    type: "create" | "edit" | "delete" | "close",
    record: TproductData | null
  ) => {
    if (type === "edit" || type === "delete") {
      form.setFieldsValue({ ...record, expired: dayjs(record?.expired) });
    }
    setIsModalOpen({ open: open, type });
  };

  const fecthData = async () => {
    try {
      const current = Number(pagination.current) - 1;
      const pageSize = Number(pagination.pageSize);
      const skip = current * pageSize;
      const take = pageSize;
      const { data, total } = await productServices.findProduct(
        params,
        take,
        skip
      );
      setPagination((prev) => ({
        ...prev,
        total: total,
      }));
      setDataSource({ data, total });
      setLoading(false);
    } catch (err) {
      console.log(err);
    }
  };

  const onFilter = async (event: {
    nameThai: string;
    barcode: string;
    TypeNo: string;
    proId: string;
  }) => {
    let search = {};
    if (event.nameThai) {
      search = { ...search, nameThai: { contains: event.nameThai } };
    }
    if (event.barcode) {
      search = { ...search, barcode: { contains: event.barcode } };
    }
    if (event.TypeNo) {
      search = { ...search, TypeNo: { contains: event.TypeNo } };
    }
    if (event.proId) {
      search = { ...search, proId: { contains: event.proId } };
    }
    setParams(search);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };

  const onFinish = async (event: TproductCreateDto) => {
    if (isModalOpen.type === "edit") {
      const { proId } = form.getFieldsValue(true);
      await productServices
        .updateProduct(proId, event)
        .then((response) => {
          message.success(tr("บันทึกแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    } else if (isModalOpen.type === "create") {
      await productServices
        .createProduct(event)
        .then(({ data }) => {
          message.success(tr("เพิ่มแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("เพิ่มไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    } else {
      await productServices
        .deleteProduct(event.proId as string)
        .then(({ data }) => {
          message.success(tr("ลบแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("ลบไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    }
    setIsModalOpen({ open: false, type: "create" });
    form.resetFields();
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };

  return (
    <>
      <Spin spinning={loading} size="large">
        <Card
          styles={{ body: { padding: 5 } }}
          title={
            <div className=" flex justify-between pb-2">
              <div className=" font-bold text-2xl ">{tr("สินค้า")}</div>
              <Button
                type="primary"
                onClick={() => onClickModal(true, "create", null)}
              >
                {tr("เพิ่ม")}
              </Button>
            </div>
          }
        >
          <ProductFilter FormFilter={FormFilter} onFilter={onFilter} />
        </Card>
        <Card styles={{ body: { padding: 5 } }}>
          <ProductTable
            onClickModal={onClickModal}
            dataSource={dataSource}
            onChangePagination={onChangePagination}
            pagination={pagination}
            loading={loading}
          />
          <ProductCreate
            form={form}
            onClickModal={onClickModal}
            onFinish={onFinish}
            isModalOpen={isModalOpen}
          />
        </Card>
      </Spin>
    </>
  );
}
