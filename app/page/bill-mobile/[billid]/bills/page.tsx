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
  Switch,
  InputProps,
  InputRef,
} from "antd";
import React, { ChangeEvent, useEffect, useRef, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bills.service";
import { TBillDetailFormData, TmanagementDataDetail } from "../../commons";
import { useParams, useRouter } from "next/navigation";
import { BillDetailList } from "./components/bill-detail-list";
import { BillDetailFilter } from "./components/bill-detail-filter";
import BillCheckServices from "../inprogress/services/bill-check.service";
import { formatNumberWithCommas } from "@/utils";
import { ExclamationCircleFilled } from "@ant-design/icons";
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
  const [formSearch] = useForm();
  const inputRef = useRef<InputRef>(null);
  const [modal, contextHolder] = Modal.useModal();
  const [billDetailValues, setBillDetailValues] = useState<
    TBillDetailFormData[]
  >([]);
  const [tabType, setTabType] = useState<"COMPLETE" | "INCOMPLETE" | "TOTAL">(
    "TOTAL"
  );
  const [firstLoading, setFirstLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [reloadInput, setReloadInput] = useState<boolean>(false);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
    },
    params: { billId: params.billid },
    loading: false,
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
    dataBillWithDrawDetaillAllCount: 0,
    dataBillWithDrawDetaillCompleteCount: 0,
    dataBillWithDrawDetaillIncompleteCount: 0,
    dataBill: null,
    dataBillWithdraw: null,
    dataBillDetail: [],
  });

  const searchInputProps = Number(localStorage.getItem("value_switch_bill"))
    ? {
        onPressEnter: confrimSearch,
        onChange: (event: ChangeEvent<HTMLInputElement>) => {
          if (event.target.value === "" || !event.target.value) {
            confrimSearch(event);
          }
        },
      }
    : {
        onChange: confrimSearch,
      };

  useEffect(() => {
    featchDataDefault();
  }, []);

  useEffect(() => {
    if (managementData.loading) featchDataReload();
  }, [managementData.loading]);

  const delay = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  
  const featchDataDefault = async () => {
    // console.time("checkFristBillWithDraw");
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    // console.timeEnd("checkFristBillWithDraw");
    // console.time("resBill");
    const resBill = await billServices.findBillById(params.billid);
    // console.timeEnd("resBill");
    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billStatus: "INPROGRESS",
        billWithdrawStatus: "INPROGRESS",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "INPROGRESS",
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
    // กรณีถูกสร้างแล้วแต่ยังเป็น NEW
    if (checkFristBillWithDraw.status === "NEW") {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "INPROGRESS",
      });
      await billServices.updateBillWithdraw(params.billid, {
        status: "INPROGRESS",
      });
    }

    // console.time("checkFristBillCheck");
    const checkFristBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    // console.timeEnd("checkFristBillCheck");
    if (!checkFristBillCheck) {
      await billServices.updateBill(params.billid, {
        billCheckStatus: "NEW",
      });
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
    await featchDataReload();
    setFirstLoading(false);
  };

  const featchDataReload = async () => {
    //   const skip =
    //   (Number(managementData.pagination.current) - 1) *
    //   Number(managementData.pagination.pageSize);
    // const take = Number(managementData.pagination.pageSize);
    const resBill = await billServices.findBillById(params.billid);
    // console.time("resbBillDetiil");
    const resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType !== "TOTAL" ? tabType : undefined,
    });
    // console.timeEnd("resbBillDetiil");
    const defaultValues: TBillDetailFormData[] = [];
    // console.time("billDetails");
    const billDetails = await Promise.all(
      resbBillDetiil.data.map(async (detail) => {
        defaultValues.push({
          bwddId: detail.bwddId,
          proUnit: detail.proUnit,
          proNum: detail.proNum ? detail.proNum : "0",
          proId: detail.proId,
          proPrice: Number(detail.proPrice),
          proPriceTotal: Number(detail.proPriceTotal),
        });
        setBillDetailValues(defaultValues);
        // const units = await getProductUnit(detail.proId);
        return { ...detail };
      })
    );
    // console.timeEnd("billDetails");
    // console.time("resBillWithdraw");
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    // console.timeEnd("resBillWithdraw");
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

  const onChangeSwitch = async (event: boolean) => {
    setReloadInput(true);
    localStorage.setItem("value_switch_bill", event ? "1" : "0");
    await delay(500);
    setReloadInput(false);
  };

  async function confrimSearch(
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const search = event.target.value?.trim() || undefined;
    setSearch(search);
    let resbBillDetiil;
    let billDetails;

    try {
      resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
        billId: params.billid,
        search,
        status: tabType !== "TOTAL" ? tabType : undefined,
      });

      if (resbBillDetiil.totalAll) {
        const defaultValues: TBillDetailFormData[] = [];
        billDetails = await Promise.all(
          resbBillDetiil.data.map(async (detail) => {
            defaultValues.push({
              bwddId: detail.bwddId,
              proUnit: detail.proUnit,
              proNum: detail.proNum || "0",
              proId: detail.proId,
              proPrice: Number(detail.proPrice),
              proPriceTotal: Number(detail.proPriceTotal),
            });
            // const units = await getProductUnit(detail.proId);
            return { ...detail };
          })
        );

        setBillDetailValues(defaultValues);

        setManagementData({
          ...managementData,
          dataBillDetail: billDetails,
          dataBillWithDrawDetaillAllCount: resbBillDetiil.totalAll,
          dataBillWithDrawDetaillCompleteCount: resbBillDetiil.totalComplete,
          dataBillWithDrawDetaillIncompleteCount:
            resbBillDetiil.totalIncomplete,
        });
      } else {
        const resAudio = await billServices.voiceText(`ไม่พบข้อมูล`);
        const audioUrl = URL.createObjectURL(resAudio);
        const audio = new Audio(audioUrl);
        audio.play();
        setManagementData({
          ...managementData,
          dataBillDetail: [],
          dataBillWithDrawDetaillAllCount: 0,
          dataBillWithDrawDetaillCompleteCount: 0,
        });
      }
    } catch (error) {
      console.error("Error fetching bill details:", error);
    } finally {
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
            proId: detail.proId,
            proPrice: Number(detail.proPrice),
            proPriceTotal: Number(detail.proPriceTotal),
          });
          // const units = await getProductUnit(detail.proId);
          return { ...detail };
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
    const resAudio = await billServices.voiceText(`เบิกบิลสำเร็จ`);
    const audioUrl = URL.createObjectURL(resAudio);
    const audio = new Audio(audioUrl);
    audio.play();
    message.success("ดำเนินการเบิกบิลสำเร็จ");
    router.push("/page/bill-mobile");
  }

  function getProductUnit(productId: string) {
    return billServices.findProductUnit(productId);
  }

  // async function onConfirmBillDetail(indexRow: number): Promise<void> {
  //   const data = billDetailValues[indexRow];
  //   if (data) {
  //     const totalPrice = billDetailValues.reduce(
  //       (accumulator, cerent) =>
  //         accumulator + Number(cerent.proNum) * Number(cerent.proPrice),
  //       0
  //     );
  //     // play audio
  //     const resAudio = await billServices.voiceText(
  //       `${data.proNum} ${data.proUnit}`
  //     );
  //     const audioUrl = URL.createObjectURL(resAudio);
  //     const audio = new Audio(audioUrl);
  //     audio.play();

  //     setLoadingSave(true);
  //     await billServices
  //       .updateBill(params.billid, {
  //         totalPrice: totalPrice,
  //       })
  //       .then(() => {
  //         message.success("อัพเดทข้อมูลสำเร็จ");
  //       })
  //       .catch((err) => message.error("ผิดพลาด"));
  //     await billServices
  //       .updateBillWithdrawDetailMobile(data.bwddId, {
  //         proNum: data.proNum,
  //         proUnit: data.proUnit,
  //         status: "COMPLETE",
  //         proPriceTotal: String(Number(data.proPrice) * Number(data.proNum)),
  //       })
  //       .then(async () => {
  //         const resBillCheck =
  //           await billCheckServices.findBillCheckDetailMobile({
  //             billId: params.billid,
  //             search: data.proId,
  //             status: undefined,
  //           });
  //         if (resBillCheck && resBillCheck.data.length > 0) {
  //           await billCheckServices.updateBillCheckDetailMobile(
  //             resBillCheck.data[0].bcdId,
  //             {
  //               proNum: data.proNum,
  //               proUnit: data.proUnit,
  //               proPriceTotal: String(
  //                 Number(data.proPrice) * Number(data.proNum)
  //               ),
  //             }
  //           );
  //         }
  //         message.success("อัพเดทข้อมูลสำเร็จ");
  //         changeTab(tabType);
  //       })
  //       .catch((err) => message.error("ผิดพลาด"));
  //     formSearch.setFieldValue("billDetailId", "");
  //     inputRef.current?.focus();
  //     setManagementData({
  //       ...managementData,
  //       loading: true,
  //     });
  //     setLoadingSave(false);
  //   }
  // }

  async function onConfirmBillDetail(indexRow: number): Promise<void> {
    const data = billDetailValues[indexRow];
    let newProPriceTotal = data.proPriceTotal || 0;
    const oldProPriceTotal = data.proPriceTotal || 0;
    if (data) {
      // console.time(`Calculate Total Price`);
      const units = await getProductUnit(data.proId);
      const unit = units.find((unit) => unit.unitName === data.proUnit);
      if (unit) {
        newProPriceTotal = data?.proPrice
          ? (data.proPrice / unit.unitNumPrice) * Number(data.proNum)
          : 0;
      } else {
        newProPriceTotal = 0;
      }
      const totalPrice =
        Number(managementData.dataBill?.totalPrice || 0) -
        oldProPriceTotal +
        newProPriceTotal;
      // console.timeEnd(`totalPrice`);
      // play audio
      // console.time(`resAudio`);
      const resAudio = await billServices.voiceText(
        `${data.proNum} ${data.proUnit}`
      );
      const audioUrl = URL.createObjectURL(resAudio);
      const audio = new Audio(audioUrl);
      audio.play();
      // console.timeEnd(`resAudio`);

      setLoadingSave(true);
      try {
        // console.time(`updateBill`);
        const updateBill = await billServices.updateBill(params.billid, {
          totalPrice: totalPrice,
        });
        // console.timeEnd(`updateBill`);
        if (updateBill) {
          message.success("อัพเดทข้อมูลสำเร็จ");
        }
        // console.time(`resUpdateBillWithDraw`);
        const resUpdateBillWithDraw =
          await billServices.updateBillWithdrawDetailMobile(data.bwddId, {
            proNum: data.proNum,
            proUnit: data.proUnit,
            status: "COMPLETE",
            proPriceTotal: String(newProPriceTotal),
          });
        // console.timeEnd(`resUpdateBillWithDraw`);
        if (resUpdateBillWithDraw) {
          // console.time(`findBillCheckDetailMobile`);
          const resBillCheck =
            await billCheckServices.findBillCheckDetailByBillIdAndProId(
              params.billid,
              data.proId
            );
          // console.timeEnd(`findBillCheckDetailMobile`);
          if (resBillCheck) {
            // console.time(`updateBillCheckDetailMobile`);
            await billCheckServices.updateBillCheckDetailMobile(
              resBillCheck.bcdId,
              {
                proNum: data.proNum,
                proUnit: data.proUnit,
                proPriceTotal: String(newProPriceTotal),
              }
            );
            // console.timeEnd(`updateBillCheckDetailMobile`);
            message.success("อัพเดทข้อมูลสำเร็จ");
            changeTab(tabType);
            formSearch.setFieldValue("billDetailId", "");
            if (Number(localStorage.getItem("value_switch_bill"))) {
              inputRef.current?.focus();
            }
            setManagementData({
              ...managementData,
              loading: true,
            });
            setLoadingSave(false);
          }
        }
      } catch (err) {
        message.error("ผิดพลาด");
      }
    }
  }

  async function onConfirmNoBillDetail(indexRow: number): Promise<void> {
    const data = billDetailValues;
    if (data[indexRow]) {
      data[indexRow].proNum = "0";
      const oldProPriceTotal = data[indexRow].proPriceTotal || 0;
      const totalPrice =
        Number(managementData.dataBill?.totalPrice || 0) - oldProPriceTotal;
      // // console.time(`updateBill`);
      await billServices.updateBill(params.billid, {
        totalPrice: totalPrice,
      });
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

  return (
    <Spin spinning={managementData.loading || firstLoading} size="large">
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
            searchInputProps={searchInputProps}
            reloadInput={reloadInput}
            formSearch={formSearch}
            inputRef={inputRef}
          />
          <div className="grid sm:grid-cols-2 md:grid-cols-6 gap-1">
            <div className=" sm:col-span-2 md:col-span-4">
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

            <div className="sm:col-span-1 md:col-span-1 ">
              <div>{`รวม 
              ${formatNumberWithCommas(
                managementData.dataBill?.totalPrice
              )}  บาท`}</div>
            </div>
            <div className="sm:col-span-1 md:col-span-1  flex justify-end">
              <Switch
                defaultChecked={
                  Number(localStorage.getItem("value_switch_bill"))
                    ? true
                    : false
                }
                onChange={onChangeSwitch}
                checkedChildren="เปิด"
                unCheckedChildren="ปิด"
              />
              <Button type="primary" size="small" onClick={submitBillWithdraw}>
                บันทึก
              </Button>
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
