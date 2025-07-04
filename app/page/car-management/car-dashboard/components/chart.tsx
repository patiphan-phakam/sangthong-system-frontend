import React from "react";

const ChartPage = () => {
  return (
    <div>
      <div className="h-40 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
        กราฟแท่งแสดงจำนวนตรวจสภาพ
      </div>
      <div className="mt-4 h-40 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
        กราฟวงกลมแสดงสถานะรถ
      </div>
    </div>
  );
};

export default ChartPage;
