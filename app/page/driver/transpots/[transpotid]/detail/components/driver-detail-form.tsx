import { tr } from "@/app/lib/pif/i18n";
import { TDriverDetail, TDriverDetailForm } from "@/app/page/driver/common";
import { formatNumberWithCommas } from "@/utils";
// import Signature, { SignatureRef } from "@uiw/react-signature";
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Table,
  TableColumnsType,
  Upload,
  Image,
  Divider,
} from "antd";
import TextArea from "antd/es/input/TextArea";
import React, { useEffect, useRef } from "react";
import type {
  RcFile,
  UploadRequestOption as RcCustomRequestOptions,
} from "rc-upload/lib/interface";
import { useForm } from "antd/es/form/Form";
import imageCompression from "browser-image-compression";

const blankImage =
  "data:image/png;base64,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";

interface props {
  actionDriverDetail: TDriverDetail;
  onSaveDriverDetail: (
    driverDetailId: string,
    value: TDriverDetailForm
  ) => void;
  onSaveDriverDetailBillImages: (options: RcCustomRequestOptions) => void;
  onSaveDriverDetailPaymentImages: (options: RcCustomRequestOptions) => void;
  onSaveDriverDetailReturnImages: (options: RcCustomRequestOptions) => void;
  onDeleteDriverImage: (
    id: string,
    type: "bill" | "payment" | "return"
  ) => void;
}
const DriverDetailForm: React.FC<props> = ({
  actionDriverDetail,
  onSaveDriverDetail,
  onSaveDriverDetailBillImages,
  onSaveDriverDetailPaymentImages,
  onSaveDriverDetailReturnImages,
  onDeleteDriverImage,
}): React.ReactElement => {
  const returnTypes = [
    tr("ไม่ได้สั่ง"),
    tr("หมดอายุ"),
    tr("ชำรุด"),
    tr("สั่งผิด"),
    tr("ของเกิน"),
    tr("ของผิด"),
    tr("อายุสั้น"),
  ];
  // const refSignature = useRef<SignatureRef>(null);
  // const handdleClearSignature = (e: any) => {
  //   refSignature.current && refSignature.current?.clear();
  // };
  const [addForm] = useForm();

  // const handleCustomRequest = async (options: RcCustomRequestOptions) => {
  //   const { file, onSuccess, onError } = options;
  //   try {
  //     onSuccess?.("ok");
  //   } catch (err) {
  //     onError?.(err as Error);
  //   }
  // };

  const handleCompressedUpload = async (
    options: RcCustomRequestOptions,
    uploadHandler: (options: RcCustomRequestOptions) => void
  ) => {
    const { file, onSuccess, onError } = options;
    try {
      const compressedFile = await imageCompression(file as File, {
        // maxSizeMB: 0.5, // ขนาดไม่เกิน 0.5 MB
        // maxWidthOrHeight: 1024, // ขนาดภาพไม่เกิน 1024px
        maxSizeMB: 0.1,
        maxWidthOrHeight: 1024,
        useWebWorker: true,
      });

      // สร้าง request ใหม่โดยใช้ไฟล์ที่บีบอัดแล้ว
      const newOptions = {
        ...options,
        file: compressedFile,
      };
      uploadHandler(newOptions);
    } catch (err) {
      onError?.(err as Error);
    }
  };

  useEffect(() => {
    const returns = actionDriverDetail.return?.split(",");
    const returnSelect = returns
      ? returns?.filter((data) => returnTypes.includes(data))
      : undefined;
    const returnVal = returns?.filter((data) => !returnTypes.includes(data));
    addForm.setFieldsValue({
      paymentPrice: actionDriverDetail.paymentPrice,
      return: returnVal?.join(",") || "",
      returnSelect: returnSelect,
      paymentType: actionDriverDetail.paymentType,
      payment: actionDriverDetail.payment,
    });
  }, []);

  return (
    <div>
      <Form
        form={addForm}
        onFinish={(value) =>
          onSaveDriverDetail(actionDriverDetail.driverDetailId, value)
        }
        // wrapperCol={{ sm: 0, md: 20 }}
        labelCol={{ sm: 24, md: 5 }}
      >
        {/* <Form.Item label={"รหัสบิล"}>{actionDriverDetail}</Form.Item> */}
        <Form.Item label={tr("ราคารวม")}>
          {actionDriverDetail.billPrice
            ? formatNumberWithCommas(Number(actionDriverDetail.billPrice))
            : ""}
        </Form.Item>
        {/* <Form.Item label={"จำนวนเงินที่ชำระ"} name={"paymentPrice"}>
          <InputNumber className=" w-full" />
        </Form.Item> */}

        {/* <Form.Item label={"เลือกการชำระ"} name={"paymentType"}>
          <Select
            options={[
              { value: "เงินสด" },
              { value: "เช็ค" },
              { value: "โอน" },
              { value: "เครดิต" },
            ]}
          />
        </Form.Item> */}
        <div className=" font-bold">{tr("จำนวนเงินที่ชำระ")}</div>
        <Form.Item label={tr("เงินสด")} name={["payment", "cash"]}>
          <InputNumber
            className=" w-full"
            placeholder={tr("จำนวนเงิน")}
            min={0}
            precision={2}
            formatter={(value) =>
              `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
            }
            parser={(value: string | undefined) =>
              value?.replace(/\$\s?|(,*)/g, "") as unknown as number
            }
          />
        </Form.Item>
        <Form.Item label={tr("เช็ค")} name={["payment", "check"]}>
          <InputNumber
            className=" w-full"
            placeholder={tr("จำนวนเงิน")}
            min={0}
            precision={2}
            formatter={(value) =>
              `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
            }
            parser={(value: string | undefined) =>
              value?.replace(/\$\s?|(,*)/g, "") as unknown as number
            }
          />
        </Form.Item>
        <Form.Item label={tr("โอน")} name={["payment", "transfer"]}>
          <InputNumber
            className=" w-full"
            placeholder={tr("จำนวนเงิน")}
            precision={2}
            min={0}
            formatter={(value) =>
              `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
            }
            parser={(value: string | undefined) =>
              value?.replace(/\$\s?|(,*)/g, "") as unknown as number
            }
          />
        </Form.Item>
        <Form.Item label={tr("เครดิต")} name={["payment", "credit"]}>
          <InputNumber
            className=" w-full"
            placeholder={tr("จำนวนเงิน")}
            min={0}
            precision={2}
            formatter={(value) =>
              `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
            }
            parser={(value: string | undefined) =>
              value?.replace(/\$\s?|(,*)/g, "") as unknown as number
            }
          />
        </Form.Item>
        <Form.Item label={tr("กรอกคืนของ")} name={"returnSelect"}>
          <Select
            mode="multiple"
            options={returnTypes.map((data) => ({
              value: data,
            }))}
          />
        </Form.Item>
        <Form.Item label={tr("กรอกคืนของ อื่นๆ")} name={"return"}>
          <TextArea style={{ width: "100%" }} placeholder={tr("ข้อมูลการคืนของ")} />
        </Form.Item>

        <div className=" text-right">
          <Button htmlType="submit" type="primary">{tr("บันทึก")}</Button>
        </div>
      </Form>
      <Divider />
      <div className=" mt-5">
        <div className=" flex  justify-between">
          <div className=" text-lg font-bold">{tr("รูปส่งของ")}</div>
          <div className=" flex gap-2">
            <Upload
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailBillImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("เลือกรูป")}</Button>
            </Upload>

            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailBillImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("ถ่ายรูป")}</Button>
            </Upload>
            {/* <Upload
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailBillImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">เลือกรูป</Button>
            </Upload>
            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailBillImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">ถ่ายรูป</Button>
            </Upload> */}
          </div>
        </div>
        <div className=" flex gap-2 my-2">
          {actionDriverDetail.driverDetailBillImage &&
            actionDriverDetail.driverDetailBillImage.map((img: any) => (
              <div key={img.image}>
                <div className=" h-25 text-center space-y-2">
                  <div>
                    <Image
                      style={{ height: 80 }}
                      src={
                        img.image
                          ? `${process.env.BACKEND_URL}/api/public/driver-detail/bill/${img.image}`
                          : "error"
                      }
                      fallback={blankImage}
                    />
                  </div>
                  <Button
                    type="primary"
                    danger
                    onClick={() => onDeleteDriverImage(img.ddbiId, "bill")}
                  >{tr("ลบ")}</Button>
                </div>
              </div>
            ))}
        </div>
      </div>
      <div className=" mt-5">
        <div className=" flex  justify-between">
          <div className=" text-lg font-bold">{tr("รูปรับเงิน")}</div>{" "}
          <div className=" flex gap-2">
            <Upload
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailPaymentImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("เลือกรูป")}</Button>
            </Upload>

            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailPaymentImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("ถ่ายรูป")}</Button>
            </Upload>
            {/* <Upload
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailPaymentImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">เลือกรูป</Button>
            </Upload>
            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailPaymentImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">ถ่ายรูป</Button>
            </Upload> */}
          </div>
        </div>
        <div className=" flex gap-2 my-2">
          {actionDriverDetail.driverDetailPaymentImage &&
            actionDriverDetail.driverDetailPaymentImage.map((img: any) => (
              <div key={img.image}>
                <div className="  h-25 text-center space-y-2">
                  <div>
                    <Image
                      style={{ height: 80 }}
                      src={
                        img.image
                          ? `${process.env.BACKEND_URL}/api/public/driver-detail/payment/${img.image}`
                          : "error"
                      }
                      fallback={blankImage}
                    />
                  </div>
                  <Button
                    type="primary"
                    danger
                    onClick={() => onDeleteDriverImage(img.ddpiId, "payment")}
                  >{tr("ลบ")}</Button>
                </div>
              </div>
            ))}
        </div>
      </div>
      <div className=" mt-5">
        <div className=" flex  justify-between">
          <div className=" text-lg font-bold">{tr("รูปของคืน")}</div>{" "}
          <div className=" flex gap-2">
            <Upload
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailReturnImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("เลือกรูป")}</Button>
            </Upload>

            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={(options) =>
                handleCompressedUpload(options, onSaveDriverDetailReturnImages)
              }
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">{tr("ถ่ายรูป")}</Button>
            </Upload>
            {/* <Upload
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailReturnImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">เลือกรูป</Button>
            </Upload>
            <Upload
              capture="environment"
              accept="image/png, image/jpeg"
              customRequest={onSaveDriverDetailReturnImages}
              fileList={[]}
              multiple
              maxCount={3}
              listType="picture"
            >
              <Button type="primary">ถ่ายรูป</Button>
            </Upload> */}
          </div>
        </div>
        <div className=" flex gap-2 my-2">
          {actionDriverDetail.driverDetailReturnImage &&
            actionDriverDetail.driverDetailReturnImage.map((img: any) => (
              <div key={img.image}>
                <div className=" h-25 text-center space-y-2">
                  <div>
                    <Image
                      style={{ height: 80 }}
                      src={
                        img.image
                          ? `${process.env.BACKEND_URL}/api/public/driver-detail/return/${img.image}`
                          : "error"
                      }
                      fallback={blankImage}
                    />
                  </div>
                  <Button
                    type="primary"
                    danger
                    onClick={() => onDeleteDriverImage(img.ddriId, "return")}
                  >{tr("ลบ")}</Button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default DriverDetailForm;
