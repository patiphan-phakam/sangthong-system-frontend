import React, { useState } from "react";
import {
  TdataTransport,
  TransportationRouteListCheckDetail,
} from "../../../common";
import {
  Button,
  Card,
  FormInstance,
  GetProp,
  message,
  Table,
  TablePaginationConfig,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import { RcFile } from "antd/es/upload";

export interface porps {
  transPortData: { data: TransportationRouteListCheckDetail[]; total: number };
  pagination: any;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  imageFilesChecklist: {
    [key: string]: UploadFile[];
  };
  setImageFilesChecklist: (value: any) => void;
  updateStatusFrameDetail: (
    frameId: string,
    frameBillId: string,
    values: TransportationRouteListCheckDetail
  ) => void;
  formDetail: FormInstance;
}

const TableTransportRouteDetail: React.FC<porps> = ({
  transPortData,
  pagination,
  onChangePagination,
  imageFilesChecklist,
  setImageFilesChecklist,
  updateStatusFrameDetail,
  formDetail,
}): React.ReactElement => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  type FileType = Parameters<GetProp<UploadProps, "beforeUpload">>[0];
  const getBase64 = (file: FileType): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }

    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };

  const handleChangeImageFiles =
    (Images: string) =>
    ({ fileList }: { fileList: UploadFile[] }) => {
      setImageFilesChecklist((prev: any) => ({
        ...prev,
        idNumber: Images,
        [Images]: fileList,
      }));
    };

  const beforeUploadImageFiles = (frameId: string) => (file: RcFile) => {
    const currentFiles = imageFilesChecklist[frameId] || [];
    const isDuplicate = currentFiles.some(
      (imageFile: UploadFile) => imageFile.name === file.name
    );

    if (isDuplicate) {
      message.warning(`ชื่อไฟล์ ${file.name} ซ้ำ`);
      return Upload.LIST_IGNORE;
    }

    return false;
  };

  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "name",
      key: "name",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) =>
        pagination.current && pagination.pageSize
          ? (pagination.current - 1) * pagination.pageSize + index + 1
          : "",
    },
    {
      title: "แถว 1",
      dataIndex: "rowpri",
      key: "rowpri",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return e ? e : "0";
      },
    },
    {
      title: "แถว 2",
      dataIndex: "rowsec",
      key: "rowsec",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return e ? e : "0";
      },
    },
    {
      title: "แถว 3 ",
      dataIndex: "rowThree",
      key: "rowThree",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return e ? e : "0";
      },
    },
    {
      title: "แถว 4",
      dataIndex: "rowFour",
      key: "rowFour",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return e ? e : "0";
      },
    },
    {
      title: "แถว 5",
      dataIndex: "rowFive",
      key: "rowFive",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return e ? e : "0";
      },
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      render: (e: string) => {
        return e ? e : "0";
      },
    },
    {
      title: "รูปภาพ",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      render: (
        id: string,
        record: TransportationRouteListCheckDetail,
        index: number
      ) => (
        <div className=" flex  flex-wrap gap-2 justify-center items-center ">
          <Upload
            accept="image/png, image/jpeg"
            multiple
            maxCount={3}
            listType="picture"
            fileList={imageFilesChecklist[id] || []}
            onChange={handleChangeImageFiles(id)}
            beforeUpload={beforeUploadImageFiles(id)}
          >
            <Button size="small" type="primary">
              Upload
            </Button>
          </Upload>
          <Upload
            accept="image/*"
            showUploadList={false}
            fileList={imageFilesChecklist[id] || []}
            onPreview={handlePreview}
            onChange={handleChangeImageFiles(id)}
            beforeUpload={beforeUploadImageFiles(id)}
            multiple={true}
            maxCount={3}
            capture="environment"
          >
            <Button size="small" type="primary">
              ถ่ายรูป
            </Button>
          </Upload>
        </div>
      ),
    },
    {
      title: "",
      dataIndex: "fdFrameId",
      key: "fdFrameId",
      align: "center",
      render: (
        frameId: string,
        record: TransportationRouteListCheckDetail,
        index: number
      ) => (
        <>
          <Button
            size="small"
            type="primary"
            onClick={() =>
              updateStatusFrameDetail(
                record.fdFrameId,
                record.cusIdMembersoft,
                record
              )
            }
            disabled={record.readStatus === "COMPLETE" ? true : false}
          >
            ยืนยัน
          </Button>
        </>
      ),
    },
  ];

  return (
    <div>
      <Table
        size="small"
        dataSource={transPortData.data}
        columns={columns}
        pagination={false}
        onChange={onChangePagination}
        rowClassName={(record) =>
          record.readStatus === "COMPLETE" ? "row-read" : "row-unread"
        }
        rowKey="id"
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TableTransportRouteDetail;
