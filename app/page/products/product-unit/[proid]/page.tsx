"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, Form, message, TablePaginationConfig } from "antd";
import { useParams } from "next/navigation";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ProductUnitTable } from "./components/table";
import { IProductUnit } from "../types";
import { useEffect, useState } from "react";
import ProductUnitServices from "../services/product-unit.service";
import ProductUnitCreateModal from "./components/modal-create";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const { proid } = useParams();
  const [form] = Form.useForm();
  const [dataSource, setDataSource] = useState<IProductUnit[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);
  const productUnitServices = ProductUnitServices(useAxiosAuth);
  const [data, setData] = useState<IProductUnit>({} as IProductUnit);
  const [action, setAction] = useState<string>("create");

  useEffect(() => {
    if (loading) featchData();
  }, [loading]);

  const featchData = async () => {
    if (proid) {
      const result = await productUnitServices.findByProId(proid.toString());
      if (!result) {
        message.error(tr("ไม่สามารถดึงข้อมูลได้"));
        setLoading(false);
        return;
      }
      setDataSource(result);
      setLoading(false);
    }
  };

  const handleSubmit = async (dataProduct: IProductUnit) => {
    try {
      const data = {
        ...dataProduct,
        proId: proid?.toString(),
      };
      if (action === "edit") {
        await productUnitServices.update(dataProduct.unitId, data);
        message.success(tr("บันทึกหน่วยสินค้าแล้ว"));
      } else {
        await productUnitServices.create(data);
      }
      message.success(tr("เพิ่มหน่วยสินค้าแล้ว"));
      setModalOpen(false);
      setLoading(true);
    } catch (err) {
      console.error(err);
      message.error(tr("บันทึกหน่วยสินค้าไม่สำเร็จ — ลองใหม่อีกครั้ง"));
    }
  };

  const onClickModal = async (status: string, data: IProductUnit) => {
    form.resetFields();
    if (data) {
      setAction(status);
      setData(data);
      form.setFieldsValue({
        proId: data.proId,
        orderUnit: data.orderUnit,
        unitName: data.unitName,
        unitNum: data.unitNum,
        unitNumPrice: data.unitNumPrice,
        unitNumCheck: data.unitNumCheck,
      });
      setModalOpen(true);
    }
  };

  const handleDelete = async (unitId: string) => {
    try {
      await productUnitServices.delete(unitId);
      message.success(tr("ลบหน่วยสินค้าแล้ว"));
      setLoading(true);
    } catch (err) {
      console.error(err);
      message.error(tr("ลบหน่วยสินค้าไม่สำเร็จ — ลองใหม่อีกครั้ง"));
    }
  };

  return (
    <Card>
      <ProductUnitTable
        loading={loading}
        onClickModal={onClickModal}
        confirmDelete={handleDelete}
        data={dataSource}
      />
      <ProductUnitCreateModal
        form={form}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        data={data}
        action={action}
      />
    </Card>
  );
}
