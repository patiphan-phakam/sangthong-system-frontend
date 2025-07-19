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
  Tag,
} from "antd";
import React, { ChangeEvent, useEffect, useRef, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bills.service";
import {
  TBillDetailFormData,
  TBillDetailMobile,
  TmanagementDataDetail,
} from "../../commons";
import { useParams, useRouter } from "next/navigation";
import { BillDetailList } from "./components/bill-detail-list";
import { BillDetailFilter } from "./components/bill-detail-filter";
import BillCheckServices from "../check/services/bill-check.service";
import { formatNumberWithCommas } from "@/utils";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { playAudio } from "../playVoice";
import { useSession } from "next-auth/react";
import BillLogActionServices from "../../services/billLogAction.service";
import { BillLogActionCreateManyInput } from "../../common/billLogAction";
// import { ExclamationCircleOutlined } from "@ant-design/icons";
// import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const { data: session } = useSession();
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const billLogActionServices = BillLogActionServices(useAxiosAuth);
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
  const [pageType, setPageType] = useState<"ALL" | "PAGE">("PAGE");
  const [firstLoading, setFirstLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [reloadInput, setReloadInput] = useState<boolean>(false);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 50,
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
        userId: session?.user.userId,
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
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
    }
    await billServices.createBillLog({
      billId: params.billid,
      action: "CREATE",
      cusId: resBill.cusId,
      storeName: resBill.storeName,
      detail: "เบิกบิล",
    });
    await featchDataReload();
    setFirstLoading(false);
  };

  const featchDataReload = async () => {
    const skip = managementData.pagination
      ? (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize)
      : 0;
    const take = managementData.pagination
      ? Number(managementData.pagination.pageSize)
      : 0;
    const resBill = await billServices.findBillById(params.billid);
    // console.time("resbBillDetiil");
    const resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType !== "TOTAL" ? tabType : undefined,
      ...(managementData.pagination && {
        pagination: { skip: skip, take: take },
      }),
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
          proUuid: detail.proUuid,
          proPrice: Number(detail.proPrice),
          proPriceTotal: Number(detail.proPriceTotal),
          orderNum: +detail.orderNum,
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

  // const onChangePagination = (pagination: TablePaginationConfig) => {
  //   setManagementData({
  //     ...managementData,
  //     pagination: { ...pagination },
  //     loading: true,
  //   });
  // };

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
      const skip = managementData.pagination
        ? (Number(managementData.pagination.current) - 1) *
          Number(managementData.pagination.pageSize)
        : 0;
      const take = managementData.pagination
        ? Number(managementData.pagination.pageSize)
        : 0;
      resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
        billId: params.billid,
        search,
        status: tabType !== "TOTAL" ? tabType : undefined,
        ...(managementData.pagination && {
          pagination: { skip: skip, take: take },
        }),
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
              proUuid: detail.proUuid,
              proPrice: Number(detail.proPrice),
              proPriceTotal: Number(detail.proPriceTotal),
              orderNum: +detail.orderNum,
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
        await playAudio(`ไม่พบข้อมูล`, useAxiosAuth);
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
    const skip = managementData.pagination
      ? (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize)
      : 0;
    const take = managementData.pagination
      ? Number(managementData.pagination.pageSize)
      : 0;
    const resbBillDetiil = await billServices.findBillWithdrawDetailMobile({
      billId: params.billid,
      search: search,
      status: status,
      ...(managementData.pagination && {
        pagination: { skip: skip, take: take },
      }),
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
            proUuid: detail.proUuid,
            proPrice: Number(detail.proPrice),
            proPriceTotal: Number(detail.proPriceTotal),
            orderNum: +detail.orderNum,
          });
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
      detail: "บันทึกเบิกบิล",
    });
    await billServices.updateBill(params.billid, {
      billWithdrawStatus: "COMPLETE",
    });
    await billServices.updateBillWithdraw(params.billid, {
      status: "COMPLETE",
      completeAt: new Date(),
    });
    const storeName = managementData.dataBill?.storeName?.replace(
      /[^a-zA-Z0-9ก-ฮะ-์\s]/g,
      ""
    );
    if (storeName) {
      await playAudio(storeName, useAxiosAuth);
      await playAudio("เบิกบิลสำเร็จ", useAxiosAuth);
    }
    message.success("ดำเนินการเบิกบิลสำเร็จ");
    router.push("/page/bill-mobile");
  }

  function getProductUnit(productId: string) {
    return billServices.findProductUnit(productId);
  }

  async function onConfirmBillDetail(
    bwddId: string,
    detail: TBillDetailMobile
  ): Promise<void> {
    const data = billDetailValues.find((value) => value.bwddId === bwddId);

    if (data) {
      let newProPriceTotal = data.proPriceTotal || 0;
      const oldProPriceTotal = data.proPriceTotal || 0;
      const units = await getProductUnit(data.proId);
      const unit = units.find((unit) => unit.unitName === data.proUnit);
      console.log(data.orderNum);
      const dataBillLogAction = {
        type: "เบิกบิล",
        billId: params.billid,
        orderNum: Number(data.orderNum),
        proId: data.proId,
      } as BillLogActionCreateManyInput;
      billLogActionServices.create(dataBillLogAction);
      if (unit) {
        if (data?.proPrice) {
          const calProPriceTotal = data?.proPrice
            ? (data.proPrice / unit.unitNumPrice) * Number(data.proNum)
            : 0;
          newProPriceTotal = Math.round(calProPriceTotal * 100) / 100;
        } else {
          message.error("ผลรวมผิดพลาด ,กรุณากดยืนยันอีกรอบ (1)");
          newProPriceTotal = oldProPriceTotal;
        }
      } else {
        message.error("ผลรวมผิดพลาด ,กรุณากดยืนยันอีกรอบ (2)");
        newProPriceTotal = oldProPriceTotal;
      }

      const totalPrice =
        Number(managementData.dataBill?.totalPrice || 0) -
        oldProPriceTotal +
        newProPriceTotal;
      setLoadingSave(true);
      try {
        const updateBill = await billServices.updateBill(params.billid, {
          totalPrice: totalPrice,
        });
        if (updateBill) {
          message.success("อัพเดทข้อมูลสำเร็จ");
        }
        const resUpdateBillWithDraw =
          await billServices.updateBillWithdrawDetailMobile(data.bwddId, {
            proNum: data.proNum,
            proUnit: data.proUnit,
            status: "COMPLETE",
            proPriceTotal: String(newProPriceTotal),
          });
        if (resUpdateBillWithDraw) {
          const resBillCheck =
            await billCheckServices.findBillCheckDetailByBillIdAndProId(
              params.billid,
              data.proId,
              data.proUuid
            );
          if (resBillCheck) {
            await billCheckServices.updateBillCheckDetailMobile(
              resBillCheck.bcdId,
              {
                proNum: data.proNum,
                proUnit: data.proUnit,
                proPriceTotal: String(newProPriceTotal),
              }
            );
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
            console.log(detail.proName.replace(/[^a-zA-Z0-9ก-ฮะ-์\s]/g, ""));
            await playAudio(
              detail.proName.replace(/[^a-zA-Z0-9ก-ฮะ-์\s]/g, ""),
              useAxiosAuth
            );
            const playUnit = detail.billUnitDetail
              ? detail.billUnitDetail
                  .map((unitDetail) =>
                    Number(unitDetail.num) > 0
                      ? `${unitDetail.num} ${unitDetail.unit} `
                      : ""
                  )
                  .join(" ")
              : "";

            await playAudio(`จำนวน ${playUnit}`, useAxiosAuth);
            setLoadingSave(false);
          }
        }
      } catch (err) {
        message.error("ผิดพลาด");
      }
    }
  }

  async function onConfirmNoBillDetail(bwddId: string): Promise<void> {
    setLoadingSave(true);
    const data = billDetailValues.find((value) => value.bwddId === bwddId);
    if (data) {
      data.proNum = "0";
      console.log(data.proPriceTotal);
      const oldProPriceTotal = data.proPriceTotal || 0;
      console.log(oldProPriceTotal);
      const totalPrice =
        Number(managementData.dataBill?.totalPrice || 0) -
        Number(oldProPriceTotal);
      console.log(totalPrice);
      await billServices.updateBill(params.billid, {
        totalPrice: totalPrice,
      });
      await billServices
        .updateBillWithdrawDetailMobile(data.bwddId, {
          proNum: "0",
          status: "COMPLETE",
          proPriceTotal: "0",
        })
        .then(async () => {
          const resBillCheck =
            await billCheckServices.findBillCheckDetailByBillIdAndProId(
              params.billid,
              data.proId,
              data.proUuid
            );
          if (resBillCheck) {
            await billCheckServices.updateBillCheckDetailMobile(
              resBillCheck.bcdId,
              {
                proNum: "0",
                proPriceTotal: "0",
              }
            );
          }
          // setBillDetailValues([...data]);
          setManagementData({
            ...managementData,
            loading: true,
          });
          message.success("อัพเดทข้อมูลสำเร็จ");
        })
        .catch((err) => {
          console.log(err);
          message.error("ผิดพลาด");
        });
      setLoadingSave(false);
    }
  }
  const onChangePage = (pagination?: { page: number; pageSize: number }) => {
    if (pagination) {
      setManagementData({
        ...managementData,
        pagination: { current: pagination.page, pageSize: pagination.pageSize },
        loading: true,
      });
    } else {
      setManagementData({
        ...managementData,
        pagination: undefined,
        loading: true,
      });
    }
  };

  return (
    <Spin spinning={managementData.loading || firstLoading} size="large">
      <Card styles={{ body: { padding: 1 } }}>
        <div className="sticky top-0 bg-white z-10">
          <div className="w-full flex justify-center ">
            <div className="text-xl font-bold text-center">
              {managementData.dataBill?.billId || ""} /{" "}
              {managementData.dataBill?.cusIdMembersoft || ""} :{" "}
              {managementData.dataBill?.storeName || ""}
            </div>
          </div>
          <div className=" w-full flex justify-center mb-3 ">
            {managementData.dataBill?.remark !== "null" ? (
              <Tag color="#cd201f">{managementData.dataBill?.remark}</Tag>
            ) : (
              "-"
            )}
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
                      key: "TOTAL",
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
              setBillDetailValues={(value) => setBillDetailValues([...value])}
              billDetailValues={billDetailValues}
              onConfirmBillDetail={onConfirmBillDetail}
              onConfirmNoBillDetail={onConfirmNoBillDetail}
              onChangePage={onChangePage}
              tabType={tabType}
              pageType={pageType}
              setPageType={setPageType}
            />
          </Spin>
        </div>
      </Card>
      {contextHolder}
    </Spin>
  );
}
