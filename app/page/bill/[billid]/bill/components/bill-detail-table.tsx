import {
  Button,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Image,
} from "antd";
import React from "react";
import {
  TdataBillWithDrawDetail,
  TmanagementDataDetail,
} from "../../../common";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";

type Props = {
  managementData: TmanagementDataDetail;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const BillDetailTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
}) => {
  console.log(managementData.dataBillWithDrawDetail);
  const columns: TableProps<TdataBillWithDrawDetail>["columns"] = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
    },
    {
      title: "สถานะ",
      dataIndex: "status",
      key: "status",
      width: "5%",
      render: (value, record, index) =>
        value === "COMPLETE" ? (
          <CheckCircleFilled style={{ color: "green" }} />
        ) : (
          <CloseCircleFilled style={{ color: "red" }} />
        ),
    },
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
      render: (value, record, index) => (
        <Image
          width={"50%"}
          height={"50%"}
          src={`http://sangthongsaraburi.com/images/products/${record.proImage}`}
        />
      ),
    },
    {
      title: "รหัสสินค้า",
      dataIndex: "proId",
      key: "proId",
      width: "10%",
    },
    {
      title: "ชื่อสินค้า",
      dataIndex: "proName",
      key: "proName",
      width: "10%",
    },
    {
      title: "จำนวน",
      dataIndex: "proNum",
      key: "proNum",
      width: "10%",
    },
    {
      title: "หน่วย",
      dataIndex: "proUnit",
      key: "proUnit",
      width: "10%",
    },
    {
      title: "ราคาต่อหน่วย",
      dataIndex: "proPrice",
      key: "proPrice",
      width: "10%",
    },
    {
      title: "ราคารวมต่อสินค้า",
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
      width: "10%",
    },
    // {
    //   title: "สถานะเช็คของ",
    //   dataIndex: "billId",
    //   width: "20%",
    //   key: "billId",
    //   fixed: "right",
    //   render: (billId: number, record: TdataBillDetail) => (
    //     <div className=" flex space-x-2">
    //       <Space>
    //         <Button size="small" type="primary" href={`bill/${billId}/NEW`}>
    //           เบิกบิล
    //         </Button>
    //         <Button
    //           size="small"
    //           type="primary"
    //           href={`bill/${billId}/INPROGRESS`}
    //         >
    //           เช็คของ
    //         </Button>
    //         <Button size="small" type="primary" href={`bill/${billId}/CLOSE`}>
    //           แพ็กของ
    //         </Button>
    //       </Space>
    //     </div>
    //   ),
    // },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBillWithDrawDetail}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: 1500 }}
    />
  );
};
