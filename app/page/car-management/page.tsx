"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Card,
  Divider,
  Form,
  Modal,
  Spin,
  TablePaginationConfig,
  message,
} from "antd";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "./services";
import { ITypeCar, ITypeRes, InForm } from "./common";
import { CarManagementCreate } from "./components/car-management-create";
import { CarManagementTable } from "./components/car-management-table";
import { CarManagementEdit } from "./components/car-management-edit";
import { ExclamationCircleFilled } from "@ant-design/icons";

export default function Page() {
  const [formAdd] = Form.useForm();
  const [formEdit] = Form.useForm();
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [openModalEdit, setOpenModalEdit] = useState<boolean>(false);
  const [dataSource, setDataSource] = useState<ITypeCar[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });

  useEffect(() => {
    if (loading === true) fecthData();
  }, [loading]);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result: ITypeRes = await carmanagementservice.findAll(take, skip);
    setDataSource(result?.data);
    setPagination({
      ...pagination,
      total: result?.total,
    });

    setLoading(false);
  };

  const onSubmitSave = async (form: InForm) => {
    if (form.status === undefined) {
      form.status = true;
    }
    if (form.carMileage) {
      form.carMileage = Number(form.carMileage);
    }
    const result = await carmanagementservice.create(form);
    if (result) {
      message.success(`Create Data Success`);
      formAdd.resetFields();
      setOpenModalAdd(false);
      setLoading(true);
    }
  };
  const onSubmitEdit = async (form: InForm) => {
    if (form.carMileage) {
      form.carMileage = Number(form.carMileage);
    }
    const result = await carmanagementservice.update(
      formEdit.getFieldValue("carId"),
      form
    );
    if (result) {
      message.success(`Update Data Success`);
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
        const result = await carmanagementservice.delete(id);
        if (result) {
          message.success(`Delete Data Success`);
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
        <Breadcrumb
          className=" mt-2"
          items={[
            {
              href: "/page/",
              title: "Home",
            },
            {
              title: "Car Management",
            },
          ]}
        />
        <Divider orientation="left" orientationMargin="0">
          <div className=" font-bold text-2xl ">{`Car Management`}</div>
        </Divider>
        <Card styles={{ body: { padding: 15 } }}>
          <div>
            <CarManagementCreate
              formAdd={formAdd}
              onSubmitSave={onSubmitSave}
              setOpenModalAdd={setOpenModalAdd}
              openModalAdd={openModalAdd}
            />
          </div>
          <div>
            <CarManagementTable
              dataSource={dataSource}
              pagination={pagination}
              loading={loading}
              onChangePagination={onChangePagination}
              onShowEditModal={function (
                id: ITypeCar | undefined,
                status: boolean
              ): void {
                formEdit.setFieldsValue({
                  carId: id?.carId,
                  carName: id?.carName,
                  carBrand: id?.carBrand,
                  carModel: id?.carModel,
                  carRegistration: id?.carRegistration,
                  carMileage: id?.carMileage,

                  status: id?.status,
                });
                setOpenModalEdit(status);
              }}
              onShowDeleteModal={onShowDeleteModal}
            />
          </div>
        </Card>
        {openModalEdit ? (
          <CarManagementEdit
            openModalEdit={openModalEdit}
            formEdit={formEdit}
            setOpenModalEdit={setOpenModalEdit}
            onSubmitEdit={onSubmitEdit}
          />
        ) : null}
      </Spin>
    </div>
  );
}
