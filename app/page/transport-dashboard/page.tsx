"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useState, useEffect } from "react";
import { Card, TablePaginationConfig, Typography } from "antd";
import { TruckOutlined } from "@ant-design/icons";
import TableTransportPage from "./components/table-transport";
import TableTransportActionLogsPage from "./components/table-transport-action-logs";
import DropboxSummaryPage from "./components/dropbox-summary";
import { TTransportActionDashboard, TTransportDashboard } from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import jsonData from "./utils/index.json";
import TransportDashboardServices from "./services/index.service";

const { Title, Text } = Typography;

const TransportDashboard: React.FC = () => {
  const useAxiosAuth = UseAxiosAuth();
  const transportdashboardServices = TransportDashboardServices(useAxiosAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [transportData, setTransportData] = useState<{
    data: TTransportDashboard[];
    count: number;
  }>({ data: [], count: 0 });
  const [actionData, setActionData] = useState<{
    data: TTransportActionDashboard[];
    count: number;
  }>({ data: [], count: 0 });
  const [totalSum, setTotalSum] = useState<{
    totalTransports: number;
    totalStores: number;
    completedStores: number;
    totalActions: number;
  }>({
    totalTransports: 0,
    totalStores: 0,
    completedStores: 0,
    totalActions: 0,
  });
  const [paginationTransportData, setPaginationTransportData] =
    useState<TablePaginationConfig>({
      total: 0,
      current: 1,
      pageSize: 10,
    });
  const [paginationActionData, setPaginationActionData] =
    useState<TablePaginationConfig>({
      total: 0,
      current: 1,
      pageSize: 10,
    });

  useEffect(() => {
    if (loading) {
      fecthData();
    }
  }, [loading]);

  const fecthData = async () => {
    fecthDataDashboard();
    fecthDataAction();
    setLoading(false);
  };

  const fecthDataDashboard = async () => {
    const skip =
      (Number(paginationTransportData.current) - 1) *
      Number(paginationTransportData.pageSize);
    const take = Number(paginationTransportData.pageSize);
    const TransportData =
      await transportdashboardServices.findTransportDashboard({}, take, skip);
    const count = await transportdashboardServices.countTransportDashboard();
    const { totalStores, completedStores } =
      await transportdashboardServices.countTransportDashboardStore();
    setTotalSum((values) => ({
      ...values,
      totalTransports: count,
      totalStores,
      completedStores,
    }));
    setTransportData(TransportData);
  };

  const fecthDataAction = async () => {
    const skip =
      (Number(paginationActionData.current) - 1) *
      Number(paginationActionData.pageSize);
    const take = Number(paginationActionData.pageSize);
    const actionData = await transportdashboardServices.findAction(
      {},
      take,
      skip
    );
    const count = await transportdashboardServices.countFindAction();
    setTotalSum((values) => ({ ...values, totalActions: count }));
    setActionData(actionData);
  };

  const onChangePaginationTransportData = (
    pagination: TablePaginationConfig
  ) => {
    setPaginationTransportData({ ...pagination });
    setLoading(true);
  };

  const onChangePaginationActionData = (pagination: TablePaginationConfig) => {
    setPaginationActionData({ ...pagination });
    setLoading(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white p-6">
      <div className="max-w-[2000px] mx-auto">
        <div className="mb-8">
          <Title level={2} className="text-green-800 mb-2">
            <TruckOutlined className="mr-3" />
            Transport Dashboard
          </Title>
          <Text className="text-gray-600">{tr("ระบบจัดการการขนส่งและติดตามสถานะ")}</Text>
        </div>
        <div>
          <DropboxSummaryPage
            totalTransports={totalSum.totalTransports}
            totalStores={totalSum.totalStores}
            completedStores={totalSum.completedStores}
            totalActions={totalSum.totalActions}
          />
        </div>
        <Card
          title={tr("ข้อมูลการขนส่ง")}
          className="mb-8 shadow-lg hover:shadow-xl transition-shadow duration-300"
          extra={<TruckOutlined className="text-green-600" />}
        >
          <TableTransportPage
            transportData={transportData}
            paginationTransportData={paginationTransportData}
            onChangePaginationTransportData={onChangePaginationTransportData}
          />
        </Card>
        <Card
          title={tr("ประวัติกิจกรรม")}
          className="shadow-lg hover:shadow-xl transition-shadow duration-300"
        >
          <TableTransportActionLogsPage
            actionData={actionData}
            paginationActionData={paginationActionData}
            onChangePaginationActionData={onChangePaginationActionData}
          />
        </Card>
      </div>

      <style jsx>{`
        .custom-table .ant-table-thead > tr > th {
          background-color: #f0fdf4;
          color: #166534;
          font-weight: 600;
        }

        .custom-table .ant-table-tbody > tr:hover > td {
          background-color: #f0fdf4 !important;
        }

        .custom-modal .ant-modal-header {
          background-color: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
        }

        .ant-card {
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }

        .ant-card-head {
          border-bottom: 1px solid #f3f4f6;
        }

        .ant-statistic-title {
          color: #6b7280;
          font-weight: 500;
        }

        .ant-btn-primary {
          box-shadow: 0 2px 4px rgba(5, 150, 105, 0.2);
        }

        .ant-btn-primary:hover {
          box-shadow: 0 4px 8px rgba(5, 150, 105, 0.3);
        }
      `}</style>
    </div>
  );
};

export default TransportDashboard;
