"use client";

import { Form, Checkbox, Button, Input } from "antd";

export default function Login() {
  const onFinish = (values: any) => {
    console.log(values)
  };

  const onFinishFailed = (errorInfo: any) => {
    console.log("Failed:", errorInfo);
  };

  type FieldType = {
    username?: string;
    password?: string;
    remember?: string;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 overflow-hidden">
      <div className="flex justify-center items-center h-screen w-full">
        <Form initialValues={{ remember: false }} onFinish={onFinish} onFinishFailed={onFinishFailed} autoComplete="off" layout="vertical">
          <div className="flex justify-center m-4">
            {/* <img src="/images/sangthong-logo.png" alt="logo-page" className={`w-60 md:w-80 h-auto`} /> */}
          </div>
          <Form.Item<FieldType> label="Username" name="username" rules={[{ required: true, message: "Please input your username!" }]}>
            <Input style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item<FieldType> label="Password" name="password" rules={[{ required: true, message: "Please input your password!" }]}>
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
      </div>
      <div className="w-full h-full hidden md:block bg-gray-500"></div>
    </div>
  );
}
