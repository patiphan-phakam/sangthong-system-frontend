"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
  Card,
  Form,
  Modal,
  Spin,
  TablePaginationConfig,
  UploadFile,
  UploadProps,
  message,
} from "antd";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "./services";
import { ITypeCar, ITypeCarImage, InForm } from "./common";
import { CarManagementCreate } from "./components/car-management-create";
import { CarManagementTable } from "./components/car-management-table";
import { CarManagementEdit } from "./components/car-management-edit";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { CarManagementFilters } from "./components/car-management-filters";
import { RcFile } from "antd/es/upload";
import dayjs from "dayjs";

export default function Page() {
  const [formAdd] = Form.useForm();
  const [formEdit] = Form.useForm();
  const [formFilter] = Form.useForm();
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
  const [params, setParams] = useState<InForm>({
    carName: undefined,
    createAt: undefined,
    carBrand: undefined,
    carModel: undefined,
    carRegistration: undefined,
  });
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
  useEffect(() => {
    if (loading) fecthData();
  }, [loading, params]);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    const result = await carmanagementservice.findAll(take, skip, params);

    const bese = await Promise.all(
      result?.data.map(async (event: ITypeCar) => {
        const path = await dataImages(event.carId);
        const mapData = {
          ...event,
          pathImage: path,
        };

        return mapData;
      })
    );
    setDataSource(bese);
    setPagination({
      ...pagination,
      total: result?.total,
    });
    setLoading(false);
  };

  const dataImages = async (values: string) => {
    const resImage = await carmanagementservice.getCarImageByUserId(values);
    return resImage;
  };

  const onSubmitFilters = async (form: InForm) => {
    let newParams: InForm = {};
    const { carName, carBrand, carModel, carRegistration } = form;
    if (carName && carName !== "") newParams.carName = carName;
    if (carBrand && carBrand !== "") newParams.carBrand = carBrand;
    if (carModel && carModel !== "") newParams.carModel = carModel;
    if (carRegistration && carRegistration !== "")
      newParams.carRegistration = carRegistration;
    setParams(newParams);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };

  const onSubmitSave = async (form: InForm) => {
    if (form.status === undefined) {
      form.status = true;
    }
    if (form.carMileage) {
      form.carMileage = Number(form.carMileage);
    }
    await carmanagementservice.create(form).then(async (res) => {
      if (res) {
        if (imageFiles && imageFiles.length > 0) {
          let formData: any = new FormData();
          imageFiles.forEach((file) => {
            formData.append("files", file.originFileObj);
          });
          await carmanagementservice.uploadImageFiles(res.carId, formData);
        }
        message.success(tr("เพิ่มแล้ว"));
        formAdd.resetFields();
        setImageFiles([]);
        setOpenModalAdd(false);
        setLoading(true);
      }
    });
  };
  const onSubmitEdit = async (form: InForm) => {
    if (form.carMileage) {
      form.carMileage = Number(form.carMileage);
    }
    if (imageFiles && imageFiles.length > 0) {
      const res = await carmanagementservice.getCarImageByUserId(
        formEdit.getFieldValue("carId")
      );
      if (res) {
        const reseie = await carmanagementservice.deleteImage(res?.carImageId);
      }
      let formData: any = new FormData();
      imageFiles.forEach((file) => {
        formData.append("files", file.originFileObj);
      });
      await carmanagementservice.uploadImageFiles(
        formEdit.getFieldValue("carId"),
        formData
      );
    }
    const result = await carmanagementservice.update(
      formEdit.getFieldValue("carId"),
      form
    );
    if (result) {
      message.success(tr("บันทึกแล้ว"));
      formEdit.resetFields();
      setImageFiles([]);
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

  const handleChangeImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    return setImageFiles(newFile);
  };

  const beforUploadImageFiles = (file: RcFile) => {
    if (
      imageFiles.find((imageFile: UploadFile) => imageFile.name === file.name)
    ) {
      message.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
      return false;
    }
    return false;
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
              <div className="font-bold text-2xl flex items-center">{tr("จัดการรถ")}</div>
              <div className="flex items-center">
                <CarManagementCreate
                  formAdd={formAdd}
                  onSubmitSave={onSubmitSave}
                  setOpenModalAdd={setOpenModalAdd}
                  openModalAdd={openModalAdd}
                  handleChangeImageFiles={handleChangeImageFiles}
                  beforUploadImageFiles={beforUploadImageFiles}
                  imageFiles={imageFiles}
                />
              </div>
            </div>
          }
        >
          <CarManagementFilters
            formFilter={formFilter}
            onSubmitFilters={onSubmitFilters}
          />
        </Card>
        <Card styles={{ body: { padding: 15 } }}>
          <div>
            <CarManagementTable
              dataSource={dataSource}
              pagination={pagination}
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
                  pathImage: id?.pathImage,
                  status: id?.status,
                  carStart: id?.carStart ? dayjs(id?.carStart) : undefined,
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
            handleChangeImageFiles={handleChangeImageFiles}
            beforUploadImageFiles={beforUploadImageFiles}
            imageFiles={imageFiles}
          />
        ) : null}
      </Spin>
    </div>
  );
}
