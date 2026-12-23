"use client";
import { tr } from "@/app/lib/pif/i18n";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { Card, Form, message, Modal, Spin, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { ProductTypeCreate } from "./components/product-type-create";
import ProductTypeService from "./services/product-type.service";
import { ProductTypeTable } from "./components/product-type-table";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { ProductTypeFilter } from "./components/product-type-filter";
import { ProductTypeEdit } from "./components/product-type-edit";

const ProductTypePage = () => {
  const [formAdd] = Form.useForm();
  const [formEdit] = Form.useForm();
  const [formFilter] = Form.useForm();
  const useAuth = useAxiosAuth();
  const producttypeservice = ProductTypeService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [openModalEdit, setOpenModalEdit] = useState<boolean>(false);
  const [dataSource, setDataSource] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [params, setParams] = useState<any>({
    carName: undefined,
    createAt: undefined,
    carBrand: undefined,
    carModel: undefined,
    carRegistration: undefined,
  });

  useEffect(() => {
    if (loading) fecthData();
  }, [loading, params]);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result = await producttypeservice.findAll(take, skip, params);
    setDataSource(result?.data);
    setPagination({
      ...pagination,
      total: result?.total,
    });
    setLoading(false);
  };

  const onSubmitFilters = async (form: any) => {
    let newParams: any = {};
    const { name } = form;
    if (name && name !== "") newParams.name = name;
    setParams(newParams);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };

  const onSubmitSave = async (form: any) => {
    const result = await producttypeservice.create(form);
    if (result) {
      message.success(tr("เพิ่มแล้ว"));
      formAdd.resetFields();
      setOpenModalAdd(false);
      setLoading(true);
    }
  };
  const onSubmitEdit = async (form: any) => {
    const result = await producttypeservice.update(
      formEdit.getFieldValue("proTypeNo"),
      form
    );
    if (result) {
      message.success(tr("บันทึกแล้ว"));
      formEdit.resetFields();
      setOpenModalEdit(false);
      setLoading(true);
    }
  };

  const onShowDeleteModal = (id: string | undefined) => {
    Modal.confirm({
      title: "Do you want to delete this?",
      icon: <ExclamationCircleFilled />,
      okButtonProps: {
        type: "primary",
        danger: true,
      },
      onOk: async () => {
        const result = await producttypeservice.delete(id);
        if (result) {
          message.success(tr("ลบแล้ว"));
          setLoading(true);
        }
      },
      onCancel() {},
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };

  return (
    <div>
      <Spin spinning={loading} size="large">
        <Card
          styles={{ body: { padding: 15 } }}
          title={
            <div
              className="flex justify-between text-center p-2 "
              style={{ padding: "10px" }}
            >
              <div className="font-bold text-2xl flex items-center">{tr("ประเภทสินค้า")}</div>
              <div className="flex items-center">
                <ProductTypeCreate
                  formAdd={formAdd}
                  onSubmitSave={onSubmitSave}
                  setOpenModalAdd={setOpenModalAdd}
                  openModalAdd={openModalAdd}
                />
              </div>
            </div>
          }
        >
          <div>
            <ProductTypeFilter
              formFilter={formFilter}
              onSubmitFilters={onSubmitFilters}
            />
          </div>
        </Card>
        <Card styles={{ body: { padding: 15 } }}>
          <div>
            <ProductTypeTable
              dataSource={dataSource}
              pagination={pagination}
              loading={loading}
              onChangePagination={onChangePagination}
              onShowEditModal={function (
                id: any | undefined,
                status: boolean
              ): void {
                formEdit.setFieldsValue({
                  name: id?.name,
                  proTypeNo: id?.proTypeNo,
                });
                setOpenModalEdit(status);
              }}
              onShowDeleteModal={onShowDeleteModal}
            />
          </div>
        </Card>
        {openModalEdit ? (
          <ProductTypeEdit
            openModalEdit={openModalEdit}
            formEdit={formEdit}
            setOpenModalEdit={setOpenModalEdit}
            onSubmitEdit={onSubmitEdit}
          />
        ) : null}
      </Spin>
    </div>
  );
};

export default ProductTypePage;
