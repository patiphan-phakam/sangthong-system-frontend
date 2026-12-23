import {
  Button,
  Form,
  FormInstance,
  InputNumber,
  Modal,
  Space,
  Table,
  TableProps,
  UploadFile,
} from "antd";
import React, { useEffect, useState } from "react";
import {
  TFrameDetail,
  TransportationRouteListCheckDetail,
} from "../../../common";
import { TablePaginationConfig } from "antd/es/table";
import { TmanagementDataCheckById } from "../page";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../../../services/index.service";
import BillServices from "@/app/page/bill/services/bill.service";
import Numpad from "./numpad";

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
  handleSubmit: (record: any) => void;
  onConfrimFram: () => void;
  formUpdate: FormInstance;
  handleUpdateNumberCrates: () => void;
  setIsModalOpenUpdateBill: (status: boolean) => void;
  isModalOpenUpdateBill: boolean;
  printRef: any;
  setManagementData: (manage: TmanagementDataCheckById) => void;
};

export const FrameBillTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  frameDetailData,
  handleSubmit,
  onConfrimFram,
  formUpdate,
  handleUpdateNumberCrates,
  setIsModalOpenUpdateBill,
  isModalOpenUpdateBill,
  printRef,
  setManagementData,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [dataUpdateBill, setDataUpdateBill] = useState<any>([]);
  const [modalRow, setModalRow] = useState({
    status: false,
    title: "",
    field: "rowpri",
    index: 0,
  });

  const [valueNumpad, setValueNumpad] = useState<string>("");

  // useEffect(() => {
  //   const initialValues = managementData.data.map((row) => ({
  //     rowpri: row.rowpri,
  //     rowsec: row.rowsec,
  //     rowThree: row.rowThree,
  //     rowFour: row.rowFour,
  //     rowFive: row.rowFive,
  //   }));

  //   form.setFieldsValue({
  //     items: initialValues,
  //   });
  // }, [managementData.data, form]);

  const renderInputNumber =
    (field: string) => (_: any, __: any, index: number) =>
      (
        <Form.Item name={["items", index, field]} className="m-0">
          <InputNumber min={0} style={{ width: 50 }} />
        </Form.Item>
      );

  // const renderRowSubmitButton =
  //   (
  //     form: FormInstance,
  //     handleSubmit: (
  //       values: any,
  //       row: TransportationRouteListCheckDetail
  //     ) => void
  //   ) =>
  //   (_: any, row: TransportationRouteListCheckDetail, index: number) => {
  //     const handleRowSubmit = async () => {
  //       try {
  //         const values = await form.validateFields([["items", index]]);
  //         handleSubmit(values.items[index], row);
  //       } catch (err) {
  //         console.warn("❌ Validation failed:", err);
  //       }
  //     };

  //     return (
  //       <Button onClick={handleRowSubmit} type="primary">
  //         ยืนยัน
  //       </Button>
  //     );
  //   };

  const columns: TableProps<TransportationRouteListCheckDetail>["columns"] = [
    {
      title: "ลำดับ",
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
      render(value, record: TransportationRouteListCheckDetail, index) {
        return (
          <Button onClick={() => showModal(record)} size="small" type="link">
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "แถว1",
      dataIndex: "rowpri",
      key: "rowpri",
      width: "10%",
      render: (value, row, index) => {
        return (
          <Button
            onClick={() => {
              setValueNumpad(value ? value : "");
              setModalRow({
                status: true,
                title: "แถว1",
                field: "rowpri",
                index: index,
              });
            }}
            size="small"
            type="link"
          >
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "แถว2",
      dataIndex: "rowsec",
      key: "rowsec",
      width: "10%",
      render: (value, row, index) => {
        return (
          <Button
            onClick={() => {
              setValueNumpad(value ? value : "");
              setModalRow({
                status: true,
                title: "แถว2",
                field: "rowsec",
                index: index,
              });
            }}
            size="small"
            type="link"
          >
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "แถว3",
      dataIndex: "rowThree",
      key: "rowThree",
      width: "10%",
      // render: renderInputNumber("rowThree"),
      render: (value, row, index) => {
        return (
          <Button
            onClick={() => {
              setValueNumpad(value ? value : "");
              setModalRow({
                status: true,
                title: "แถว3",
                field: "rowThree",
                index: index,
              });
            }}
            size="small"
            type="link"
          >
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "แถว4",
      dataIndex: "rowFour",
      key: "rowFour",
      width: "10%",
      // render: renderInputNumber("rowFour"),
      render: (value, row, index) => {
        return (
          <Button
            onClick={() => {
              setValueNumpad(value ? value : "");
              setModalRow({
                status: true,
                title: "แถว4",
                field: "rowFour",
                index: index,
              });
            }}
            size="small"
            type="link"
          >
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "แถว5",
      dataIndex: "rowFive",
      key: "rowFive",
      width: "10%",
      // render: renderInputNumber("rowFive"),
      render: (value, row, index) => {
        return (
          <Button
            onClick={() => {
              setValueNumpad(value ? value : "");
              setModalRow({
                status: true,
                title: "แถว5",
                field: "rowFive",
                index: index,
              });
            }}
            size="small"
            type="link"
          >
            {value ? value : 0}
          </Button>
        );
      },
    },
    {
      title: "",
      dataIndex: "id",
      key: "id",
      align: "center",
      width: "10%",
      // render: renderRowSubmitButton(form, handleSubmit),
      render: (value, row, index) => {
        // handleSubmit(values.items[index], row);
        return (
          <Button onClick={() => handleSubmit(row)} type="primary">
            ยืนยัน
          </Button>
        );
      },
    },
  ];

  const columnsBill: TableProps<{
    cusIdMembersoft: string;
    billId: string;
    storeName: string;
    numberCrates: string;
  }>["columns"] = [
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "รหัสบิล",
      dataIndex: "billId",
      key: "billId",
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      render: (value, record, index) => {
        return (
          <>
            <Form.Item name={["items", index, "numberCrates"]} className="m-0">
              <InputNumber
                min={0}
                style={{ width: 50 }}
                onChange={(value) => {
                  const items = formUpdate.getFieldValue("items") || [];
                  items[index].numberCrates = value;
                  formUpdate.setFieldsValue({ items });
                }}
              />
            </Form.Item>
          </>
        );
      },
    },
  ];

  const showModal = async (record: TransportationRouteListCheckDetail) => {
    const data =
      await frameServices.transportationRouteDetailfindCusByMembersoft(
        record.cusIdMembersoft,
        record.fdFrameId
      );
    const initialValues = data.map(
      (row: {
        cusIdMembersoft: string;
        billId: string;
        cusName: string;
        numberCrates: string;
      }) => ({
        numberCrates: row.numberCrates,
        billId: row.billId,
      })
    );
    formUpdate.setFieldsValue({
      items: initialValues,
    });
    setDataUpdateBill(data);
    setIsModalOpenUpdateBill(true);
  };

  const columnsPrint = [
    {
      title: "ลำดับ",
      dataIndex: "fdFrameId",
      key: "fdFrameId",
      align: "center",
      render: (_: any, __: any, index: number) => {
        return (
          <div style={{ paddingBottom: "5px" }}>
            {managementData.pagination.current &&
            managementData.pagination.pageSize
              ? managementData.pagination.pageSize *
                  (managementData.pagination.current - 1) +
                index +
                1
              : null}
          </div>
        );
      },
    },
    {
      title: "รหัส",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      width: 50,
      render: (value: string) => (
        <div style={{ paddingBottom: "5px" }}>{value}</div>
      ),
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
      render: (value: string) => (
        <div style={{ paddingBottom: "5px" }}>{value}</div>
      ),
    },
    {
      title: "ของคืน",
      dataIndex: "storeName",
      key: "storeName",
      render: () => {
        return <div style={{ paddingBottom: "5px" }}>__________</div>;
      },
    },
    {
      title: "เหตุผล",
      dataIndex: "remark",
      key: "remark",
      render: () => {
        return <div style={{ paddingBottom: "5px" }}>__________</div>;
      },
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      render: (value: string) => (
        <div style={{ paddingBottom: "5px" }}>{value}</div>
      ),
    },
  ];

  const handleNumpadChange = (val: string) => {
    // console.log("Current Input:", val);
  };

  const conFrimeRow = () => {
    setManagementData({
      ...managementData,
      data: managementData.data.map((item, i) =>
        i === modalRow.index ? { ...item, [modalRow.field]: valueNumpad } : item
      ),
    });
    setModalRow({
      status: false,
      title: "",
      field: "",
      index: 0,
    });
  };

  return (
    <div className="p-1 ">
      <div ref={printRef} hidden>
        <Table scroll={{ x: "max-content" }}
          dataSource={managementData.data}
          columns={columnsPrint as any}
          rowKey={"id"}
          pagination={false}
        />
      </div>
      <Table
        // virtual
        dataSource={managementData.data}
        columns={columns}
        // scroll={{ y: 400 }}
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
      <Modal
        title="แก้ใขบิล"
        closable={{ "aria-label": "Custom Close Button" }}
        open={isModalOpenUpdateBill}
        onCancel={() => setIsModalOpenUpdateBill(false)}
        footer={false}
      >
        <Form form={formUpdate} onFinish={handleUpdateNumberCrates}>
          <div className="m-1">
            <Table
              dataSource={dataUpdateBill}
              columns={columnsBill}
              scroll={{ y: 400 }}
              size="small"
              rowKey={"billId"}
              pagination={false}
            />
          </div>
          <Form.Item className=" flex justify-end m-0">
            <Space>
              <Button onClick={() => setIsModalOpenUpdateBill(false)}>
                ยกเลิก
              </Button>
              <Button htmlType="submit" type="primary">
                ยืนยัน
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="แก้ใขบิล"
        closable={{ "aria-label": "Custom Close Button" }}
        open={isModalOpenUpdateBill}
        onCancel={() => setIsModalOpenUpdateBill(false)}
        footer={false}
      >
        <Form form={formUpdate} onFinish={handleUpdateNumberCrates}>
          <div className="m-1">
            <Table
              dataSource={dataUpdateBill}
              columns={columnsBill}
              scroll={{ y: 400 }}
              size="small"
              rowKey={"billId"}
              pagination={false}
            />
          </div>
          <Form.Item className=" flex justify-end m-0">
            <Space>
              <Button onClick={() => setIsModalOpenUpdateBill(false)}>
                ยกเลิก
              </Button>
              <Button htmlType="submit" type="primary">
                ยืนยัน
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title={modalRow.title}
        closable={{ "aria-label": "Custom Close Button" }}
        open={modalRow.status}
        onCancel={() =>
          setModalRow({
            status: false,
            title: "",
            field: "",
            index: 0,
          })
        }
        footer={false}
        width={350}
      >
        <Numpad
          valueNumpad={valueNumpad}
          setValueNumpad={setValueNumpad}
          onChange={handleNumpadChange}
          maxLength={6}
        />
        <div className=" flex justify-center mt-4">
          <Space>
            <Button
              danger
              onClick={() =>
                setModalRow({
                  status: false,
                  title: "",
                  field: "",
                  index: 0,
                })
              }
            >
              ยกเลิก
            </Button>
            <Button type="primary" onClick={conFrimeRow}>
              ยืนยัน
            </Button>
          </Space>
        </div>
      </Modal>
    </div>
  );
};
