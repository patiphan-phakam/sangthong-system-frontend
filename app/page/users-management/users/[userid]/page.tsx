"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Divider,
  message,
  Spin,
  Tabs,
  TablePaginationConfig,
  Modal,
  UploadFile,
} from "antd";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import UserUpdateForm from "./components/user-update-form";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "../services/index.service";
import { ITUsers, ITUsersForm } from "../common";
import dayjs from "dayjs";
import { AssignRole } from "./components/assign-role";

export default function DetailUserPage() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const params = useParams<{ userid: string }>();
  const [updateUserForm] = useForm();
  const [resetPasswordForm] = useForm();
  const [formAssignRole] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [userName, setUserName] = useState<string>();
  const [profileImage, setProfileImage] = useState<any>();
  const [tabId, setTabId] = useState<string>("1");
  const [resetPasswordStatus, setResetPasswordStatus] =
    useState<boolean>(false);

  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);

  const onChange = (key: string) => {
    setTabId(key);
  };

  const fetchData = async () => {
    const user = await userServices.findUserByUserId(params.userid);
    if (user.image !== null) {
      const image = await userServices.getUserImageByUserId(user.userId);
      if (image) {
        setProfileImage(image);
      }
    }
    const form = { ...user, dateOfBirth: dayjs(user?.dateOfBirth) };
    updateUserForm.setFieldsValue(form);
    setUserName(form.username);
    setLoading(false);
  };
  async function onUpdateUser(
    updateForm: ITUsersForm,
    imageFiles: UploadFile[]
  ) {
    if (imageFiles && imageFiles.length > 0) {
      let formData: any = new FormData();
      formData.append("files", imageFiles[0].originFileObj);
      await userServices.uploadImageFiles(params.userid, formData);
    }
    await userServices
      .updateUser(params.userid, updateForm)
      .then(() => {
        message.success("อัพเดท User สำเร็จ");
        setLoading(true);
      })
      .catch(() => {
        message.error("ผิดพลาด กรุณาลองใหม่");
      });
  }

  const onFinishAssignRole = async (event: string[]) => {
    console.log(event);
    await userServices
      .AssignRole(params.userid, event)
      .then(() => {
        message.success("อัพเดท User สำเร็จ");
      })
      .catch(() => {
        message.error("ผิดพลาด กรุณาลองใหม่");
      });
  };

  async function onResetPassword(form: { password: string }): Promise<void> {
    if (userName) {
      await userServices
        .resetPasswordByUserId({ username: userName, password: form.password })
        .then((data) => {
          message.success("รีเซ็ตรหัสผ่านเสร็จสิ้น");
          setResetPasswordStatus(false);
        })
        .catch(() => message.error("ผิดพลาด กรุณาลองใหม่"));
    }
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
            title: "User Profile",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">User Profile</div>
      </Divider>

      <Card styles={{ body: { padding: 15 } }}>
        <Tabs
          onChange={onChange}
          items={[
            {
              key: "1",
              label: "Detail",
              children: (
                <UserUpdateForm
                  updateUserForm={updateUserForm}
                  resetPasswordForm={resetPasswordForm}
                  onUpdateUser={onUpdateUser}
                  onResetPassword={onResetPassword}
                  resetPasswordStatus={resetPasswordStatus}
                  setResetPasswordStatus={(status: boolean) =>
                    setResetPasswordStatus(status)
                  }
                  profileImage={profileImage}
                />
              ),
            },
            {
              key: "2",
              label: "Roles",
              children: (
                <AssignRole
                  formAssignRole={formAssignRole}
                  onFinishAssignRole={onFinishAssignRole}
                  setLoading={setLoading}
                  loading={loading}
                  tabId={tabId}
                  userId={params.userid}
                />
              ),
            },
          ]}
        />
      </Card>
    </Spin>
  );
}
