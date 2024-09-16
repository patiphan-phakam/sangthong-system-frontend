// import { Button, Table, TablePaginationConfig } from "antd";
// import React, { useState } from "react";
// import { TdataTransport, TmanagementData } from "../common";
// import { formatDate } from "@/utils";
// import { FrameDetails } from "./frame-details";

// type Props = {
//   onClickModal: (status: "create" | "edit", record: TdataTransport) => void;
//   onManageLine: (tptlId: string) => void;
//   managementData: TmanagementData;
//   onChangePagination: (pagination: TablePaginationConfig) => void;
//   onShowModalDetail: (tptlId: string) => void;
// };
// export const FrameTable: React.FC<Props> = ({
//   onClickModal,
//   onManageLine,
//   managementData,
//   onChangePagination,
//   onShowModalDetail,
// }) => {
//   const columns: any = [
//     {
//       title: "ลำดับ",
//       dataIndex: "name",
//       key: "name",
//       width: 50,
//       align: "center",
//       render: (id: number, record: TdataTransport, index: number) =>
//         managementData.pagination.current && managementData.pagination.pageSize
//           ? (managementData.pagination.current - 1) *
//               managementData.pagination.pageSize +
//             index +
//             1
//           : "",
//     },
//     {
//       title: "ชื่อสายขนส่ง",
//       dataIndex: "name",
//       key: "name",
//       width: 200,
//     },
//     {
//       title: "ลำดับสาย",
//       dataIndex: "level",
//       key: "level",
//       align: "center",
//       width: 100,
//     },
//     {
//       title: "วันที่สร้าง",
//       dataIndex: "createdAt",
//       key: "createdAt",
//       align: "center",
//       render: (date: string) => formatDate(date),
//       width: 100,
//     },
//     {
//       title: "วันที่แก้ไข",
//       dataIndex: "updatedAt",
//       key: "updatedAt",
//       align: "center",
//       width: 100,
//       render: (date: string) => formatDate(date),
//     },
//     {
//       title: "เส้นทาง",
//       dataIndex: "tptlId",
//       key: "tptlId",
//       align: "center",
//       width: 100,
//       render: (tptlId: string) => (
//         <Button type="link" onClick={() => onShowModalDetail(tptlId)}>
//           แสดง
//         </Button>
//       ),
//     },
//   ];

//   return (
//     <div>
//       <Table
//         size="small"
//         dataSource={managementData.dataTransport}
//         columns={columns}
//         pagination={managementData.pagination}
//         onChange={onChangePagination}
//         rowKey={(data, index?: number) => data.id}
//         scroll={{ x: 750 }}
//       />
//     </div>
//   );
// };
