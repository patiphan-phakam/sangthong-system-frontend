import { Card, Divider } from "antd";
import React from "react";
import UserTable from "./components/user-table";

export default function Page() {
  return (
    <>
      <Divider orientation="left" orientationMargin="0">
        <p className="capitalize font-bold text-xl">Users</p>
      </Divider>
      <Card>
          <UserTable />
        </Card>
    </>
  );
}
