import { Card, Col, Row } from "antd";
import React from "react";

export interface props {
  dataManage: {
    data: {
      carBrand: string;
      carId: string;
      carMileage: number;
      carModel: string;
      carName: string;
      carRegistration: string;
      carStart: string;
      checkStatus: string;
      createAt: string | Date;
      id: number;
      nextCheck: number | null;
      nextDue: Date | null;
      status: boolean;
      updateAt: string | Date;
    }[];
    count: number;
    countUse: number;
    findOver: number;
    nearCheck: number;
  };
}

const CaountsPage: React.FC<props> = ({ dataManage }) => {
  const summaryData = [
    {
      title: "รถทั้งหมด",
      value: dataManage.count,
      icon: "🚗",
      bg: "bg-blue-100 text-blue-600",
    },
    {
      title: "สามารถใช้งานได้",
      value: dataManage.countUse,
      icon: "🚗",
      bg: "bg-green-100 text-green-600",
    },
    {
      title: "จะถึงรอบเช็ค",
      value: dataManage.nearCheck,
      icon: "⏰",
      bg: "bg-yellow-100 text-yellow-600",
    },
    {
      title: "เกินกำหนดตรวจสภาพ",
      value: dataManage.findOver,
      icon: "❗",
      bg: "bg-red-100 text-red-600",
    },
  ];
  return (
    <div>
      <Row gutter={[16, 16]} className="mb-6">
        {summaryData.map((item, idx) => (
          <Col xs={24} sm={12} lg={6} key={idx}>
            <Card styles={{ body: { padding: 16 } }}>
              <Row align="middle" gutter={[12, 0]}>
                <Col>
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${item.bg}`}
                  >
                    <span className="text-2xl">{item.icon}</span>
                  </div>
                </Col>
                <Col>
                  <div className="text-gray-500 text-sm leading-none">
                    {item.title}
                  </div>
                  <div className="text-xl font-semibold leading-tight">
                    {item.value}
                  </div>
                </Col>
              </Row>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default CaountsPage;
