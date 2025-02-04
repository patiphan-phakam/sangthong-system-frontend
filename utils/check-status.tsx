import { TdataBill } from "@/app/page/bill/common";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { Button, Modal, Space, Tag } from "antd";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import BillServices from "@/app/page/bill/services/bill.service";
import { useRouter } from 'next/navigation'

const { confirm } = Modal;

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

export function checkStatusBill(values: TdataBill, billId: string) {
  const router = useRouter();
  const { billCheckStatus, billPackingStatus, billWithdrawStatus } = values;
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);

  const showConfirm = () => {
    confirm({
      title: "ยื่นยันที่จะกำเนินการต่อหรือไม่?",
      icon: <ExclamationCircleFilled />,
      content: "ขณะนี้มีผู้กำลังดำเนินการอยู่ ยื่นยันที่จะกำเนินการต่อหรือไม่?",
      onOk: async () => {
        const resBill = await billServices.findBillById(billId);
        await billServices.createBillLog({
          billId: billId,
          action: "INPROGRESS",
          cusId: resBill.cusId,
          storeName: resBill.storeName,
          detail: "เบิคบิล",
        });
        router.push(`bill/${billId}/bill`);
      },
      onCancel() {
        console.log("Cancel");
      },
    });
  };

  const onClickBill = async () => {
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      billId
    );
    if (checkFristBillWithDraw.status === "INPROGRESS") {
      showConfirm();
    }
  };

  return (
    <div className=" flex justify-center">
      <Space>
        <Button
          className={checkstatusColor(billWithdrawStatus)}
          size="small"
          type="primary"
          onClick={onClickBill}
          // href={`bill/${billId}/bill`}
        >
          เบิกบิล
        </Button>
        <Button
          className={checkstatusColor(billCheckStatus)}
          size="small"
          type="primary"
          // href={`bill/${billId}/inprogress`}
        >
          เช็คของ
        </Button>
        <Button
          className={checkstatusColor(billPackingStatus)}
          size="small"
          type="primary"
          // href={`bill/${billId}/pack`}
        >
          แพ็กของ
        </Button>
      </Space>
    </div>
  );
}
export function checkStatusBillMobile(values: TdataBill, billId: string) {
  console.log(billId)
  const { billCheckStatus, billPackingStatus, billWithdrawStatus } = values;
  // const router = useRouter();
  // const useAxiosAuth = UseAxiosAuth();
  // const billServices = BillServices(useAxiosAuth);

  // const showConfirm = () => {
  //   confirm({
  //     title: "ยื่นยันที่จะกำเนินการต่อหรือไม่?",
  //     icon: <ExclamationCircleFilled />,
  //     content: "ขณะนี้มีผู้กำลังดำเนินการอยู่ ยื่นยันที่จะกำเนินการต่อหรือไม่?",
  //     onOk: async () => {
  //       const resBill = await billServices.findBillById(billId);
  //       await billServices.createBillLog({
  //         billId: billId,
  //         action: "INPROGRESS",
  //         cusId: resBill.cusId,
  //         storeName: resBill.storeName,
  //         detail: "เบิคบิล",
  //       });
  //       router.push(`bill-mobile/${billId}/bill`);
  //     },
  //     onCancel() {
  //       console.log("Cancel");
  //     },
  //   });
  // };

  // const onClickBill = async () => {
  //   const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
  //     billId
  //   );
  //   if (checkFristBillWithDraw.status === "INPROGRESS") {
  //     showConfirm();
  //   }
  // };
  return (
    <div className=" flex justify-center">
      <Space>
        <Button
          className={checkstatusColor(billWithdrawStatus)}
          size="small"
          type="primary"
          // onClick={onClickBill}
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
export const checkstatusColor = (status: string | null) => {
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
