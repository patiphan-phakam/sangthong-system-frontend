import {
  Button,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Select,
  Table,
  TableProps,
  UploadFile,
} from "antd";
import React, { useEffect } from "react";
import {
  ITFrameForm,
  TFrameDetail,
  TransportationRouteListCheckDetail,
} from "../../../common";
import { TablePaginationConfig } from "antd/es/table";
import { optionNumber } from "@/app/common";
import { TmanagementDataCheckById } from "../page";

type Props = {
  billSuccess: string[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  managementData: TmanagementDataCheckById;
  onChangePagination: (page: TablePaginationConfig) => void;
  handleActionBill: (billId: string, status: string) => void;
  onClickBillModal: (
    billId: number,
    record: TransportationRouteListCheckDetail
  ) => void;
  handleSaveImage: (billId: number, fileList: UploadFile[]) => void;
  handdleDeleteImage: (bciId: string) => void;
  frameDetailData: TFrameDetail[];
  form: FormInstance;
  handleSubmit: (values: any, record: any) => void;
  onConfrimFram: () => void;
};

export const FrameBillTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  frameDetailData,
  form,
  handleSubmit,
  onConfrimFram,
}) => {
  useEffect(() => {
    const initialValues = managementData.data.map((row) => ({
      rowpri: row.rowpri,
      rowsec: row.rowsec,
      rowThree: row.rowThree,
      rowFour: row.rowFour,
      rowFive: row.rowFive,
    }));

    form.setFieldsValue({
      items: initialValues,
    });
  }, [managementData.data, form]);
  
  const renderInputNumber = (field: string) => (_, __, index: number) =>
    (
      <Form.Item name={["items", index, field]} className="m-0">
        <InputNumber min={0} max={9} style={{ width: 50 }} />
      </Form.Item>
    );

  const renderRowSubmitButton =
    (
      form: FormInstance,
      handleSubmit: (
        values: any,
        row: TransportationRouteListCheckDetail
      ) => void
    ) =>
    (_, row: TransportationRouteListCheckDetail, index: number) => {
      const handleRowSubmit = async () => {
        try {
          const values = await form.validateFields([["items", index]]);
          handleSubmit(values.items[index], row);
        } catch (err) {
          console.warn("❌ Validation failed:", err);
        }
      };

      return (
        <Button onClick={handleRowSubmit} type="primary">
          ยืนยัน
        </Button>
      );
    };

  const columns: TableProps<TransportationRouteListCheckDetail>["columns"] = [
    {
      title: "No",
      dataIndex: "fdFrameId",
      key: "fdFrameId",
      width: "5%",
      render: (_, __, index) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            index +
            1
          : null,
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      width: "10%",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
      width: "30%",
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      width: "10%",
    },
    {
      title: "แถว1",
      dataIndex: "rowpri",
      key: "rowpri",
      width: "10%",
      render: (_, row, index) => {
        // Set values once outside this render function (e.g., in useEffect)
        return renderInputNumber("rowpri")(_, row, index);
      },
    },
    {
      title: "แถว2",
      dataIndex: "rowsec",
      key: "rowsec",
      width: "10%",
      render: renderInputNumber("rowsec"),
    },
    {
      title: "แถว3",
      dataIndex: "rowThree",
      key: "rowThree",
      width: "10%",
      render: renderInputNumber("rowThree"),
    },
    {
      title: "แถว4",
      dataIndex: "rowFour",
      key: "rowFour",
      width: "10%",
      render: renderInputNumber("rowFour"),
    },
    {
      title: "แถว5",
      dataIndex: "rowFive",
      key: "rowFive",
      width: "10%",
      render: renderInputNumber("rowFive"),
    },
    {
      title: "",
      dataIndex: "id",
      key: "id",
      align: "center",
      width: "10%",
      render: renderRowSubmitButton(form, handleSubmit),
    },
  ];
  return (
    <div className="p-1 ">
      <Table
        virtual
        dataSource={managementData.data}
        columns={columns}
        scroll={{ y: 400 }}
        size="small"
        rowKey={"id"}
        onChange={onChangePagination}
        pagination={false}
      />
      <div className="flex justify-end">
        <Button type="primary" onClick={onConfrimFram}>
          ยืนยัน
        </Button>
      </div>
    </div>
  );
};
