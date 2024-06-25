import { Button } from "antd";
import Link from "next/link";
import React from "react";

export const CarManagementCreate = () => {
  return (
    <>
      <div className=" flex justify-end">
        <Link href={""} className=" mb-5">
          <Button type="primary">{`Add Car`}</Button>
        </Link>
      </div>
    </>
  );
};
