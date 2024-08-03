import {
  Button,
  Col,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Spin,
  Table,
  TablePaginationConfig,
  TableProps,
} from "antd";
import React, { useState } from "react";
import {
  TdataBillWithdrawDetailCreate,
  TdataBillWithDrawDetail,
} from "../../common";
import BillServices from "../../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import { TmanageData, TproductData } from "../../../products/product/common";

type Props = {
  formFilter: FormInstance;
  managementProduct: TmanageData;
  setManagementData: (data: TmanageData) => void;
  resetProduct: () => void;
  featchProduct: () => void;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  selectProduct: (row: TproductData, index: number | undefined) => void;
};

export const BillDetailProduct: React.FC<Props> = ({
  formFilter,
  managementProduct,
  setManagementData,
  resetProduct,
  featchProduct,
  onChangePagination,
  selectProduct,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [formSearch] = useForm();
  const [modalConfrim, setModalConfrim] = useState<boolean>(false);
  const [dataSearch, setDataSearch] = useState<TdataBillWithDrawDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [optionProductUnit, setOptionProductUnit] = useState<
    {
      id: number;
      unitId: null;
      orderUnit: number;
      unitName: string;
      unitNum: number;
      unitNumPrice: number;
      unitNumCheck: number;
      createdAt: string;
      updatedAt: null;
      proId: string;
    }[]
  >([]);

  const conFrimSelect = async (bwddId: string) => {
    if (bwddId === undefined) return;
    formFilter.resetFields();
    setModalConfrim(true);
    const data = dataSearch.filter(
      (item: TdataBillWithDrawDetail) => item.bwddId === bwddId
    );
    const resProductUnit = await billServices.findProductUnit(data[0].proId);
    setOptionProductUnit(resProductUnit);
    formFilter.setFieldsValue({
      bwddId: data[0].bwddId,
      billId: data[0].billId,
      proName: data[0].proName,
      proId: data[0].proId,
      proNum: 0,
      proUnit: resProductUnit[0].unitName,
      proPrice: data[0].proPrice,
      proPriceTotal: data[0].proPriceTotal,
      orderNum: data[0].orderNum,
      proNo: data[0].proNo,
    });
  };

  const onSubmitProduct = async (event: TdataBillWithdrawDetailCreate) => {
    // const validationFailReason = await billServices.validateDuplicate(
    //   event.bwddId
    // );
    // if (validationFailReason) {
    //   return message.error(validationFailReason);
    // }
    // await billServices.updateBillWithdrawDetail(event.bwddId, "COMPLETE");
    // setManagementData({
    //   ...managementProduct,
    //   loading: true,
    // });
    // message.success("สำเร็จ");
    // formSearch.resetFields();
    // setDataSearch([]);
    // setModalConfrim(false);
  };

  function showProductModal(): void {
    resetProduct();
    onChangePagination({ total: 0, pageSize: 10, current: 1 });
    setModalConfrim(true);
  }
  function cancelProductModal(): void {
    setModalConfrim(false);
    resetProduct();
  }
  const columns: TableProps<TproductData>["columns"] = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      render: (id, record, index: number) => index + 1,
      width: 10,
    },

    {
      title: "รหัสสินค้า",
      dataIndex: "proId",
      key: "proId",
      width: 20,
    },

    {
      title: "ชื่อสินค้า",
      dataIndex: "nameThai",
      key: "nameThai",
      width: 50,
    },
    // {
    //   title: "ชื่อสินค้า TH",
    //   dataIndex: "indications",
    //   key: "indications",
    //   width: 50,
    // },
  ];
  return (
    <>
      <div className=" flex justify-end">
        <Button type="primary" onClick={showProductModal}>
          เพิ่มสินค้า
        </Button>
      </div>
      <Modal
        width={1200}
        title="ข้อมูลสินค้า"
        open={modalConfrim}
        // onOk={handleOk}
        onCancel={cancelProductModal}
        footer={[]}
      >
        <Table
          loading={managementProduct.loading}
          key={"proId"}
          columns={columns}
          dataSource={managementProduct.dataProduct}
          pagination={managementProduct.pagination}
          onChange={onChangePagination}
          scroll={{ x: 80 }}
          onRow={(record, rowIndex) => {
            function handleSelectPeoduct(
              record: TproductData,
              rowIndex: number | undefined
            ): void {
              selectProduct(record, rowIndex);
              setModalConfrim(false);
              resetProduct();
            }

            return {
              onClick: (event) => handleSelectPeoduct(record, rowIndex), // click row
              // onDoubleClick: (event) => {}, // double click row
              // onContextMenu: (event) => {}, // right button click row
              // onMouseEnter: (event) => {}, // mouse enter row
              // onMouseLeave: (event) => {}, // mouse leave row
            };
          }}
        />
      </Modal>
    </>
  );
};
