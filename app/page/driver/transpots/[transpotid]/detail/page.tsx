"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Button, Card, message, Modal, Spin, Tag, UploadFile } from "antd";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DriverServices from "../services/index.service";
import { TDriver, TDriverDetail, TDriverDetailForm } from "../../../common";
import DriverDetailTable from "./components/driver-detail-table";
import DriverDetailForm from "./components/driver-detail-form";
import type {
  RcFile,
  UploadRequestOption as RcCustomRequestOptions,
} from "rc-upload/lib/interface";
import { TdataBillCheckImages } from "@/app/page/bill-mobile/[billid]/check/common/bill-check";
import { TdataBillPackImages } from "@/app/page/bill/[billid]/pack/common/bill-pack";
import BillCheckServices from "@/app/page/bill-mobile/[billid]/check/services/bill-check.service";
import BillPackServices from "@/app/page/bill-mobile/[billid]/pack/services/bill-pack.service";
import DriverDetailCheckackImage from "./components/driver-detail-chackpack-image";
import { ExclamationCircleFilled, LeftCircleOutlined } from "@ant-design/icons";
import DriverSignature from "./components/driver-signature";
import { useSession } from "next-auth/react";
import DriverDetailList from "./components/driver-detail-list";

export default function CheckTranspot() {
  const { data: session } = useSession();
  const params = useParams<{
    transpotid: string;
  }>();
  const router = useRouter();
  const trId = params.transpotid;
  const useAxiosAuth = UseAxiosAuth();
  const driverServices = DriverServices(useAxiosAuth);
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const bilPackServices = BillPackServices(useAxiosAuth);
  const [driver, setDriver] = useState<TDriver | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingShow, setLoadingShow] = useState<boolean>(false);
  const [driverDetails, setDriverDetails] = useState<TDriverDetail[]>([]);
  const [actionDriverDetail, setActionDriverDetail] = useState<
    TDriverDetail | undefined
  >();
  const [messageApi, contextHolder] = message.useMessage();

  const [billImageList, setBillImageList] = useState<
    | {
        type: "check" | "pack";
        data: TdataBillCheckImages[] | TdataBillPackImages[];
      }
    | undefined
  >(undefined);
  const [signatureShow, setSignatureShow] = useState<
    { driverDetailId: string; image?: string } | undefined
  >();
  useEffect(() => {
    fetchDriver();
  }, []);
  const fetchDriver = async () => {
    const driver = await driverServices.findByTrid(trId);
    setDriver(driver);
  };
  useEffect(() => {
    if (loading) {
      fetchData();
    }
  }, [loading]);
  const fetchData = async () => {
    const dataList = await driverServices.driverDetailFindByTrid(trId);
    if (dataList) {
      setDriverDetails(dataList);
    } else {
      setDriverDetails([]);
    }
    setLoading(false);
  };
  const fetchActionDriverDetail = async () => {
    if (actionDriverDetail) {
      const detail = await driverServices.driverDetailFindByDriverDetailId(
        actionDriverDetail.driverDetailId
      );
      setActionDriverDetail(detail);
      setLoading(true);
    }
  };

  function onActionDriverDetaill(driverDetail: TDriverDetail): void {
    setActionDriverDetail(driverDetail);
    setSignatureShow({
      driverDetailId: driverDetail.driverDetailId,
      image: driverDetail.signatureImage,
    });
  }

  async function onSaveDriverDetail(
    driverDetailId: string,
    data: TDriverDetailForm
  ): Promise<void> {
    const form = {
      paymentType: data.paymentType,
      paymentPrice: data.paymentPrice,
      payment: data.payment,
      return: data.returnSelect
        ? [...data.returnSelect, data.return || ""].join(",")
        : "",
      status: "COMPLETE",
      userId: session?.user.userId || "",
      userName: session?.user.username || "",
    };

    const res = await driverServices.driverDetailUpdate(driverDetailId, form);
    if (res) {
      const log = {
        driId: driver?.driverId,
        action: "บันทึกเก็บเงิน",
        storeName: actionDriverDetail?.storeName,
        detail: `จำนวนเงินที่ชำระ :เงินสด ${data.payment?.cash},เช็ค ${data.payment?.check},โอน ${data.payment?.transfer}, เครดิต ${data.payment?.credit} ,คืนของ :${data.return}`,
        userId: session?.user.userId,
        username: session?.user.username,
        driverDetailId: driverDetailId,
      };
      await driverServices.createLog(log);
      const detail = await driverServices.driverDetailFindByDriverDetailId(
        res.driverDetailId
      );
      setActionDriverDetail(detail);
      setLoading(true);
      message.success(tr("สำเร็จ"));
    }
  }
  async function onSaveDriverDetailBillImages(options: RcCustomRequestOptions) {
    const { file, onSuccess, onError } = options;
    setLoadingShow(true);
    try {
      if (actionDriverDetail) {
        let formData: any = new FormData();
        formData.append("file", file as RcFile);
        // formData.append("billId", actionDriverDetail.billId);
        const res = await driverServices.uploadDriverDetailBillImage(
          actionDriverDetail.driverDetailId,
          formData
        );
        if (res) {
          messageApi.open({
            type: "success",
            content: tr("สำเร็จ"),
          });
          const detail = await driverServices.driverDetailFindByDriverDetailId(
            actionDriverDetail.driverDetailId
          );
          setActionDriverDetail(detail);
          setLoading(true);
        } else {
          messageApi.error({
            type: "error",
            content: tr("ลงรูปไม่ได้"),
          });
        }
      }

      onSuccess?.("ok");
    } catch (err) {
      onError?.(err as Error);
    }
    setLoadingShow(false);
  }
  async function onSaveDriverDetailPaymentImages(
    options: RcCustomRequestOptions
  ) {
    setLoadingShow(true);
    const { file, onSuccess, onError } = options;
    try {
      if (actionDriverDetail) {
        let formData: any = new FormData();
        formData.append("file", file as RcFile);
        // formData.append("billId", actionDriverDetail.billId);
        const res = await driverServices.uploadDriverDetailPaymentImage(
          actionDriverDetail.driverDetailId,
          formData
        );
        if (res) {
          messageApi.open({
            type: "success",
            content: tr("สำเร็จ"),
          });
          const detail = await driverServices.driverDetailFindByDriverDetailId(
            actionDriverDetail.driverDetailId
          );
          setActionDriverDetail(detail);
          setLoading(true);
        } else {
          messageApi.error({
            type: "error",
            content: tr("ลงรูปไม่ได้"),
          });
        }
      }

      onSuccess?.("ok");
    } catch (err) {
      onError?.(err as Error);
    }
    setLoadingShow(false);
  }
  async function onSaveDriverDetailReturnImages(
    options: RcCustomRequestOptions
  ) {
    setLoadingShow(true);
    const { file, onSuccess, onError } = options;
    try {
      if (actionDriverDetail) {
        let formData: any = new FormData();
        formData.append("file", file as RcFile);
        // formData.append("billId", actionDriverDetail.billId);
        const res = await driverServices.uploadDriverDetailReturnImage(
          actionDriverDetail.driverDetailId,
          formData
        );
        if (res) {
          messageApi.open({
            type: "success",
            content: tr("สำเร็จ"),
          });
          const detail = await driverServices.driverDetailFindByDriverDetailId(
            actionDriverDetail.driverDetailId
          );
          setActionDriverDetail(detail);
          setLoading(true);
        } else {
          messageApi.error({
            type: "error",
            content: tr("ลงรูปไม่ได้"),
          });
        }
      }

      onSuccess?.("ok");
    } catch (err) {
      onError?.(err as Error);
    }
    setLoadingShow(false);
  }

  function onDeleteDriverImage(
    id: string,
    type: "return" | "bill" | "payment"
  ): void {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("ยืนยันการลบ"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        if (type === "bill") {
          const res = await driverServices.deleteDriverDetailBillImage(id);
          if (res) {
            fetchActionDriverDetail();
          }
        } else if (type === "payment") {
          const res = await driverServices.deleteDriverDetailPaymentImage(id);
          if (res) {
            fetchActionDriverDetail();
          }
        } else if (type === "return") {
          const res = await driverServices.deleteDriverDetailReturnImage(id);
          if (res) {
            fetchActionDriverDetail();
          }
        }
      },
      onCancel() {},
    });
  }
  async function onShowModalImage(
    frameId: string,
    cusIdMemberSoft: string,
    type: "pack" | "check"
  ): Promise<void> {
    if (type === "check") {
      // const billCheck = await billCheckServices.findCheckByBillId(billId);
      const images = await billCheckServices.findCheckImageFormDriverDetail(
        frameId,
        cusIdMemberSoft
      );
      setBillImageList({ type: "check", data: images });
    } else {
      const billPack = await bilPackServices.findPackByBillId(cusIdMemberSoft);
      const images = await bilPackServices.findPackImageFormDriverDetail(
        frameId,
        cusIdMemberSoft
      );
      setBillImageList({ type: "pack", data: images });
    }
  }

  async function onUpdateSignature(
    driverDetailId: string,
    image: RcFile
  ): Promise<void> {
    let formData: any = new FormData();
    formData.append("file", image as RcFile);
    const res = await driverServices.uploadDriverDetailBillSignature(
      driverDetailId,
      formData
    );
    if (res) {
      const log = {
        driId: driver?.driverId,
        action: "เซ็นต์ชื่อ",
        storeName: actionDriverDetail?.storeName,
        detail: ``,
        userId: session?.user.userId,
        username: session?.user.username,
        driverDetailId: driverDetailId,
      };
      await driverServices.createLog(log);
      setSignatureShow({
        driverDetailId: res.driverDetailId,
        image: res.signatureImage,
      });
      setLoading(true);
    }
  }

  return (
    <Spin spinning={loading || loadingShow}>
      {contextHolder}
      {/* <Card styles={{ body: { padding: 1 } }} className="w-full"> */}
      {/* <div>{params.transpotid}</div> */}
      <Button
        // type="primary"
        className=" text-xl my-2 p-4 text-gray-600"
        onClick={() => router.push(`/page/driver/transpots/${trId}/`)}
      >
        <LeftCircleOutlined />{tr("ย้อนกลับ")}</Button>
      {/* <DriverDetailTable
          trId={trId}
          driverDetails={driverDetails}
          onActionDriverDetaill={onActionDriverDetaill}
          onShowModalImage={onShowModalImage}
          onShowSignature={onShowSignature}
        /> */}
      <DriverDetailList
        trId={trId}
        driverDetails={driverDetails}
        onActionDriverDetaill={onActionDriverDetaill}
        onShowModalImage={onShowModalImage}
        // onShowSignature={onShowSignature}
      />
      {/* </Card> */}
      {actionDriverDetail && (
        <Modal
          loading={loadingShow}
          width={"100%"}
          footer={false}
          open={actionDriverDetail ? true : false}
          title={
            <div>
              {actionDriverDetail?.storeName}{" "}
              {actionDriverDetail.status === "COMPLETE" && (
                <Tag color="green">COMPLETE</Tag>
              )}
            </div>
          }
          onCancel={() => setActionDriverDetail(undefined)}
        >
          <DriverDetailForm
            actionDriverDetail={actionDriverDetail}
            onSaveDriverDetail={onSaveDriverDetail}
            onSaveDriverDetailBillImages={onSaveDriverDetailBillImages}
            onSaveDriverDetailPaymentImages={onSaveDriverDetailPaymentImages}
            onSaveDriverDetailReturnImages={onSaveDriverDetailReturnImages}
            onDeleteDriverImage={onDeleteDriverImage}
          />
          {signatureShow && (
            <DriverSignature
              signatureShow={signatureShow}
              onUpdateSignature={onUpdateSignature}
            />
          )}
        </Modal>
      )}
      {billImageList && (
        <Modal
          width={"100%"}
          footer={false}
          open={billImageList ? true : false}
          title={
            <div>
              {billImageList.type === "check"
                ? tr("รูปภาพเช็คของ")
                : tr("รูปภาพแพ็คของ")}
            </div>
          }
          onCancel={() => setBillImageList(undefined)}
        >
          <DriverDetailCheckackImage
            type={billImageList.type}
            billImageList={billImageList.data}
          />
        </Modal>
      )}
      {/* {signatureShow && (
        <Modal
          footer={false}
          open={signatureShow ? true : false}
          title={<div>{"ลายเซ็นต์"}</div>}
          onCancel={() => setSignatureShow(undefined)}
          width={"100%"}
        >
          
        </Modal>
      )} */}
    </Spin>
  );
}
