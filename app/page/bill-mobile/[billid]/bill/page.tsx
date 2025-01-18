"use client";
import {
  Button,
  Card,
  // Col,
  // Form,
  // Row,
  Spin,
  TablePaginationConfig,
  // message,
  Typography,
  // Space,
  Modal,
  Tabs,
  message,
} from "antd";
import React, { ChangeEvent, useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TBillDetailFormData, TmanagementDataDetail } from "../../common";
import { useParams, useRouter } from "next/navigation";
import { BillDetailList } from "./components/bill-detail-list";
import { BillDetailFilter } from "./components/bill-detail-filter";
import BillCheckServices from "../inprogress/services/bill-check.service";
import { formatNumberWithCommas } from "@/utils";
// import { ExclamationCircleOutlined } from "@ant-design/icons";
// import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [loadingSave, setLoadingSave] = useState<boolean>(false);
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [billDetailValues, setBillDetailValues] = useState<
    TBillDetailFormData[]
  >([]);
  const [tabType, setTabType] = useState<"COMPLETE" | "INCOMPLETE" | "TOTAL">(
    "TOTAL"
  );
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
    },
    params: { billId: params.billid },
    loading: true,
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
    dataBillWithDrawDetaillAllCount: 0,
    dataBillWithDrawDetaillCompleteCount: 0,
    dataBillWithDrawDetaillIncompleteCount: 0,
    dataBill: null,
    dataBillWithdraw: null,
    dataBillDetail: [],
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "NEW",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "NEW",
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เบิคบิล",
      });
    }
    const checkFristBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    if (!checkFristBillCheck) {
      // await billServices.updateBill(params.billid, {
      //   billCheckStatus: "NEW",
      // });
      await billCheckServices.createBillCheck({
        billId: params.billid,
        status: "NEW",
      });
      await billCheckServices.createManyBillCheckDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เช็คของ",
      });
    }
    const resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType !== "TOTAL" ? tabType : undefined,
    });
    const defaultValues: TBillDetailFormData[] = [];
    const billDetails = await Promise.all(
      resbBillDetiil.data.map(async (detail) => {
        defaultValues.push({
          bwddId: detail.bwddId,
          proUnit: detail.proUnit,
          proNum: detail.proNum ? detail.proNum : "0",
        });
        setBillDetailValues(defaultValues);
        const units = await getProductUnit(detail.proId);
        return { ...detail, units: units };
      })
    );
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    setLoadingSave(false);
    setManagementData({
      ...managementData,
      dataBill: resBill,
      dataBillWithdraw: resBillWithdraw || null,
      loading: false,
      dataBillDetail: billDetails,
      dataBillWithDrawDetaillAllCount: resbBillDetiil.totalAll,
      dataBillWithDrawDetaillCompleteCount: resbBillDetiil.totalComplete,
      dataBillWithDrawDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  async function confrimSearch(
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const search =
      event.target.value && event.target.value.trim() !== ""
        ? event.target.value
        : undefined;
    setSearch(search);
    let resbBillDetiil;
    let billDetails;
    resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: search,
      status: tabType !== "TOTAL" ? tabType : undefined,
    });
    if (resbBillDetiil) {
      const defaultValues: TBillDetailFormData[] = [];
      billDetails = await Promise.all(
        resbBillDetiil.data.map(async (detail) => {
          defaultValues.push({
            bwddId: detail.bwddId,
            proUnit: detail.proUnit,
            proNum: detail.proNum ? detail.proNum : "0",
          });
          const units = await getProductUnit(detail.proId);
          return { ...detail, units: units };
        })
      );
      //update status
      // if (search) {
      //   if (billDetails.length === 1) {
      //     setLoadingSave(true);
      //     const resUpdate = await billServices
      //       .updateBillWithdrawDetailMobile(defaultValues[0].bwddId, {
      //         proNum: defaultValues[0].proNum,
      //         proUnit: defaultValues[0].proUnit,
      //         status: "COMPLETE",
      //       })
      //       .then(async () => {
      //         resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      //           billId: params.billid,
      //           search: search,
      //           status: tabType,
      //         });
      //         if (resbBillDetiil) {
      //           billDetails = await Promise.all(
      //             resbBillDetiil.data.map(async (detail) => {
      //               defaultValues.push({
      //                 bwddId: detail.bwddId,
      //                 proUnit: detail.proUnit,
      //                 proNum: detail.proNum ? detail.proNum : "0",
      //               });
      //               const units = await getProductUnit(detail.proId);
      //               return { ...detail, units: units };
      //             })
      //           );
      //         }
      //       })
      //       .catch((err) => message.error("ผิดพลาด"));
      //     setLoadingSave(false);
      //   }
      // }
      setBillDetailValues(defaultValues);
      setManagementData({
        ...managementData,
        dataBillDetail: billDetails,
        dataBillWithDrawDetaillAllCount: resbBillDetiil.totalAll,
        dataBillWithDrawDetaillCompleteCount: resbBillDetiil.totalComplete,
        dataBillWithDrawDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
      });
      setLoadingSave(false);
    } else {
      setManagementData({
        ...managementData,
        dataBillDetail: [],
        dataBillWithDrawDetaillAllCount: 0,
        dataBillWithDrawDetaillCompleteCount: 0,
      });
      setLoadingSave(false);
    }
  }

  async function changeTab(activeKey: string): Promise<void> {
    setLoadingSave(true);
    let status = undefined;
    if (activeKey === "COMPLETE") {
      status = "COMPLETE";
      setTabType("COMPLETE");
    } else if (activeKey === "INCOMPLETE") {
      status = "INCOMPLETE";
      setTabType("INCOMPLETE");
    } else {
      status = undefined;
      setTabType("TOTAL");
    }

    const resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: search,
      status: status,
    });
    if (resbBillDetiil) {
      const defaultValues: TBillDetailFormData[] = [];
      const billDetails = await Promise.all(
        resbBillDetiil.data.map(async (detail) => {
          defaultValues.push({
            bwddId: detail.bwddId,
            proUnit: detail.proUnit,
            proNum: detail.proNum ? detail.proNum : "0",
          });
          const units = await getProductUnit(detail.proId);
          return { ...detail, units: units };
        })
      );
      setBillDetailValues(defaultValues);
      setManagementData({
        ...managementData,
        dataBillDetail: billDetails,
        dataBillWithDrawDetaillAllCount: resbBillDetiil.totalAll,
        dataBillWithDrawDetaillCompleteCount: resbBillDetiil.totalComplete,
        dataBillWithDrawDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
      });
      setLoadingSave(false);
    } else {
      setManagementData({
        ...managementData,
        dataBillDetail: [],
        dataBillWithDrawDetaillAllCount: 0,
        dataBillWithDrawDetaillCompleteCount: 0,
      });
      setLoadingSave(false);
    }
  }

  async function submitBillWithdraw(): Promise<void> {
    await billServices.createBillLog({
      billId: params.billid,
      action: "UPDATE",
      cusId: managementData.dataBill?.cusId,
      storeName: managementData.dataBill?.storeName,
      detail: "บันทึกบิล",
    });
    await billServices.updateBill(params.billid, {
      billWithdrawStatus: "COMPLETE",
    });
    await billServices.updateBillWithdraw(params.billid, {
      status: "COMPLETE",
      completeAt: new Date(),
    });
    message.success("ดำเนินการเบิลบิลสำเร็จ");
    router.push("/page/bill-mobile");
  }

  function getProductUnit(productId: string) {
    return billServices.findProductUnit(productId);
  }

  async function onConfirmBillDetail(indexRow: number): Promise<void> {
    setLoadingSave(true);
    const data = billDetailValues[indexRow];
    if (data) {
      const totalPrice = billDetailValues.reduce(
        (accumulator, cerent) =>
          accumulator + Number(cerent.proNum) * Number(cerent.proPrice),
        0
      );

      await billServices
        .updateBill(params.billid, {
          totalPrice: totalPrice,
        })
        .then(() => {
          message.success("อัพเดทข้อมูลสำเร็จ");
        })
        .catch((err) => message.error("ผิดพลาด"));
      await billServices
        .updateBillWithdrawDetailMobile(data.bwddId, {
          proNum: data.proNum,
          proUnit: data.proUnit,
          status: "COMPLETE",
          proPriceTotal: String(Number(data.proPrice) * Number(data.proNum)),
        })
        .then(async () => {
          const resBillCheck =
            await billCheckServices.findBillCheckDetailMobile({
              billId: params.billid,
              search: data.proId,
              status: undefined,
            });
          if (resBillCheck && resBillCheck.data.length > 0) {
            await billCheckServices.updateBillCheckDetailMobile(
              resBillCheck.data[0].bcdId,
              {
                proNum: data.proNum,
                proUnit: data.proUnit,
                proPriceTotal: String(
                  Number(data.proPrice) * Number(data.proNum)
                ),
              }
            );
          }
          message.success("อัพเดทข้อมูลสำเร็จ");
          changeTab(tabType);
        })
        .catch((err) => message.error("ผิดพลาด"));
      setLoadingSave(false);
    }
  }

  async function onConfirmNoBillDetail(indexRow: number): Promise<void> {
    const data = billDetailValues;
    if (data[indexRow]) {
      data[indexRow].proNum = "0";
      await billServices
        .updateBillWithdrawDetailMobile(data[indexRow].bwddId, {
          proNum: "0",
          status: "COMPLETE",
          proPriceTotal: "0",
        })
        .then(async () => {
          const resBillCheck =
            await billCheckServices.findBillCheckDetailMobile({
              billId: params.billid,
              search: data[indexRow].proId,
              status: undefined,
            });
          if (resBillCheck && resBillCheck.data.length > 0) {
            await billCheckServices.updateBillCheckDetailMobile(
              resBillCheck.data[0].bcdId,
              {
                proNum: "0",
                proPriceTotal: "0",
              }
            );
          }
          setBillDetailValues([...data]);

          message.success("อัพเดทข้อมูลสำเร็จ");
          changeTab(tabType);
        })
        .catch((err) => message.error("ผิดพลาด"));
    }
  }

  const total = billDetailValues.reduce(
    (accumulator, cerent) =>
      accumulator + Number(cerent.proNum) * Number(cerent.proPrice),
    0
  );

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card styles={{ body: { padding: 1 } }}>
        <div className="sticky top-0 bg-white z-10">
          <div className="w-full flex justify-center mb-3">
            <div className="text-xl font-bold text-center">
              {managementData.dataBill?.billId} /
              {managementData.dataBill?.storeName}
            </div>
          </div>
          <BillDetailFilter
            formFilter={formFilter}
            managementData={managementData}
            setManagementData={setManagementData}
            confrimSearch={confrimSearch}
          />
          <div className="grid grid-cols-6 gap-1">
            <div className="col-span-4">
              <Spin spinning={loadingSave} size="small">
                <Tabs
                  tabBarStyle={{
                    margin: 0,
                  }}
                  onChange={changeTab}
                  activeKey={tabType}
                  items={[
                    {
                      key: "TOTA:",
                      label: (
                        <div className="text-blue-600">{`Total ${managementData.dataBillWithDrawDetaillAllCount}`}</div>
                      ),
                    },
                    {
                      key: "COMPLETE",
                      label: (
                        <div className="text-green-700">{`Complete ${managementData.dataBillWithDrawDetaillCompleteCount}`}</div>
                      ),
                    },
                    {
                      key: "INCOMPLETE",
                      label: (
                        <div className="text-red-600">{`Not Complete ${managementData.dataBillWithDrawDetaillIncompleteCount}`}</div>
                      ),
                    },
                  ]}
                />
              </Spin>
            </div>

            <div className="col-span-1">{`รวม 
              ${formatNumberWithCommas(total)}  บาท`}</div>
            <div className="col-span-1">
              <div className="flex  justify-end ">
                <Button
                  type="primary"
                  size="small"
                  onClick={submitBillWithdraw}
                >
                  บันทึก
                </Button>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 ">
          <Spin spinning={loadingSave}>
            <BillDetailList
              managementData={managementData}
              onChangePagination={onChangePagination}
              setBillDetailValues={(value) => setBillDetailValues([...value])}
              billDetailValues={billDetailValues}
              onConfirmBillDetail={onConfirmBillDetail}
              onConfirmNoBillDetail={onConfirmNoBillDetail}
            />
          </Spin>
        </div>
      </Card>
      {contextHolder}
    </Spin>
  );
}
