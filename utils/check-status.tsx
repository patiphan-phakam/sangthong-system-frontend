import { TdataBill } from "@/app/page/bill/common";
import { Button, Space, Tag } from "antd";
import { log } from "node:console";

export function checkBillStatus(status: string | null) {
  let color;
  if (status) {
    if (status === "INPROGRESS") {
      color = "blue";
    } else if (status === "NEW") {
      color = "yellow";
    } else if (status === "EDIT") {
      color = "grey";
    } else if (status === "PAUSE") {
      color = "orange";
    } else if (status === "COMPLETE") {
      color = "green";
    } else {
      color = "red";
    }
  } else {
    color = "yellow";
  }
  return (
    <div className=" flex justify-center">
      <Tag color={color}>{`${status && status !== "null" ? status : "-"}`}</Tag>
    </div>
  );
}

export function checkStatusBill(values: TdataBill, billId: string | null) {
  const { billCheckStatus, billPackingStatus, billWithdrawStatus } = values;
  return (
    <div className=" flex justify-center">
      <Space>
        <Button
          className={checkstatusColor(billWithdrawStatus)}
          size="small"
          type="primary"
          href={`bill/${billId}/bill`}
        >
          เบิกบิล
        </Button>
        <Button
          className={checkstatusColor(billCheckStatus)}
          size="small"
          type="primary"
          href={`bill/${billId}/inprogress`}
        >
          เช็คของ
        </Button>
        <Button
          className={checkstatusColor(billPackingStatus)}
          size="small"
          type="primary"
          href={`bill/${billId}/pack`}
        >
          แพ็กของ
        </Button>
      </Space>
    </div>
  );
}
export function checkStatusBillMobile(
  values: TdataBill,
  billId: string | null
) {
  const { billCheckStatus, billPackingStatus, billWithdrawStatus } = values;
  return (
    <div className=" flex justify-center">
      <Space>
        <Button
          className={checkstatusColor(billWithdrawStatus)}
          size="small"
          type="primary"
          href={`bill-mobile/${billId}/bill`}
        >
          เบิกบิล
        </Button>
        <Button
          className={checkstatusColor(billCheckStatus)}
          size="small"
          type="primary"
          href={`bill-mobile/${billId}/inprogress`}
        >
          เช็คของ
        </Button>
        <Button
          className={checkstatusColor(billPackingStatus)}
          size="small"
          type="primary"
          href={`bill-mobile/${billId}/pack`}
        >
          แพ็กของ
        </Button>
      </Space>
    </div>
  );
}
const checkstatusColor = (status: string | null) => {
  if (status) {
    if (status === "INPROGRESS") {
      return "bg-blue-important";
    } else if (status === "NEW") {
      return "bg-yellow-important";
    } else if (status === "EDIT") {
      return "bg-grey-important";
    } else if (status === "PAUSE") {
      return "bg-orange-important";
    } else if (status === "COMPLETE") {
      return "bg-green-important";
    } else {
      return "bg-red-important";
    }
  } else {
    return "bg-yellow-important";
  }
};
