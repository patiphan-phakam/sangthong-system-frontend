"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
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
        message.success(tr("สร้าง User สำเร็จ"));
        router.push("/page/users-management/users");
      })
      .catch((err) => {
        message.error(tr("ผิดพลาด กรุณาลองใหม่"));
      });
  }

  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={<div className=" font-bold text-2xl ">{tr("เพิ่มผู้ใช้งาน")}</div>}
      >
        <UserCreateForm addUserForm={addUserForm} onCreateUser={onCreateUser} />
      </Card>
    </Spin>
  );
}
