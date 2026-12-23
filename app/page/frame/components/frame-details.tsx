// import {
//   Button,
//   Card,
//   Form,
//   FormInstance,
//   Input,
//   InputNumber,
//   Modal,
//   Select,
//   Space,
//   Table,
//   TableProps,
// } from "antd";
// import React from "react";
// import { TdataTransportCreateDto, TmanagementData } from "../common";
// import { checkBillStatus } from "@/utils/check-status";
// import { formatDateTime, formatNumberWithCommas } from "@/utils";
// import { TdataBill } from "../../bill/common";

// type Props = {
//   transportDetailId: string;
//   billsList: TdataBill[];
//   onCloseModallDetail: () => void;
// };

// export const FrameDetails: React.FC<Props> = ({
//   transportDetailId,
//   billsList,
//   onCloseModallDetail,
// }) => {
//   const columns: TableProps<TdataBill>["columns"] = [
//     {
//       title: "รหัสลูกค้า",
//       dataIndex: "cusId",
//       key: "cusId",
//     },
//     {
//       title: "ชื่อร้าน",
//       dataIndex: "storeName",
//       key: "storeName",
//     },
//     {
//       title: "การจัดส่ง",
//       dataIndex: "deliveryStatus",
//       key: "deliveryStatus",
//       render: checkBillStatus,
//     },
//     {
//       title: "วันที่",
//       dataIndex: "createdAt",
//       key: "createdAt",
//       render: formatDateTime,
//     },
//     {
//       title: "เลขที่บิล",
//       dataIndex: "billId",
//       key: "billId",
//     },
//     {
//       title: "ยอดรวม",
//       dataIndex: "totalPrice",
//       key: "totalPrice",
//       align: "right",
//       render: formatNumberWithCommas,
//     },
//     {
//       title: "หมายเหตุ",
//       dataIndex: "remark",
//       key: "remark",
//     },
//     {
//       title: "สถานะบิล",
//       dataIndex: "billStatus",
//       key: "billStatus",
//       align: "center",
//       render: checkBillStatus,
//     },
//     {
//       title: "รายละเอียด",
//       dataIndex: "billId",
//       key: "billId",
//       render: (billId: number, record: TdataBill) => (
//         <div className=" flex space-x-2">
//           <Button
//             size="small"
//             type="primary"
//             // onClick={() => onClickModal("detail", record)}
//           >
//             รายละเอียด
//           </Button>
//         </div>
//       ),
//     },
//     {
//       title: "#",
//       dataIndex: "billId",
//       key: "billId",
//       render: (billId: number, record: TdataBill) => (
//         <div className=" flex space-x-2">
//           <Button
//             size="small"
//             type="primary"
//             // onClick={() => showConfirm(billId)}
//           >
//             จบบิล
//           </Button>
//         </div>
//       ),
//     },
//   ];
//   return (
//     <Modal
//       open={transportDetailId ? true : false}
//       onCancel={() => onCloseModallDetail()}
//       width={1600}
//       title={"รายละเอียด"}
//     >
//       <Card>
//         <div className=" font-bold"></div>
//         <div className=" grid md:grid-cols-2   gap-2">
//           <div>
//             <Form.Item<TdataTransportCreateDto>
//               label={`เลือกรถ`}
//               name={`name`}
//               className="m-0"
//             >
//               <Select />
//             </Form.Item>
//           </div>
//           <div>
//             <Button type="primary" htmlType="submit">
//               เลือก
//             </Button>
//           </div>
//         </div>
//       </Card>
//       <Card>
//         <div className=" font-bold  mb-4">ข้อมูลบิล</div>
//         <>
//           <div className=" grid md:grid-cols-4   gap-2">
//             <div>
//               <Form.Item<TdataTransportCreateDto>
//                 label={`รหัสบิล`}
//                 name={`name`}
//                 className="m-0"
//               >
//                 <Input />
//               </Form.Item>
//             </div>
//             <div></div>
//             <div></div>
//             <div></div>
//           </div>
//           <div className=" flex justify-end mb-2">
//             <Form.Item className="m-0 pt-1">
//               <Space>
//                 <Button type="primary" htmlType="submit">
//                   ค้นหา
//                 </Button>
//               </Space>
//             </Form.Item>
//           </div>
//           <Table scroll={{ x: "max-content" }} columns={columns} key="billId" dataSource={billsList} />
//         </>
//       </Card>
//     </Modal>
//   );
// };
