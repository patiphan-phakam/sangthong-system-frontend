import { tr } from "@/app/lib/pif/i18n";
import {
  Form,
  Select,
  Button,
  Table,
  TablePaginationConfig,
  Upload,
  message,
  DatePicker,
  FormInstance,
  GetProp,
} from "antd";
import React, { useEffect, useState } from "react";
import {
  TdataTransport,
  TransportationRouteListCheckDetail,
} from "../../common";
import { RcFile, UploadFile, UploadProps } from "antd/es/upload";
import dayjs, { Dayjs } from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
dayjs.extend(isBetween);

export interface props {
  optionsTrasportion: any;
  onFilter: (value: { trid: string; startDate: Dayjs; endDate: Dayjs }) => void;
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

const TableReadcheck: React.FC<props> = ({
  optionsTrasportion,
  onFilter,
  transPortData,
  pagination,
  onChangePagination,
  imageFilesChecklist,
  setImageFilesChecklist,
  updateStatusFrameDetail,
  formDetail,
}): React.ReactElement => {
  const [filteredOptions, setFilteredOptions] = useState([]);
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

  useEffect(() => {
    const createdAt = formDetail.getFieldValue("createdAt");
    if (createdAt && createdAt.length === 2) {
      const [start, end] = createdAt;
      const filtered = optionsTrasportion.filter((item: any) => {
        const created = dayjs(item.createAt);
        return created.isBetween(dayjs(start), dayjs(end), "day", "[]");
      });
      setFilteredOptions(filtered);
    }
  }, [optionsTrasportion, formDetail]);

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

  const checktrnlineDropdown = (dates: any) => {
    if (!dates) {
      setFilteredOptions([]);
      formDetail.resetFields();
      return;
    }
    const [start, end] = dates;
    const startDate = dayjs(start).startOf("day");
    const endDate = dayjs(end).endOf("day");
    const filtered = optionsTrasportion.filter((item: any) => {
      const createdAt = dayjs(item.createAt);
      return createdAt.isBetween(startDate, endDate, null, "[]");
    });
    setFilteredOptions(filtered);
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
      title: tr("รูปภาพ"),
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
              {tr("อัปโหลด")}
            </Button>
          </Upload>
          <Upload
            accept="image/*"
            showUploadList={false} // 👈 ซ่อนไม่ให้แสดงรายการรูป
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
          >{tr("ยืนยัน")}</Button>
        </>
      ),
    },
  ];

  return (
    <div>
      <Form
        form={formDetail}
        layout="vertical"
        name="frameForm"
        onFinish={onFilter}
      >
        <div className=" grid md:grid-cols-4   gap-2">
          <div className=" grid grid-cols-2 gap-2">
            <Form.Item
              label={tr("วันที่เริ่ม")}
              name={"startDate"}
              className=" m-0"
              rules={[{ required: true, message: tr("กรุณาเลือก") }]}
            >
              <DatePicker className="w-full" allowClear />
            </Form.Item>
            <Form.Item
              label={tr("วันที่สิ้นสุด")}
              name={"endDate"}
              className=" m-0"
              rules={[{ required: true, message: tr("กรุณาเลือก") }]}
            >
              <DatePicker className="w-full" allowClear />
            </Form.Item>
          </div>
          <div>
            <Form.Item<any>
              label={tr("สายขนส่ง :")}
              name={`trid`}
              className="m-0"
              rules={[{ required: true, message: tr("กรุณาเลือก") }]}
            >
              <Select
                optionFilterProp="label"
                allowClear
                placeholder={tr("เลือก")}
                options={filteredOptions}
              />
            </Form.Item>
          </div>
          <div className="flex justify-start items-end">
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </div>
        </div>
      </Form>
      <div className="mt-3 mb-3">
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
    </div>
  );
};

export default TableReadcheck;
