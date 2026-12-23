import { tr } from "@/app/lib/pif/i18n";
import { Button, Col, Form, FormInstance, Row, Select, Space } from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import RoleServices from "../../../rules/services/index.service";
import { TdataRole } from "../../../rules/common";
import UserServices from "../../services/index.service";

export interface Props {
  formAssignRole: FormInstance;
  onFinishAssignRole: (createForm: any) => void;
  setLoading: (status: boolean) => void;
  loading: boolean;
  tabId: string;
  userId: string;
}

export const AssignRole: React.FC<Props> = ({
  formAssignRole,
  onFinishAssignRole,
  setLoading,
  loading,
  tabId,
  userId,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const roleServices = RoleServices(useAxiosAuth);
  const userServices = UserServices(useAxiosAuth);
  const [optionRole, setOptionRole] = useState<
    { label: string; value: string; desc?: string; emoji?: string }[]
  >([]);

  useEffect(() => {
    if (tabId === "2") featchData();
  }, [tabId]);

  const featchData = async () => {
    const resRoleAll = await roleServices.findRoles();
    const resRoleByUserId = await userServices.findRoleByUserId(userId);
    formAssignRole.setFieldsValue({
      roleId: resRoleByUserId.map(
        (item: {
          id: number;
          createAt: string;
          updateAt: string;
          roleId: string;
          userId: string;
        }) => item.roleId
      ),
    });
    const roles = resRoleAll.map((item: TdataRole) => ({
      label: `${item.roleName}(${item.description})`,
      value: item.roleId,
      desc: item.description,
    }));
    setOptionRole(roles);
  };

  return (
    <>
      <Form
        layout="vertical"
        size="small"
        form={formAssignRole}
        onFinish={onFinishAssignRole}
      >
        <Row gutter={[20, 0]}>
          <Col span={24} md={8}>
            <Form.Item
              name={"roleId"}
              label={tr("บทบาท")}
              rules={[{ required: true, message: tr("กรุณาเลือก Role") }]}
            >
              <Select
                allowClear
                style={{ width: "100%" }}
                placeholder="select"
                options={optionRole}
                optionRender={(option) => (
                  <Space>
                    <span role="img" aria-label={option.data.label}>
                      {option.data.emoji}
                    </span>
                    {option.data.label}
                  </Space>
                )}
              />
            </Form.Item>
          </Col>
          <Col span={24} md={16}>
            <Form.Item className="m-0" label={" "}>
              <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </>
  );
};
