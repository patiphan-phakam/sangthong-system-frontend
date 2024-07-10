"use client";
import { Breadcrumb, Button, Card, Collapse, Divider, Spin } from "antd";
import React, { useEffect, useState } from "react";
import { TmanageData } from "./common";

export default function ProductPage() {
  const [managementData, setManagementData] = useState<TmanageData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    dataProduct: [],
    dataProductCount: 0,
  });

  useEffect(() => {
    featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    // const resRoleAll = await roleServices.findRoles();
    // const treeData = createTree(resRoleAll, null);
    setManagementData({
      ...managementData,
      loading: false,
    });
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
            title: "Product",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Product</div>
      </Divider>
      <Card styles={{ body: { padding: 5 } }}>
        <Collapse
          className="mb-5"
          items={[
            {
              key: "1",
              label: "Filter",
              children: <></>,
            },
          ]}
          defaultActiveKey={["1"]}
          ghost
        />
        <div className=" flex justify-end pb-2">
          <Button
            type="primary"
            //   onClick={() => onClickModal("create", null)}
          >
            Add Module
          </Button>
        </div>
        {/* <ProductCreate
        form={form}
        managementData={managementData}
        onCancelModal={onCancelModal}
        onFinish={onFinish}
      /> */}
      </Card>
    </Spin>
  );
}
