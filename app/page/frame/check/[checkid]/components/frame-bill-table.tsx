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
import React from "react";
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
  const columns: TableProps<TransportationRouteListCheckDetail>["columns"] = [
    {
      title: "No",
      dataIndex: "fdFrameId",
      key: "fdFrameId",
      render: (
        id: number,
        row: TransportationRouteListCheckDetail,
        index: number
      ) => {
        if (
          managementData.pagination.current &&
          managementData.pagination.pageSize
        ) {
          return (
            managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            1 +
            index
          );
        }
        return null;
      },
    },
    {
      title: "รหัสสินค้า",
      dataIndex: "fdBillId",
      key: "fdBillId",
      align: "center",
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
    // {
    //   title: "จำนวนชื้น",
    //   dataIndex: "fdFrameId",
    //   key: "fdFrameId",
    //   render: (_, row, index) => (
    //     <Form.Item name={["items", index, "quantity"]}>
    //       <InputNumber placeholder="Please Input" className="w-full" />
    //     </Form.Item>
    //   ),
    // },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      render: (value, row, index) => (
        <Form.Item name={["items", index, "numberCrates"]}>
          <Input placeholder="Please Input" className="w-full" />
        </Form.Item>
      ),
    },
    {
      title: "กรอกแถว",
      dataIndex: "fdFrameId",
      key: "fdFrameId",
      render: (_, row, index) => {
        form.setFieldsValue({
          items: {
            [index]: {
              rowpri: row.rowpri,
              rowsec: row.rowsec,
              numberCrates: row.numberCrates,
            },
          },
        });
        return (
          <>
            <div className="flex justify-start items-end gap-2">
              <Form.Item name={["items", index, "rowpri"]} className="w-full">
                <Select placeholder="Please Select" options={optionNumber} />
              </Form.Item>
              {`.`}
              <Form.Item name={["items", index, "rowsec"]} className="w-full">
                <Select
                  defaultValue={row.rowsec}
                  placeholder="Please Select"
                  options={optionNumber}
                />
              </Form.Item>
              {`.`}
              <Form.Item name={["items", index, "rowsec"]} className="w-full">
                <Select
                  defaultValue={row.rowsec}
                  placeholder="Please Select"
                  options={optionNumber}
                />
              </Form.Item>
              {`.`}
              <Form.Item name={["items", index, "rowsec"]} className="w-full">
                <Select
                  defaultValue={row.rowsec}
                  placeholder="Please Select"
                  options={optionNumber}
                />
              </Form.Item>
              {`.`}
              <Form.Item name={["items", index, "rowsec"]} className="w-full">
                <Select
                  defaultValue={row.rowsec}
                  placeholder="Please Select"
                  options={optionNumber}
                />
              </Form.Item>
            </div>
          </>
        );
      },
    },
    {
      title: "",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (_, row, index) => {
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
      },
    },
  ];
  return (
    <div className="p-1 ">
      <Table
        dataSource={managementData.data}
        columns={columns}
        scroll={{ x: "max-content" }}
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
