import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, Input, Modal, Select, Space, message } from "antd";
import React, { useEffect, useState } from "react";
import {
  TdataRole,
  TdataRoleCreateSubDto,
  TdataRoleEditSubDto,
  TmanagementData,
} from "../common";
import { useForm } from "antd/es/form/Form";
import RoleServices from "../services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ModuleServices from "../../module/services/index.service";
import { TdataModule } from "../../module/common";

type Props = {
  managementData: TmanagementData;
  setManagementData: (data: TmanagementData) => void;
};
export const RoleDetail: React.FC<Props> = ({
  managementData,
  setManagementData,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const roleServices = RoleServices(useAxiosAuth);
  const moduleServices = ModuleServices(useAxiosAuth);

  const [formCreateSub] = useForm();
  const [formEdit] = useForm();
  const [detailData, setDetailData] = useState<{
    statusModal: boolean;
    roleDetail: TdataRole | undefined;
    optionModule: {
      label: string;
      value: string;
      emoji?: string;
      desc?: string;
    }[];
  }>({
    statusModal: false,
    roleDetail: {
      id: 0,
      roleId: "",
      roleName: "",
      description: "",
      parent: [],
      parentRoleId: "",
      createAt: "",
      updateAt: "",
      roleMapModule: [],
    },
    optionModule: [],
  });

  useEffect(() => {
    featchData();
  }, [managementData.roleSelect]);

  const featchData = async () => {
    const resRoleOne = await roleServices.findRolesById(
      managementData.roleSelect
    );
    const resModule = await moduleServices.findOptionSelect();
    console.log(
      resModule.map((item: TdataModule) => ({
        label: item.name,
        value: item.moduleId,
        desc: item.description,
      }))
    );
    setDetailData({
      ...detailData,
      roleDetail: resRoleOne,
      optionModule: resModule.map((item: TdataModule) => ({
        label: item.description || "",
        value: item.moduleId,
        desc: item.description,
      })),
    });
    const moduleIds = resRoleOne.roleMapModule
      ? resRoleOne.roleMapModule.map(
          (item: { moduleId: string }) => item.moduleId
        )
      : [];
    formEdit.setFieldsValue({
      ...resRoleOne,
      moduleId: moduleIds,
    });
  };

  const onClickCreateSub = async () => {
    formCreateSub.setFieldsValue({ parentRoleId: managementData.roleSelect });
    setDetailData({ ...detailData, statusModal: true });
  };

  const onCancelModal = async () => {
    formCreateSub.resetFields();
    setDetailData({ ...detailData, statusModal: false });
  };

  const onFinish = async (event: TdataRoleCreateSubDto) => {
    await roleServices
      .createRoleSub(event)
      .then((response) => {
        message.success(tr("เพิ่มแล้ว"));
      })
      .catch((err) => {
        console.log(err);
        message.error(err?.response?.data?.message || tr("เพิ่มไม่สำเร็จ — ลองใหม่อีกครั้ง"));
      });
    formCreateSub.resetFields();
    setDetailData({ ...detailData, statusModal: false });
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const editRole = async (event: TdataRole) => {
    const resRoleOne = await roleServices.updateRole(event.roleId, event);
    if (resRoleOne) {
      message.success(tr("บันทึกแล้ว"));
      setManagementData({
        ...managementData,
        loading: true,
        statusModal: false,
      });
    }
  };

  return (
    <>
      <div>
        <div className="flex justify-end pb-2">
          <Button type="primary" onClick={onClickCreateSub}>
            Create sub role
          </Button>
        </div>
        <div>
          <Form
            form={formEdit}
            // labelCol={{ span: 4 }}
            onFinish={editRole}
            layout="vertical"
          >
            <Form.Item<TdataRole> name="roleId" hidden>
              <Input />
            </Form.Item>
            <Form.Item<TdataRole>
              name="roleName"
              label={tr("ชื่อบทบาท")}
              rules={[
                { required: true, message: tr("กรอกชื่อบทบาท") },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item<TdataRole> name="description" label={tr("รายละเอียด")}>
              <Input />
            </Form.Item>
            <Form.Item<TdataRoleEditSubDto> name="moduleId" label={tr("โมดูล")}>
              <Select
                mode="multiple"
                allowClear
                style={{ width: "100%" }}
                placeholder="select"
                // onChange={handleChange}
                options={detailData.optionModule}
                optionRender={(option) => (
                  <Space>
                    <span role="img" aria-label={option.data.label}>
                      {option.data.emoji}
                    </span>
                    {option.data.label}
                  </Space>
                )}
              />
            </Form.Item>
            <Form.Item>
              <div className="flex justify-end">
                <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
              </div>
            </Form.Item>
          </Form>
        </div>
      </div>
      <Modal
        title={tr("เพิ่มบทบาทย่อย")}
        open={detailData.statusModal}
        onCancel={onCancelModal}
        footer={[]}
      >
        <Form form={formCreateSub} onFinish={onFinish} labelCol={{ span: 6 }}>
          <Form.Item<TdataRoleCreateSubDto> name="parentRoleId" label="Role Id">
            <Input disabled />
          </Form.Item>
          <Form.Item<TdataRoleCreateSubDto>
            name="roleName"
            label={tr("ชื่อบทบาท")}
            rules={[
              { required: true, message: tr("กรอกชื่อบทบาท") },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item<TdataRoleCreateSubDto>
            name="description"
            label={tr("รายละเอียด")}
          >
            <Input />
          </Form.Item>
          <div className=" flex justify-end">
            <Form.Item className="m-0">
              <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
