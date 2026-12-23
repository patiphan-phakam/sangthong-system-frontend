"use client";
import { tr } from "@/app/lib/pif/i18n";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ExclamationCircleFilled } from "@ant-design/icons";
import {
  Breadcrumb,
  Card,
  Divider,
  Form,
  message,
  Modal,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import { CarActivityCreate } from "./components/car-activity-create";
import { CarActivitytFilters } from "./components/car-activity-filters";
import { InForm, ITypeCarActivity, ITypeRes } from "./common";
import { CarActivityTable } from "./components/car-activity-table";
import CarActivityService from "./services";
import { CarActivityEdit } from "./components/car-activity-edit";

const page = () => {
  const [formAdd] = Form.useForm();
  const [formEdit] = Form.useForm();
  const [formFilter] = Form.useForm();
  const useAuth = useAxiosAuth();
  const caractivityservice = CarActivityService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [openModalEdit, setOpenModalEdit] = useState<boolean>(false);
  const [dataSource, setDataSource] = useState<ITypeCarActivity[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [params, setParams] = useState<InForm>({
    acId: undefined,
    name: undefined,
    wayOfCalculator: undefined,
  });
  useEffect(() => {
    if (loading === true) fecthData();
  }, [loading]);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result: ITypeRes = await caractivityservice.findAll(
      take,
      skip,
      params
    );
    setDataSource(result?.data);
    setPagination({
      ...pagination,
      //   total: result?.total,
    });

    setLoading(false);
  };

  const onSubmitFilters = async (form: InForm) => {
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
    const result = await caractivityservice.create(form);
    if (result) {
      message.success(tr("เพิ่มแล้ว"));
      formAdd.resetFields();
      setOpenModalAdd(false);
      setLoading(true);
    }
  };
  const onSubmitEdit = async (form: any) => {
    const result = await caractivityservice.update(
      formEdit.getFieldValue("acId"),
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
        const result = await caractivityservice.delete(id);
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
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={
          <div
            className="flex justify-between text-center p-2 "
            style={{ padding: "10px" }}
          >
            <div className="font-bold text-2xl flex items-center">{tr("กิจกรรมรถ")}</div>
            <div className="flex items-center">
              <CarActivityCreate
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
          <CarActivitytFilters
            formFilter={formFilter}
            onSubmitFilters={onSubmitFilters}
          />
        </div>
      </Card>
      <Card styles={{ body: { padding: 15 } }}>
        <div>
          <CarActivityTable
            dataSource={dataSource}
            pagination={pagination}
            onChangePagination={onChangePagination}
            onShowEditModal={function (
              id: ITypeCarActivity | undefined,
              status: boolean
            ): void {
              formEdit.setFieldsValue({
                acId: id?.acId,
                name: id?.name,
                wayOfCalculator: id?.wayOfCalculator,
                numbersOrDays: id?.numbersOrDays,
              });
              setOpenModalEdit(status);
            }}
            onShowDeleteModal={onShowDeleteModal}
          />
        </div>
      </Card>
      {openModalEdit ? (
        <CarActivityEdit
          openModalEdit={openModalEdit}
          formEdit={formEdit}
          setOpenModalEdit={setOpenModalEdit}
          onSubmitEdit={onSubmitEdit}
        />
      ) : null}
    </Spin>
  );
};
export default page;
