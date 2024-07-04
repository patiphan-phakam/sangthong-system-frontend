"use client";
import {
  Breadcrumb,
  Button,
  Card,
  Collapse,
  Divider,
  Spin,
  TablePaginationConfig,
  message,
} from "antd";
import React, { useEffect, useState } from "react";
import { RoleFilter } from "./components/role-filter";
import { useForm } from "antd/es/form/Form";
import {
  TdataRole,
  TdataRoleCreateDto,
  TdataRoleUpdateDto,
  TmanagementData,
} from "./common";
import { RoleTree } from "./components/role-tree";
import { RoleDetail } from "./components/role-detail-edit";
import { RoleCreate } from "./components/role-create";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import RoleServices from "./services/index.service";
import { CarryOutOutlined } from "@ant-design/icons";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const [form] = useForm();
  const [formFilter] = useForm();
  const roleServices = RoleServices(useAxiosAuth);
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    dataRole: [],
    dataRoleCount: 0,
    roleSelect: null,
    treeData: [],
  });

  useEffect(() => {
    featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resRoleAll = await roleServices.findRoles(
      managementData.params,
      skip,
      take
    );
    const treeData = createTree(resRoleAll, null);
    setManagementData({
      ...managementData,
      loading: false,
      treeData: treeData,
    });
  };

  const createTree = (obj: TdataRole[], parentRoleId: string | null) => {
    const tree: { key: any; title: any; children: any }[] = [];
    obj.forEach((item: any) => {
      if (item.parentRoleId === parentRoleId) {
        const children = createTree(obj, item.roleId);
        if (children.length > 0) {
          item.icon = <CarryOutOutlined />;
          item.children = children;
        }
        tree.push({
          key: item.roleId,
          title: item.roleName,
          children: item.children,
        });
      }
    });
    return tree;
  };

  const onFilter = async (event: TdataRoleCreateDto) => {
    setManagementData({
      ...managementData,
      params: event,
      loading: true,
    });
  };

  const onClickModal = async (
    status: "create" | "edit",
    record: TdataRole | null
  ) => {
    if (status === "edit") {
      form.setFieldsValue(record);
    }
    setManagementData({
      ...managementData,
      statusModal: true,
      titleModal: status,
    });
  };

  const onCancelModal = async () => {
    form.resetFields();
    setManagementData({ ...managementData, statusModal: false });
  };

  const onFinish = async (event: TdataRoleUpdateDto) => {
    if (managementData.titleModal === "edit") {
      // await moduleServices
      //   .updateModule(String(event.id), event)
      //   .then((response) => {
      //     message.success("success");
      //   })
      //   .catch((err) => {
      //     console.log(err);
      //     message.error("error");
      //   });
    } else {
      await roleServices
        .createRole(event)
        .then((response) => {
          message.success("success");
        })
        .catch((err) => {
          console.log(err);
          message.error("error");
        });
    }
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          {
            title: "Module Management",
          },

          {
            title: "Role",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Role</div>
      </Divider>
      <div className=" grid grid-cols-2">
        <Card styles={{ body: { padding: 15 } }} title="Role">
          <div className=" flex justify-end">
            <Button type="primary" onClick={() => onClickModal("create", null)}>
              Add Module
            </Button>
          </div>
          <div>
            <RoleTree
              managementData={managementData}
              setManagementData={setManagementData}
            />
          </div>
        </Card>
        <Card styles={{ body: { padding: 15 } }} title="Role Detail">
          <div>
            {managementData.roleSelect ? (
              <RoleDetail
                managementData={managementData}
                setManagementData={setManagementData}
              />
            ) : (
              <></>
            )}
          </div>
        </Card>
      </div>
      <RoleCreate
        form={form}
        managementData={managementData}
        onCancelModal={onCancelModal}
        onFinish={onFinish}
      />
    </Spin>
  );
}
