"use client";

import { Form, Checkbox, Button, Input, Card, Spin } from "antd";
import { useForm } from "antd/es/form/Form";
import { signIn } from "next-auth/react";
import Image from "next/image";
import { useEffect, useState } from "react";
export default function Login() {
  const [form] = useForm();
  const [loading, setLoading] = useState<boolean>(true);

  const onFinish = () => {
    form.validateFields().then(async (values) => {
      await signIn("username-login", {
        username: values.username,
        password: values.password,
        redirect: true,
        callbackUrl: "/page",
      });
    });
  };

  type FieldType = {
    username?: string;
    password?: string;
    remember?: string;
  };

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin />
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1  overflow-hidden   "
      style={{ backgroundColor: "#00a191" }}
    >
      <div className="flex justify-center items-center h-screen w-full ">
        <Card className=" p-5">
          <Form
            form={form}
            initialValues={{ remember: false }}
            onFinish={onFinish}
            autoComplete="off"
            layout="vertical"
          >
            <div className="flex justify-center m-5 mb-8">
              <img
                src="/vercel.svg"
                alt="logo-page"
                className={`w-60 md:w-80 h-auto`}
              />
            </div>
            <Form.Item<FieldType>
              label="Username"
              name="username"
              rules={[
                { required: true, message: "Please input your username!" },
              ]}
            >
              <Input style={{ width: "100%" }} />
            </Form.Item>

            <Form.Item<FieldType>
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Please input your password!" },
              ]}
            >
              <Input.Password />
            </Form.Item>

            <Form.Item<FieldType> name="remember" valuePropName="checked">
              <Checkbox>Remember me</Checkbox>
            </Form.Item>

            <Form.Item className="flex justify-center">
              <Button type="primary" htmlType="submit">
                Sign In
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </div>
      {/* <div className="w-full h-full hidden md:block "></div> */}
    </div>
  );
}
