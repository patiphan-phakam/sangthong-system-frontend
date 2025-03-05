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
  UploadFile,
  Switch,
  InputRef,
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
import { BillDetailImageForm } from "./components/ิิbill-detail-image-form";
import { ExclamationCircleFilled } from "@ant-design/icons";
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
  const [formSearch] = useForm();
  const inputRef = useRef<InputRef>(null);
  const [billDetailValues, setBillDetailValues] = useState<
    TBillDetailFormData[]
  >([]);
  const [tabType, setTabType] = useState<"COMPLETE" | "INCOMPLETE" | "TOTAL">(
    "TOTAL"
  );
  const [reloadInput, setReloadInput] = useState<boolean>(false);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [managementData, setManagementData] =
    useState<TmanagementDataBillCheck>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 100,
      },
      params: { billId: params.billid },
      loading: true,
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
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const delay = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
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
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เบิคบิล",
      });
    }
    const resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType !== "TOTAL" ? tabType : undefined,
    });
    const defaultValues: TBillDetailFormData[] = [];
    const billDetails = await Promise.all(
      resbBillDetiil.data.map(async (detail) => {
        defaultValues.push({
          bcdId: detail.bcdId,
          proUnit: detail.proUnit,
          proNum: detail.proNum ? detail.proNum : "0",
        });
        const units = await getProductUnit(detail.proId);
        setBillDetailValues(defaultValues);

        return { ...detail, units: units };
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
    setSearch(search);
    let resbBillDetiil;
    let billDetails;
    resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
      billId: params.billid,
      search: search,
      status: tabType !== "TOTAL" ? tabType : undefined,
    });
    if (resbBillDetiil.totalAll) {
      const defaultValues: TBillDetailFormData[] = [];
      billDetails = await Promise.all(
        resbBillDetiil.data.map(async (detail) => {
          defaultValues.push({
            bcdId: detail.bcdId,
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
        dataBillCheckDetaillAllCount: resbBillDetiil.totalAll,
        dataBillCheckDetaillCompleteCount: resbBillDetiil.totalComplete,
        dataBillCheckDetaillIncompleteCount: resbBillDetiil.totalIncomplete,
      });
      setLoadingSave(false);
    } else {
      const resAudio = await billServices.voiceText(`ไม่พบข้อมูล`);
      const audioUrl = URL.createObjectURL(resAudio);
      const audio = new Audio(audioUrl);
      audio.play();
      setManagementData({
        ...managementData,
        dataBillDetail: [],
        dataBillCheckDetaillAllCount: 0,
        dataBillCheckDetaillCompleteCount: 0,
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

    const resbBillDetiil = await billCheckServices.findBillCheckDetailMobile({
      billId: params.billid,
      search: search,
      status: status,
    });
    if (resbBillDetiil) {
      const defaultValues: TBillDetailFormData[] = [];
      const billDetails = await Promise.all(
        resbBillDetiil.data.map(async (detail) => {
          defaultValues.push({
            bcdId: detail.bcdId,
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
  }

  async function submitBillCheck(): Promise<void> {
    await billServices.createBillLog({
      billId: params.billid,
      action: "UPDATE",
      cusId: managementData.dataBill?.cusId,
      storeName: managementData.dataBill?.storeName,
      detail: "บันทึกบิล",
    });
    await billServices.updateBill(params.billid, {
      billCheckStatus: "COMPLETE",
    });
    await billCheckServices.updateBillCheck(params.billid, {
      status: "COMPLETE",
      completeAt: new Date(),
    });
    const textAudio = `${managementData.dataBill?.storeName.replace(
      /[^a-zA-Z0-9ก-ฮะ-์\s]/g,
      ""
    )} แพ็กของสำเร็จ`;
    const resAudio = await billServices.voiceText(textAudio);
    const audioUrl = URL.createObjectURL(resAudio);
    const audio = new Audio(audioUrl);
    audio.play();
    message.success("ดำเนินการแพ็กของสำเร็จ");
    setManagementData({
      ...managementData,
      loading: true,
    });
    router.push("/page/bill-mobile");
  }

  function getProductUnit(productId: string) {
    return billServices.findProductUnit(productId);
  }

  async function onConfirmBillDetail(indexRow: number): Promise<void> {
    const data = billDetailValues[indexRow];
    if (data) {
      const totalPrice = billDetailValues.reduce(
        (accumulator, cerent) =>
          accumulator + Number(cerent.proNum) * Number(cerent.proPrice),
        0
      );
      // play audio
      const resAudio = await billServices.voiceText(
        `${data.proNum} ${data.proUnit}`
      );
      const audioUrl = URL.createObjectURL(resAudio);
      const audio = new Audio(audioUrl);
      audio.play();

      setLoadingSave(true);
      await billServices
        .updateBill(params.billid, {
          totalPrice: totalPrice,
        })
        .then(() => {
          message.success("อัพเดทข้อมูลสำเร็จ");
        })
        .catch((err) => message.error("ผิดพลาด"));
      await billCheckServices
        .updateBillCheckDetailMobile(data.bcdId, {
          proNum: data.proNum,
          proUnit: data.proUnit,
          proPriceTotal: String(Number(data.proPrice) * Number(data.proNum)),
          status: "COMPLETE",
        })
        .then(async () => {
          const resBillWithdraw =
            await billServices.findBillWithdrawDetailMobile({
              billId: params.billid,
              search: data.proId,
              status: undefined,
            });
          if (resBillWithdraw && resBillWithdraw.data.length > 0) {
            await billServices.updateBillWithdrawDetailMobile(
              resBillWithdraw.data[0].bwddId,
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
        console.log("Processing file:", file);
        if (file.originFileObj instanceof File) {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          try {
            await billCheckServices.uploadBillCheckImage(billCheckId, formData);
            console.log("Upload successful");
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
      title: "แน่ใจแล้วใช่ไหม ?",
      icon: <ExclamationCircleFilled />,
      content: "ยืนยันการลบ",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      async onOk() {
        const resDel = await billCheckServices.deleteBillCheckImageByBciId(
          bciId
        );
        if (resDel) {
          message.success("สำเร็จ");
          setManagementData({
            ...managementData,
            loading: true,
          });
        }
      },
      onCancel() {},
    });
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
              {managementData.dataBill?.billId || ""} /{" "}
              {managementData.dataBill?.cusIdMembersoft || ""} :{" "}
              {managementData.dataBill?.storeName || ""}
            </div>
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
          <div className="grid sm:grid-cols-2 md:grid-cols-6 gap-1">
            <div className=" sm:col-span-2 md:col-span-4">
              <Spin spinning={loadingSave} size="small">
                <Tabs
                  tabBarStyle={{ margin: 0 }}
                  // className="flex-1 min-w-[200px]"
                  activeKey={tabType}
                  onChange={changeTab}
                  items={[
                    {
                      key: "TOTAL",
                      label: (
                        <div className="text-blue-600">{`Total ${managementData.dataBillCheckDetaillAllCount}`}</div>
                      ),
                    },
                    {
                      key: "COMPLETE",
                      label: (
                        <div className="text-green-700">{`Complete ${managementData.dataBillCheckDetaillCompleteCount}`}</div>
                      ),
                    },
                    {
                      key: "INCOMPLETE",
                      label: (
                        <div className="text-red-600">{`Not Complete ${managementData.dataBillCheckDetaillIncompleteCount}`}</div>
                      ),
                    },
                  ]}
                />
              </Spin>
            </div>
            <div className="sm:col-span-1 md:col-span-1 ">
              รวม {formatNumberWithCommas(total)} บาท
            </div>
            <div className="sm:col-span-1 md:col-span-1  flex justify-end">
              <Switch
                defaultChecked={
                  Number(localStorage.getItem("value_switch_inprogress"))
                    ? true
                    : false
                }
                onChange={onChangeSwitch}
                checkedChildren="เปิด"
                unCheckedChildren="ปิด"
              />
              <Button type="primary" size="small" onClick={submitBillCheck}>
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
            />
          </Spin>
        </div>
      </Card>
      <Card title="รูปภาพการเช็คของ">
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
