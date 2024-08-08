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
} from "antd";
import React, { useState } from "react";
import {
  TdataBillCheckDetail,
  TmanagementDataBillCheck,
} from "../common/bill-check";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  PlusOutlined,
} from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
type Props = { handleSaveImage: (fileList: UploadFile[]) => void };
type FileType = Parameters<GetProp<UploadProps, "beforeUpload">>[0];
export const BillDetailImageForm: React.FC<Props> = ({ handleSaveImage }) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }

    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };

  const handleChange: UploadProps["onChange"] = ({ fileList: newFileList }) => {
    if (newFileList.length > 6) {
      message.error("อัพโหลดรูปได้ไม่เกิน 6 รูป");
    } else {
      handleSaveImage(newFileList);
    }
  };

  const uploadButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>Upload</div>
    </button>
  );
  const beforUploadImageFiles = (file: RcFile) => {
    return false;
  };

  return (
    <>
      <Upload
        listType="picture-card"
        fileList={fileList}
        onPreview={handlePreview}
        onChange={handleChange}
        beforeUpload={beforUploadImageFiles}
        multiple={true}
      >
        {fileList.length >= 6 ? null : uploadButton}
      </Upload>
      {previewImage && (
        <Image
          wrapperStyle={{ display: "none" }}
          preview={{
            visible: previewOpen,
            onVisibleChange: (visible) => setPreviewOpen(visible),
            afterOpenChange: (visible) => !visible && setPreviewImage(""),
          }}
          src={previewImage}
        />
      )}
    </>
  );
};
