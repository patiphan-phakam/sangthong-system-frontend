import { tr } from "@/app/lib/pif/i18n";
import {
  FileTextOutlined,
  ShopOutlined,
  TruckOutlined,
} from "@ant-design/icons";
import { Card, Col, Row, Statistic } from "antd";
import React from "react";

export interface props {
  totalTransports: number;
  totalStores: number;
  completedStores: number;
  totalActions: number;
}

const DropboxSummaryPage: React.FC<props> = ({
  totalTransports,
  totalStores,
  completedStores,
  totalActions,
}): React.ReactElement => {
  return (
    <div>
      <Row gutter={[24, 24]} className="mb-8">
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full border-l-4 border-l-green-500 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <Statistic
              title={tr("สายขนส่งทั้งหมด")}
              value={totalTransports}
              prefix={<TruckOutlined className="text-green-600" />}
              valueStyle={{ color: "#059669" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full border-l-4 border-l-blue-500 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <Statistic
              title={tr("ร้านค้าทั้งหมด")}
              value={totalStores}
              prefix={<ShopOutlined className="text-blue-600" />}
              valueStyle={{ color: "#2563eb" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full border-l-4 border-l-orange-500 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <Statistic
              title={tr("ร้านที่ส่งแล้ว")}
              value={completedStores}
              prefix={<ShopOutlined className="text-orange-600" />}
              valueStyle={{ color: "#ea580c" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full border-l-4 border-l-purple-500 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <Statistic
              title={tr("กิจกรรมทั้งหมด")}
              value={totalActions}
              prefix={<FileTextOutlined className="text-purple-600" />}
              valueStyle={{ color: "#9333ea" }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DropboxSummaryPage;
