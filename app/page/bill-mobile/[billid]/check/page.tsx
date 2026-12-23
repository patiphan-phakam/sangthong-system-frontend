"use client";
import { tr } from "@/app/lib/pif/i18n";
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
  UploadFile,
  Switch,
  InputRef,
  Tag,
} from "antd";
import React, { ChangeEvent, useEffect, useRef, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { useParams, useRouter } from "next/navigation";
import { BillDetailList } from "./components/bill-detail-list";
import { BillDetailFilter } from "./components/bill-detail-filter";
import BillCheckServices from "./services/bill-check.service";
import {
  TBillDetailFormData,
  TmanagementDataBillCheck,
  TUnit,
} from "./common/bill-check";
import { BillDetailImageForm } from "./components/bill-detail-image-form";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { formatNumberWithCommas } from "@/utils";
import { playAudio } from "../playVoice";
import { PageScanner } from "./components/bill-detail-scanner";
import { useSession } from "next-auth/react";
import { BillLogActionCreateManyInput } from "../../common/billLogAction";
import BillLogActionServices from "../../services/billLogAction.service";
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
  const [modal, contextHolder] = Modal.useModal();
  const [formSearch] = useForm();
  const inputRef = useRef<InputRef>(null);
  const [billDetailValues, setBillDetailValues] = useState<
    TBillDetailFormData[]
  >([]);
  const [tabType, setTabType] = useState<
    "COMPLETE" | "INCOMPLETE" | "TOTAL" | "SCANNER"
  >("TOTAL");
  const [pageType, setPageType] = useState<"ALL" | "PAGE">("PAGE");
  const [reloadInput, setReloadInput] = useState<boolean>(false);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [firstLoading, setFirstLoading] = useState<boolean>(true);
  const [managementData, setManagementData] =
    useState<TmanagementDataBillCheck>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 50,
      },
      params: { billId: params.billid },
      loading: false,
      dataBillCheckDetail: [],
      dataBillCheckDetailCount: 0,
      dataBillCheckDetaillAllCount: 0,
      dataBillCheckDetaillCompleteCount: 0,
      dataBillCheckDetaillIncompleteCount: 0,
      dataBill: null,
      dataBillCheck: null,
      dataBillDetail: [],
      dataBillCheckImage: [],
    });
  const [listDataScanner, setListDataScanner] = useState<any>([]);

  const searchInputProps = Number(
    localStorage.getItem("value_switch_inprogress")
  )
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
    const checkFristBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillCheck) {
      await billServices.updateBill(params.billid, {
        billStatus: "INPROGRESS",
        billCheckStatus: "INPROGRESS",
      });
      await billCheckServices.createBillCheck({
        billId: params.billid,
        status: "INPROGRESS",
        userId: session?.user.userId,
      });
      await billCheckServices.createManyBillCheckDetail(params.billid);
    }
    // กรณีถูกสร้างแล้วแต่ยังเป็น NEW
    if (checkFristBillCheck.status === "NEW") {
      await billServices.updateBill(params.billid, {
        billCheckStatus: "INPROGRESS",
      });
      await billCheckServices.updateBillCheck(params.billid, {
        status: "INPROGRESS",
      });
    }
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "NEW",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "NEW",
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
    }
    await billServices.createBillLog({
      billId: params.billid,
      action: "CREATE",
      cusId: resBill.cusId,
      storeName: resBill.storeName,
      detail: "เช็คของ",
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
    const resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType !== "TOTAL" ? tabType : undefined,
      ...(managementData.pagination && {
        pagination: { skip: skip, take: take },
      }),
    });
    const defaultValues: TBillDetailFormData[] = [];
    const billDetails = await Promise.all(
      resbBillDetiil.data.map(async (detail) => {
        defaultValues.push({
          bcdId: detail.bcdId,
          proUnit: detail.proUnit,
          proNum: detail.proNum ? detail.proNum : "0",
          proId: detail.proId,
          proUuid: detail.proUuid,
          proPriceTotal: Number(detail.proPriceTotal),
          proPrice: Number(detail.proPrice),
          orderNum: Number(detail.orderNum),
        });
        setBillDetailValues(defaultValues);

        return { ...detail };
      })
    );
    const resBillCheck = await billCheckServices.findCheckByBillId(
      params.billid
    );
    const billChackImages = await billCheckServices.findCheckImageByBillCheckId(
      resBillCheck.billCheckId
    );
    setLoadingSave(false);
    setManagementData({
      ...managementData,
      dataBill: resBill,
      dataBillCheck: resBillCheck || null,
      loading: false,
      dataBillDetail: billDetails,
      dataBillCheckDetaillAllCount: resbBillDetiil.totalAll,
      dataBillCheckDetaillCompleteCount: resbBillDetiil.totalComplete,
      dataBillCheckDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
      dataBillCheckImage: billChackImages,
    });
  };

  const onChangeSwitch = async (event: boolean) => {
    setReloadInput(true);
    localStorage.setItem("value_switch_inprogress", event ? "1" : "0");
    await delay(500);
    setReloadInput(false);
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

    if (tabType !== "SCANNER") {
      setSearch(search);
      let resbBillDetiil;
      let billDetails;
      const skip = managementData.pagination
        ? (Number(managementData.pagination.current) - 1) *
          Number(managementData.pagination.pageSize)
        : 0;
      const take = managementData.pagination
        ? Number(managementData.pagination.pageSize)
        : 0;
      resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
        billId: params.billid,
        search: search,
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
              bcdId: detail.bcdId,
              proUnit: detail.proUnit,
              proNum: detail.proNum ? detail.proNum : "0",
              proId: detail.proId,
              proUuid: detail.proUuid,
              proPriceTotal: Number(detail.proPriceTotal),
              proPrice: Number(detail.proPrice),
              orderNum: Number(detail.orderNum),
            });
            return { ...detail };
          })
        );
        setBillDetailValues(defaultValues);
        setManagementData({
          ...managementData,
          dataBillDetail: billDetails,
          dataBillCheckDetaillAllCount: resbBillDetiil.totalAll,
          dataBillCheckDetaillCompleteCount: resbBillDetiil.totalComplete,
          dataBillCheckDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
        });
        setLoadingSave(false);
      } else {
        await playAudio("ไม่พบข้อมูล", useAxiosAuth);
        formSearch.setFieldValue("billDetailId", "");
        setManagementData({
          ...managementData,
          dataBillDetail: [],
          dataBillCheckDetaillAllCount: 0,
          dataBillCheckDetaillCompleteCount: 0,
        });
        setLoadingSave(false);
      }
    } else {
      setSearch(search);
      const resbBillDetiil = await billCheckServices.listScans({
        billId: params.billid,
        search: search,
        status: "INCOMPLETE",
      });
      if (resbBillDetiil.length > 0) {
        setListDataScanner(resbBillDetiil);
      } else {
        await playAudio("ไม่พบข้อมูล", useAxiosAuth);
        formSearch.setFieldValue("billDetailId", "");
        setListDataScanner([]);
      }
    }
  }

  async function changeTab(activeKey: string): Promise<void> {
    if (activeKey !== "SCANNER") {
      setLoadingSave(true);
      let status = undefined;
      if (activeKey === "COMPLETE") {
        status = "COMPLETE";
        setTabType("COMPLETE");
      } else if (activeKey === "INCOMPLETE") {
        status = "INCOMPLETE";
        setTabType("INCOMPLETE");
      } else if (activeKey === "SCANNER") {
        status = "SCANNER";
        setTabType("SCANNER");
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
      const resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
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
              bcdId: detail.bcdId,
              proUnit: detail.proUnit,
              proNum: detail.proNum ? detail.proNum : "0",
              proId: detail.proId,
              proUuid: detail.proUuid,
              proPriceTotal: Number(detail.proPriceTotal),
              proPrice: Number(detail.proPrice),
              orderNum: Number(detail.orderNum),
            });
            return { ...detail };
          })
        );
        setBillDetailValues(defaultValues);
        setManagementData({
          ...managementData,
          dataBillDetail: billDetails,
          dataBillCheckDetaillAllCount: resbBillDetiil.totalAll,
          dataBillCheckDetaillCompleteCount: resbBillDetiil.totalComplete,
          dataBillCheckDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
        });
        setLoadingSave(false);
      } else {
        setManagementData({
          ...managementData,
          dataBillDetail: [],
          dataBillCheckDetaillAllCount: 0,
          dataBillCheckDetaillCompleteCount: 0,
        });
        setLoadingSave(false);
      }
    } else {
      const resbBillDetiil = await billCheckServices.listScans({
        billId: params.billid,
        search: search,
        status: "INCOMPLETE",
      });
      setListDataScanner(resbBillDetiil);
      setTabType("SCANNER");
    }
  }

  async function submitBillCheck(): Promise<void> {
    await billServices.createBillLog({
      billId: params.billid,
      action: "UPDATE",
      cusId: managementData.dataBill?.cusId,
      storeName: managementData.dataBill?.storeName,
      detail: "บันทึกเช็คของ",
    });
    await billServices.updateBill(params.billid, {
      billCheckStatus: "COMPLETE",
    });
    await billCheckServices.updateBillCheck(params.billid, {
      status: "COMPLETE",
      completeAt: new Date(),
    });
    const storeName = managementData.dataBill?.storeName?.replace(
      /[^a-zA-Z0-9ก-ฮะ-์\s]/g,
      ""
    );
    if (storeName) {
      await playAudio(storeName, useAxiosAuth);
      await playAudio("เช็คของสำเร็จ", useAxiosAuth);
    }
    message.success(tr("ดำเนินการเช็คของสำเร็จ"));
    setManagementData({
      ...managementData,
      loading: true,
    });
    router.push("/page/bill-mobile");
  }

  function getProductUnit(productId: string) {
    return billServices.findProductUnit(productId);
  }

  async function onConfirmBillDetail(bcdId: string): Promise<void> {
    const data = billDetailValues.find((data) => data.bcdId === bcdId);
    const detail = managementData.dataBillDetail.find(
      (data) => data.bcdId === bcdId
    );
    if (data) {
      let newProPriceTotal = data.proPriceTotal || 0;
      const oldProPriceTotal = data.proPriceTotal || 0;

      const units = await getProductUnit(data.proId);
      const unit = units.find((unit) => unit.unitName === data.proUnit);
      const dataBillLogAction = {
        type: "เช็คบิล",
        billId: params.billid,
        orderNum: data.orderNum ? +data.orderNum : 0,
        proId: data.proId,
      } as BillLogActionCreateManyInput;
      billLogActionServices.create(dataBillLogAction);
      if (unit) {
        if (data?.proPrice) {
          const calProPriceTotal = data?.proPrice
            ? (data.proPrice / unit.unitNumPrice) * Number(data.proNum)
            : oldProPriceTotal;
          newProPriceTotal = Math.round(calProPriceTotal * 100) / 100;
        } else {
          message.error(tr("ผลรวมผิดพลาด ,กรุณากดยืนยันอีกรอบ (1)"));
          newProPriceTotal = oldProPriceTotal;
        }
      } else {
        message.error(tr("ผลรวมผิดพลาด ,กรุณากดยืนยันอีกรอบ (2)"));
        newProPriceTotal = oldProPriceTotal;
      }
      // const totalPrice = billDetailValues.reduce(
      //   (accumulator, cerent) => accumulator + Number(cerent.proPriceTotal),
      //   0
      // );
      //คำนวณ Bill Total
      const totalPrice =
        Number(managementData.dataBill?.totalPrice || 0) -
        oldProPriceTotal +
        newProPriceTotal;
      // play audio

      setLoadingSave(true);
      await billServices
        .updateBill(params.billid, {
          totalPrice: totalPrice,
        })
        .then(() => {
          message.success(tr("อัพเดทข้อมูลสำเร็จ"));
        })
        .catch((err) => message.error(tr("ผิดพลาด")));
      await billCheckServices
        .updateBillCheckDetailMobile(data.bcdId, {
          proNum: data.proNum,
          proUnit: data.proUnit,
          proPriceTotal: String(newProPriceTotal),
          status: "COMPLETE",
        })
        .then(async () => {
          const resBillWithdraw =
            await billServices.findBillWithdrawDetailByBillIdAndProId(
              params.billid,
              data.proId,
              data.proUuid
            );
          if (resBillWithdraw) {
            await billServices.updateBillWithdrawDetailMobile(
              resBillWithdraw.bwddId,
              {
                proNum: data.proNum,
                proUnit: data.proUnit,
                proPriceTotal: String(Number(newProPriceTotal)),
              }
            );
          }
          const playUnit =
            detail && detail.billUnitDetail
              ? detail.billUnitDetail
                  .map((unitDetail) =>
                    Number(unitDetail.num) > 0
                      ? `${unitDetail.num} ${unitDetail.unit} `
                      : ""
                  )
                  .join(" ")
              : "";
          await playAudio(playUnit, useAxiosAuth);
          message.success(tr("อัพเดทข้อมูลสำเร็จ"));
          changeTab(tabType);
        })
        .catch((err) => message.error(tr("ผิดพลาด")));

      formSearch.setFieldValue("billDetailId", "");
      inputRef.current?.focus();
      setManagementData({
        ...managementData,
        loading: true,
      });
      setLoadingSave(false);
    }
  }

  async function handleSaveImage(fileList: UploadFile[]) {
    const billCheckId = managementData.dataBillCheck?.billCheckId;
    if (billCheckId) {
      fileList.map(async (file, index) => {
        // console.log("Processing file:", file);
        if (file.originFileObj instanceof File) {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          try {
            await billCheckServices.uploadBillCheckImage(billCheckId, formData);
            // console.log("Upload successful");
          } catch (error) {
            console.error("Upload failed:", error);
          }
          setManagementData({
            ...managementData,
            loading: true,
          });
        } else {
          console.error("Invalid file detected:", file);
        }
      });
    }
  }

  function handdleDeleteImage(bciId: string): void {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ยืนยันการลบ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        const resDel = await billCheckServices.deleteBillCheckImageByBciId(
          bciId
        );
        if (resDel) {
          message.success(tr("สำเร็จ"));
          setManagementData({
            ...managementData,
            loading: true,
          });
        }
      },
      onCancel() {},
    });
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
        loading: true,
        pagination: undefined,
      });
    }
  };
  return (
    <Spin spinning={managementData.loading || firstLoading} size="large">
      <Card styles={{ body: { padding: 1 } }}>
        <div className="sticky top-0 bg-white z-10">
          <div className="w-full flex justify-center">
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
            confrimSearch={confrimSearch}
            searchInputProps={searchInputProps}
            reloadInput={reloadInput}
            inputRef={inputRef}
            formSearch={formSearch}
          />
          <div className="grid sm:grid-cols-6 md:grid-cols-6 gap-1">
            <div className=" sm:col-span-2 md:col-span-6">
              <Spin spinning={loadingSave} size="small">
                <Tabs
                  tabBarStyle={{ margin: 0 }}
                  // className="flex-1 min-w-[200px]"
                  tabBarExtraContent={
                    <>
                      <div className="sm:col-span-1 md:col-span-1 ">{tr("รวม")}{" "}
                        {formatNumberWithCommas(
                          managementData.dataBill?.totalPrice
                        )}{" "}{tr("บาท")}</div>
                      <div className="sm:col-span-1 md:col-span-1  flex justify-end">
                        <Switch
                          defaultChecked={
                            Number(
                              localStorage.getItem("value_switch_inprogress")
                            )
                              ? true
                              : false
                          }
                          onChange={onChangeSwitch}
                          checkedChildren={tr("เปิด")}
                          unCheckedChildren={tr("ปิด")}
                        />
                        <Button
                          type="primary"
                          size="small"
                          onClick={submitBillCheck}
                        >{tr("บันทึก")}</Button>
                      </div>
                    </>
                  }
                  activeKey={tabType}
                  onChange={changeTab}
                  items={[
                    {
                      key: "TOTAL",
                      label: (
                        <div className="text-blue-600">{`Total ${managementData.dataBillCheckDetaillAllCount}`}</div>
                      ),
                      children: (
                        <div>
                          <Spin spinning={loadingSave}>
                            <BillDetailList
                              managementData={managementData}
                              onChangePagination={onChangePagination}
                              setBillDetailValues={(value) =>
                                setBillDetailValues([...value])
                              }
                              billDetailValues={billDetailValues}
                              onConfirmBillDetail={onConfirmBillDetail}
                              onChangePage={onChangePage}
                              tabType={tabType}
                              pageType={pageType}
                              setPageType={setPageType}
                            />
                          </Spin>
                        </div>
                      ),
                    },
                    {
                      key: "COMPLETE",
                      label: (
                        <div className="text-green-700">{`Complete ${managementData.dataBillCheckDetaillCompleteCount}`}</div>
                      ),
                      children: (
                        <div>
                          <Spin spinning={loadingSave}>
                            <BillDetailList
                              managementData={managementData}
                              onChangePagination={onChangePagination}
                              setBillDetailValues={(value) =>
                                setBillDetailValues([...value])
                              }
                              billDetailValues={billDetailValues}
                              onConfirmBillDetail={onConfirmBillDetail}
                              onChangePage={onChangePage}
                              tabType={tabType}
                              pageType={pageType}
                              setPageType={setPageType}
                            />
                          </Spin>
                        </div>
                      ),
                    },
                    {
                      key: "INCOMPLETE",
                      label: (
                        <div className="text-red-600">{`Not Complete ${managementData.dataBillCheckDetaillIncompleteCount}`}</div>
                      ),
                      children: (
                        <div>
                          <Spin spinning={loadingSave}>
                            <BillDetailList
                              managementData={managementData}
                              onChangePagination={onChangePagination}
                              setBillDetailValues={(value) =>
                                setBillDetailValues([...value])
                              }
                              billDetailValues={billDetailValues}
                              onConfirmBillDetail={onConfirmBillDetail}
                              onChangePage={onChangePage}
                              tabType={tabType}
                              pageType={pageType}
                              setPageType={setPageType}
                            />
                          </Spin>
                        </div>
                      ),
                    },
                    {
                      key: "SCANNER",
                      label: <div className="text-yellow-600">{`Scanner`}</div>,
                      children: (
                        <PageScanner
                          listDataScanner={listDataScanner}
                          setListDataScanner={(value) =>
                            setListDataScanner([...value])
                          }
                          billId={params.billid}
                          formSearch={formSearch}
                          inputRef={inputRef}
                          setSearch={setSearch}
                        />
                      ),
                    },
                  ]}
                />
              </Spin>
            </div>
          </div>
        </div>
      </Card>
      <Card title={tr("รูปภาพการเช็คของ")}>
        <BillDetailImageForm
          handleSaveImage={handleSaveImage}
          images={managementData.dataBillCheckImage}
          handdleDeleteImage={handdleDeleteImage}
        />
      </Card>
      {contextHolder}
    </Spin>
  );
}
