import { tr } from "@/app/lib/pif/i18n";
import { Card, Tag } from "antd";
import React from "react";
import { TDriver } from "../../../common";

export interface props {
  data: TDriver;
}

const DetailCar: React.FC<props> = ({ data }): React.ReactElement => {
  return (
    <div className="p-4">
      <Card title={tr("รายละเอียดรถ")}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base text-gray-700">
          <div>
            <span className="font-semibold">{tr("ชื่อ :")}</span>
            <span className="ml-2">{data.carDetail?.carName || "-"}</span>
          </div>
          <div>
            <span className="font-semibold">{tr("ยี่ห้อ :")}</span>
            <span className="ml-2">{data.carDetail?.carBrand || "-"}</span>
          </div>
          <div>
            <span className="font-semibold">{tr("ทะเบียนรถ :")}</span>
            {/* Replace with actual data if available */}
            <span className="ml-2">
              {data?.carDetail?.carRegistration || "-"}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailCar;
