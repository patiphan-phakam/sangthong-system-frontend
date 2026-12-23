import { tr } from "@/app/lib/pif/i18n";
import {
  Table,
  TablePaginationConfig,
  TableProps,
  Image,
  Upload,
  UploadFile,
  UploadProps,
  GetProp,
  message,
  Button,
  Modal,
} from "antd";
import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  PlusOutlined,
} from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { TdataBillCheckImages } from "../common/bill-check";
const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
type Props = {
  handleSaveImage: (fileList: UploadFile[]) => void;
  handdleDeleteImage: (bciId: string) => void;
  images: TdataBillCheckImages[];
};
type FileType = Parameters<GetProp<UploadProps, "beforeUpload">>[0];
export const BillDetailImageForm: React.FC<Props> = ({
  handleSaveImage,
  handdleDeleteImage,
  images,
}) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [imageList, setImageList] = useState<TdataBillCheckImages[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  useEffect(() => {
    setImageList(images);
  }, [images]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const attachStreamToVideo = (video: HTMLVideoElement) => {
    const stream = streamRef.current;
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    console.log("[camera] attaching stream, track settings:", track?.getSettings());
    video.srcObject = stream;
    video.muted = true;
    video.onloadedmetadata = () =>
      console.log("[camera] loadedmetadata, size:", video.videoWidth, "x", video.videoHeight);
    video.onplaying = () => console.log("[camera] playing event fired");
    video.play().catch((err) => console.error("[camera] video play failed", err));
  };

  const videoCallbackRef = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node) {
      console.log("[camera] video element mounted");
      attachStreamToVideo(node);
    }
  };

  const openCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      message.error(
        tr("เบราว์เซอร์นี้ไม่รองรับกล้อง หรือหน้านี้ไม่ได้เปิดผ่าน HTTPS/localhost (กล้องต้องใช้การเชื่อมต่อที่ปลอดภัยเท่านั้น) กรุณาใช้ปุ่ม Upload/Camera แทน")
      );
      return;
    }
    try {
      // ไม่บังคับ facingMode: "environment" เพราะโน้ตบุ๊ก/คอมส่วนใหญ่ไม่มีกล้องหลัง
      // การบังคับอาจทำให้บาง browser/driver เลือกอุปกรณ์ที่ไม่มีจริงหรือทำงานผิดปกติ
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      console.log(
        "[camera] getUserMedia success, tracks:",
        stream.getVideoTracks().map((t) => t.label)
      );
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (err) {
      console.error("[camera] getUserMedia failed", err);
      message.error(tr("ไม่สามารถเปิดกล้องได้ กรุณาอนุญาตการใช้งานกล้องในเบราว์เซอร์"));
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = Object.assign(
          new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" }),
          { uid: `${Date.now()}` }
        ) as RcFile;
        handleSaveImage([
          { uid: file.uid, name: file.name, status: "done", originFileObj: file },
        ]);
        closeCamera();
      },
      "image/jpeg",
      0.9
    );
  };
  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }

    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };

  const handleChange: UploadProps["onChange"] = ({ fileList: newFileList }) => {
    if (newFileList.length > 6) {
      message.error(tr("อัพโหลดรูปได้ไม่เกิน 6 รูป"));
    } else {
      handleSaveImage(newFileList);
    }
  };

  const uploadButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>{tr("อัปโหลด")}</div>
    </button>
  );

  const cameraButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>{tr("ถ่ายรูป")}</div>
    </button>
  );

  const beforUploadImageFiles = (file: RcFile) => {
    return false;
  };

  return (
    <>
      <div className=" flex  flex-wrap gap-2 ">
        {images &&
          images.map((img, index) => (
            <div key={index}>
              <div className=" h-25">
                <Image
                  // wrapperStyle={{ display: "none" }}
                  // preview={{
                  //   visible: previewOpen,
                  //   onVisibleChange: (visible) => setPreviewOpen(visible),
                  //   afterOpenChange: (visible) => !visible && setPreviewImage(""),
                  // }}
                  style={{ width: 80 }}
                  src={
                    img.image
                      ? `${process.env.BACKEND_URL}/api/public/bill/check/${img.image}`
                      : "error"
                  }
                  fallback="data:image/png;base64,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"
                />
              </div>
              <div className="flex justify-center m-2">
                <Button
                  danger
                  type="primary"
                  onClick={() => handdleDeleteImage(img.bciId)}
                  // size="small"
                >{tr("ลบ")}</Button>
              </div>
            </div>
          ))}
        <Upload
          accept="image/*"
          listType="picture-card"
          fileList={fileList}
          onPreview={handlePreview}
          onChange={handleChange}
          beforeUpload={beforUploadImageFiles}
          multiple={false}
          maxCount={1}
        >
          {fileList.length >= 6 ? null : uploadButton}
        </Upload>
        <Upload
          accept="image/*"
          listType="picture-card"
          fileList={fileList}
          onPreview={handlePreview}
          onChange={handleChange}
          beforeUpload={beforUploadImageFiles}
          multiple={false}
          maxCount={1}
          capture="environment" // Enables camera for image capture
        >
          {fileList.length >= 6 ? null : cameraButton}
        </Upload>
        {fileList.length >= 6 ? null : (
          <button
            type="button"
            onClick={openCamera}
            className="w-[102px] h-[102px] border border-dashed border-gray-300 rounded-md flex flex-col items-center justify-center bg-gray-50"
          >
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>{tr("ถ่ายรูป")}</div>
          </button>
        )}
      </div>
      <Modal
        title={tr("ถ่ายรูป")}
        open={cameraOpen}
        onCancel={closeCamera}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={closeCamera}>{tr("ยกเลิก")}</Button>,
          <Button key="capture" type="primary" onClick={captureFromCamera}>{tr("ถ่ายรูป")}</Button>,
        ]}
      >
        <video
          ref={videoCallbackRef}
          autoPlay
          playsInline
          muted
          style={{ width: "100%", minHeight: 240, backgroundColor: "#ff00ff" }}
        />
      </Modal>
    </>
  );
};
