"use client";

import { Form, Checkbox, Button, Input, Card } from "antd";
import Image from 'next/image'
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
    <div className="grid grid-cols-1  overflow-hidden   " style={{backgroundColor:'#00a191'}}>
      <div className="flex justify-center items-center h-screen w-full ">
        <Card className=" p-5" >
        <Form initialValues={{ remember: false }} onFinish={onFinish} onFinishFailed={onFinishFailed} autoComplete="off" layout="vertical">
          <div className="flex justify-center m-5 mb-8">
            <img src="/vercel.svg" alt="logo-page" className={`w-60 md:w-80 h-auto`} />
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
        </Form></Card>
      </div>
      {/* <div className="w-full h-full hidden md:block "></div> */}
    </div>
  );
}
