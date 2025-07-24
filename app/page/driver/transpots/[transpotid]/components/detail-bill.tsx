import { Card, Select, Tag } from "antd";
import React from "react";
import { TUser } from "../../../calendar/types/driverCalendar.type";
import { TDriver } from "../../../common";

export interface props {
  data: TDriver;
  userAll: TUser[];
  onSelectDriverUser: (userIds: string[]) => void;
}

const DetailBill: React.FC<props> = ({
  data,
  userAll,
  onSelectDriverUser,
}): React.ReactElement => {
  return (
    <div className="p-4">
      <Card title="รายละเอียดของสายขนส่ง">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base text-gray-700">
          <div>
            <span className="font-semibold">ชื่อสายขนส่ง :</span>
            <span className="ml-2">{data.name}</span>
          </div>
          <div>
            <span className="font-semibold">สถานะ :</span>
            <span className="ml-2">
              {!data.status ? (
                <Tag>รอ</Tag>
              ) : data.status === "START" ? (
                <Tag color="blue">กำลังดำเนินการ</Tag>
              ) : // : data.status === "STOP" ? (
              //   <Tag color="red">หยุด</Tag>
              // )
              data.status === "COMPLETE" ? (
                <Tag color="green">สำเร็จ</Tag>
              ) : (
                ""
              )}
            </span>
          </div>
          <div>
            <span className="font-semibold">คนเช็คโครง :</span>{" "}
            {/* Replace with actual data if available */}
            <span className="ml-2">{data?.checkUserName || "-"} </span>
          </div>
          <div>
            <span className="font-semibold">คนอ่านโครง :</span>
            <span className="ml-2">{data?.readUserName || "-"} </span>
          </div>
          {/* <div>
            <span className="font-semibold">จำนวนชิ้น:</span>
            <span className="ml-2">-</span>
          </div> */}
          <div>
            <span className="font-semibold">คนขับ:</span>
            <span className="">
              <Select
                mode="multiple"
                className=" w-full"
                placeholder="กรุณาเลือกคนขับ"
                optionFilterProp="label"
                onChange={onSelectDriverUser}
                value={data.driverUsers.map((user) => user.userId)}
                options={userAll.map((user) => ({
                  value: user.userId,
                  label: `${user.firstName || ""} ${user.lastName || ""} (${
                    user.nickname || ""
                  })`,
                }))}
              />
              {data.driverUsers.length === 0 ? (
                <div className=" text-red-600"> * ยังไม่มีเลือกคนขับ</div>
              ) : (
                " "
              )}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailBill;
