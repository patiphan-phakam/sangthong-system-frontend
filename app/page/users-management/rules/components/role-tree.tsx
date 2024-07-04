import { Tree, TreeDataNode, TreeProps } from "antd";
import React from "react";
import { DownOutlined } from "@ant-design/icons";
import { TmanagementData } from "../common";

type Props = {
  managementData: TmanagementData;
  setManagementData: (data: TmanagementData) => void;
};

export const RoleTree: React.FC<Props> = ({
  managementData,
  setManagementData,
}) => {
  const onSelect: TreeProps["onSelect"] = (selectedKeys, info) => {
    const value = selectedKeys[0] as string;
    // setManagementData({
    //   ...managementData,
    //   roleSelect: selectedKeys[0],
    //   loading: true,
    // });
    setManagementData({ ...managementData, roleSelect: value });
  };
  return (
    <Tree
      showLine
      switcherIcon={<DownOutlined />}
      onSelect={onSelect}
      treeData={managementData.treeData}
    />
  );
};
