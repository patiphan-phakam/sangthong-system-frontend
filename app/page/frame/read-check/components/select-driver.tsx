import { formatDate, formatTime } from "@/utils";
import {
  Col,
  Row,
  Image,
  Form,
  Select,
  Button,
  Table,
  TablePaginationConfig,
  Upload,
  message,
} from "antd";
import React from "react";
import {
  TdataTransport,
  TransportationRouteListCheckDetail,
} from "../../common";
import { RcFile, UploadFile } from "antd/es/upload";

export interface props {
  optionsTrasportion: any;
  onFilter: (value: { trid: string }) => void;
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
}

const TableReadcheck: React.FC<props> = ({
  optionsTrasportion,
  onFilter,
  transPortData,
  pagination,
  onChangePagination,
  imageFilesChecklist,
  setImageFilesChecklist,
  updateStatusFrameDetail,
}): React.ReactElement => {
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
      return Upload.LIST_IGNORE; // ignore file, don't add to list
    }

    return false; // prevent auto upload, but allow file in list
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
      title: "แถว",
      dataIndex: "fdBillId",
      key: "fdBillId",
      render: (
        e: string,
        events: TransportationRouteListCheckDetail,
        index: number
      ) => {
        console.log(events);

        return events.rowpri && events.rowsec
          ? `${events.rowpri} . ${events.rowsec}`
          : "0 . 0";
      },
    },
    {
      title: "รหัสร้าน",
      dataIndex: "fdBillId",
      key: "fdBillId",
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
      dataIndex: "fdBillId",
      key: "fdBillId",
      align: "center",
      render: (
        id: string,
        record: TransportationRouteListCheckDetail,
        index: number
      ) => (
        <>
          <Upload
            accept="image/png, image/jpeg"
            multiple
            maxCount={3}
            listType="picture"
            fileList={imageFilesChecklist[id] || []}
            onChange={handleChangeImageFiles(id)}
            beforeUpload={beforeUploadImageFiles(id)}
          >
            <Button type="primary">Upload Image</Button>
          </Upload>
        </>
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
            type="primary"
            onClick={() =>
              updateStatusFrameDetail(record.fdFrameId, record.fdBillId, record)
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
      <Form layout="vertical" name="frameForm" onFinish={onFilter}>
        <div className=" grid md:grid-cols-4   gap-2">
          <div>
            <Form.Item<any> label={`สายขนส่ง :`} name={`trid`} className="m-0">
              <Select
                optionFilterProp="label"
                allowClear
                placeholder={`Please Select`}
                options={optionsTrasportion}
              />
            </Form.Item>
          </div>
          <div className="flex justify-start items-end">
            <Button type="primary" htmlType="submit">{`ค้นหา`}</Button>
          </div>
        </div>
      </Form>
      <div>
        <Table
          size="small"
          dataSource={transPortData.data}
          columns={columns}
          pagination={{ ...pagination, total: transPortData.total }}
          onChange={onChangePagination}
          rowClassName={(record) =>
            record.readStatus === "COMPLETE" ? "row-read" : "row-unread"
          }
          rowKey="fdBillId"
          scroll={{ x: "max-content" }}
        />
      </div>
    </div>
  );
};

export default TableReadcheck;
