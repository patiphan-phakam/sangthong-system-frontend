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
import { CarActivityLogCreate } from "./components/car-activity-log-create";
import { CarActivityLogFilters } from "./components/car-activity-log-filters";
import { InForm, ITypeCarActivitylog, ITypeRes } from "./common";
import { CarActivityLogTable } from "./components/car-activity-log-table";
import CarActivityLogService from "./services";
import { CarActivityLogEdit } from "./components/car-activity-log-edit";
import CarManagementService from "../cars/services";
import CarActivityService from "../cars-activity/services";
import UserServices from "../../users-management/users/services/index.service";
import { ITypeCar } from "../cars/common";

const page = () => {
  const [formAdd] = Form.useForm();
  const [formEdit] = Form.useForm();
  const [formFilter] = Form.useForm();
  const useAuth = useAxiosAuth();
  const caractivitylogservice = CarActivityLogService(useAuth);
  const carmanagementservice = CarManagementService(useAuth);
  const userServices = UserServices(useAuth);
  const caractivityservice = CarActivityService(useAuth);

  const [loading, setLoading] = useState<boolean>(true);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [openModalEdit, setOpenModalEdit] = useState<boolean>(false);
  const [dataSource, setDataSource] = useState<ITypeCarActivitylog[]>([]);
  const [optionsCars, setOptionsCars] = useState<
    { value: string; label: string; carMiles: number }[]
  >([]);
  const [optionsActivity, setOptionsActivity] = useState<
    { value: string; label: string }[]
  >([]);
  const [optionsUser, setOptionsUser] = useState<
    { value: string; label: string }[]
  >([]);

  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [params, setParams] = useState<InForm>({
    acId: undefined,
    carId: undefined,
    userId: undefined,
  });
  useEffect(() => {
    if (loading === true) fecthData();
    fecthdataCar();
    fecthdataCarActivy();
    fecthdataUser();
  }, [loading]);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result: ITypeRes = await caractivitylogservice.findAll(
      take,
      skip,
      params
    );
    setDataSource(result?.data);
    setPagination({
      ...pagination,
    });

    setLoading(false);
  };
  const fecthdataCar = async () => {
    const resultCar = await carmanagementservice.findAllCar();
    const options = resultCar.map((event: ITypeCar) => {
      return {
        value: event.carId,
        label: event.carName,
        carMiles: event.carMileage ? event.carMileage : 0,
      };
    });
    setOptionsCars(options);
  };
  const fecthdataCarActivy = async () => {
    const resultCarActivity = await caractivityservice.findAllCarActivity();
    const options = resultCarActivity.map((event: any) => {
      return { value: event.acId, label: event.name };
    });
    setOptionsActivity(options);
  };
  const fecthdataUser = async () => {
    const resultCarActivity = await userServices.findAllUser();
    const options = resultCarActivity.map((event: any) => {
      return { value: event.userId, label: event.nickname };
    });
    setOptionsUser(options);
  };

  const onSubmitFilters = async (form: InForm) => {
    let newParams: any = {};
    const { userId, acId, carId } = form;
    if (carId && carId !== "") newParams.carId = carId;
    if (acId && acId !== "") newParams.acId = acId;
    if (userId && userId !== "") newParams.userId = userId;
    setParams(newParams);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };

  const onSubmitSave = async (form: any) => {
    const carname = optionsCars.find((record) => record.value === form.carId);
    const username = optionsUser.find((record) => record.value === form.userId);
    const caractivity = optionsActivity.find(
      (record) => record.value === form.acId
    );
    const result = await caractivitylogservice.create({
      ...form,
      carName: carname ? carname.label : "",
      carMiles: carname ? String(carname.carMiles) : "",
      username: username ? username.label : "",
      activityName: caractivity ? caractivity.label : "",
    });
    if (result) {
      message.success(tr("เพิ่มแล้ว"));
      formAdd.resetFields();
      setOpenModalAdd(false);
      setLoading(true);
    }
  };
  const onSubmitEdit = async (form: any) => {
    const carname = optionsCars.find((record) => record.value === form.carId);
    const username = optionsUser.find((record) => record.value === form.userId);
    const caractivity = optionsActivity.find(
      (record) => record.value === form.acId
    );
    const result = await caractivitylogservice.update(
      formEdit.getFieldValue("aclId"),
      {
        ...form,
        carName: carname ? carname.label : "",
        carMiles: carname ? String(carname.carMiles) : "",
        username: username ? username.label : "",
        activityName: caractivity ? caractivity.label : "",
      }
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
        const result = await caractivitylogservice.delete(id);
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
            <div className="font-bold text-2xl flex items-center">{tr("ประวัติกิจกรรมรถ")}</div>
            <div className="flex items-center">
              <CarActivityLogCreate
                formAdd={formAdd}
                onSubmitSave={onSubmitSave}
                setOpenModalAdd={setOpenModalAdd}
                openModalAdd={openModalAdd}
                optionsCars={optionsCars}
                optionsActivity={optionsActivity}
                optionsUser={optionsUser}
              />
            </div>
          </div>
        }
      >
        <div>
          <CarActivityLogFilters
            formFilter={formFilter}
            onSubmitFilters={onSubmitFilters}
            optionsCars={optionsCars}
            optionsActivity={optionsActivity}
            optionsUser={optionsUser}
          />
        </div>
      </Card>
      <Card styles={{ body: { padding: 15 } }}>
        <div>
          <CarActivityLogTable
            dataSource={dataSource}
            pagination={pagination}
            onChangePagination={onChangePagination}
            onShowEditModal={function (
              id: ITypeCarActivitylog | undefined,
              status: boolean
            ): void {
              formEdit.setFieldsValue({
                aclId: id?.aclId,
                carId: id?.carId,
                acId: id?.acId,
                userId: id?.userId,
                note: id?.note,
                detail: id?.detail,
              });
              setOpenModalEdit(status);
            }}
            onShowDeleteModal={onShowDeleteModal}
          />
        </div>
      </Card>
      {openModalEdit ? (
        <CarActivityLogEdit
          openModalEdit={openModalEdit}
          formEdit={formEdit}
          setOpenModalEdit={setOpenModalEdit}
          onSubmitEdit={onSubmitEdit}
          optionsCars={optionsCars}
          optionsActivity={optionsActivity}
          optionsUser={optionsUser}
        />
      ) : null}
    </Spin>
  );
};
export default page;
