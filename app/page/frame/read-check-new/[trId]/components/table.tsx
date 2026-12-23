import { tr } from "@/app/lib/pif/i18n";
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
  Image,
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
      message.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
      return Upload.LIST_IGNORE;
    }

    return false;
  };

  const columns: any = [
    {
      title: tr("ลำดับ"),
      dataIndex: "name",
      key: "name",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) =>
        pagination.current && pagination.pageSize
          ? (pagination.current - 1) * pagination.pageSize + index + 1
          : "",
    },
    {
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: tr("จำนวนลัง"),
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      render: (e: string) => {
        return e ? e : "0";
      },
    },
    {
      title: tr("แถว 1"),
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
      title: tr("แถว 2"),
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
      title: tr("แถว 3 "),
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
      title: tr("แถว 4"),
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
      title: tr("แถว 5"),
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
      title: tr("รูปภาพ"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      render: (
        id: string,
        record: TransportationRouteListCheckDetail,
        index: number
      ) => {
        return (
          <div className=" flex  flex-wrap gap-2 justify-center items-center ">
            {record.image.length > 0 ? (
              <>
                {record.image.map((e: any, idx: number) => (
                  <div key={idx}>
                    <div className=" h-25">
                      <Image
                        preview
                        style={{ width: 100 }}
                        src={
                          e.image
                            ? `${process.env.BACKEND_URL}/api/public/frame/bill/${e.image}`
                            : "error"
                        }
                        fallback="data:image/png;base64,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"
                      />
                    </div>
                  </div>
                ))}
              </>
            ) : (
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
                    {tr("อัปโหลด")}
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
                  <Button size="small" type="primary">{tr("ถ่ายรูป")}</Button>
                </Upload>
              </div>
            )}
          </div>
        );
      },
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
          >{tr("ยืนยัน")}</Button>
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
