"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Divider,
  message,
  Spin,
  TablePaginationConfig,
  UploadFile,
} from "antd";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import UserCreateForm from "./components/user-create-form";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "../services/index.service";
import { ITUsersForm } from "../common";
export default function CreateUserPage() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const [addUserForm] = useForm();
  const [loading, setLoading] = useState<boolean>(false);

  async function onCreateUser(
    createForm: ITUsersForm,
    imageFiles: UploadFile[]
  ) {
    delete createForm["confirmPassword"];
    await userServices
      .createUser(createForm)
      .then(async (data) => {
        if (imageFiles && imageFiles.length > 0) {
          let formData: any = new FormData();
          formData.append("files", imageFiles[0].originFileObj);
          await userServices.uploadImageFiles(data.userId, formData);
        }
        message.success("สร้าง User สำเร็จ");
        router.push("/page/users-management/users");
      })
      .catch((err) => {
        message.error("ผิดพลาด กรุณาลองใหม่");
      });
  }

  return (
    <Spin spinning={loading} size="large">
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          { title: "Users Management" },
          { href: "/page/users-management/users", title: "Users" },
          {
            title: "Create User",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Create User</div>
      </Divider>
      <Card styles={{ body: { padding: 15 } }}>
        <UserCreateForm addUserForm={addUserForm} onCreateUser={onCreateUser} />
      </Card>
    </Spin>
  );
}
