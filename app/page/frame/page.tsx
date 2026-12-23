"use client";
import React from "react";

export default function page() {
  return <div>page</div>;
}

// import {
//   Button,
//   Card,
//   Collapse,
//   Divider,
//   Spin,
//   TablePaginationConfig,
//   message,
// } from "antd";
// import React, { useEffect, useState } from "react";
// import {
//   ITCustomer,
//   ITTransport,
//   ITTransportForm,
//   TdataTransport,
//   TdataTransportCreateDto,
//   TdataTransportUpdateDto,
//   TmanagementData,
// } from "./common";
// import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
// import { FrameTable } from "./components/frame-table";
// import { FrameFilter } from "./components/frame-filter";
// import { useForm } from "antd/es/form/Form";
// import TransportServices from "./services/index.service";
// import { FrameDetails } from "./components/frame-details";
// import { TdataBill } from "../bill/common";

// export default function Page() {
//   const useAxiosAuth = UseAxiosAuth();
//   const transportServices = TransportServices(useAxiosAuth);
//   const [form] = useForm();
//   const [formFilter] = useForm();
//   const [customerList, setCustomerList] = useState<ITCustomer[]>([]);
//   const [billsList, setBillsList] = useState<TdataBill[]>([]);
//   const [managementData, setManagementData] = useState<TmanagementData>({
//     pagination: {
//       total: 0,
//       current: 1,
//       pageSize: 10,
//     },
//     params: {},
//     titleModal: "",
//     loading: true,
//     statusModal: false,
//     dataTransport: [],
//     dataTransportCount: 0,
//   });
//   const [transpotLineManage, setTranspotLineManage] = useState<
//     | {
//         tptlId: string;
//         transpotLine: ITTransport[];
//       }
//     | undefined
//   >();
//   const [transportDetailId, setTransportDetailId] = useState<
//     string | undefined
//   >(undefined);
//   useEffect(() => {
//     if (managementData.loading) featchData();
//   }, [managementData.loading]);

//   const featchData = async () => {
//     const skip =
//       (Number(managementData.pagination.current) - 1) *
//       Number(managementData.pagination.pageSize);
//     const take = Number(managementData.pagination.pageSize);
//     const resTransportAll = await transportServices.findTransports(
//       managementData.params,
//       skip,
//       take
//     );
//     setManagementData({
//       ...managementData,
//       loading: false,
//       dataTransport: resTransportAll.data,
//       dataTransportCount: resTransportAll.total,
//     });
//   };

//   const onClickModal = async (
//     status: "create" | "edit",
//     record: TdataTransport | null
//   ) => {
//     if (status === "edit") {
//       form.setFieldsValue(record);
//     }
//     setManagementData({
//       ...managementData,
//       statusModal: true,
//       titleModal: status,
//     });
//   };

//   const onCancelModal = async () => {
//     form.resetFields();
//     setManagementData({ ...managementData, statusModal: false });
//   };

//   const onFinish = async (event: TdataTransportUpdateDto) => {
//     if (managementData.titleModal === "edit") {
//       await transportServices
//         .updateTransport(String(event.tptlId), {
//           ...event,
//           updatedAt: new Date(),
//         })
//         .then(({ data, err }) => {
//           message.success("บันทึกแล้ว");
//         })
//         .catch((err) => {
//           console.log(err);
//           message.error(err?.response?.data?.message || "บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง");
//         });
//     } else {
//       await transportServices
//         .createTransport(event)
//         .then((response) => {
//           message.success("บันทึกแล้ว");
//         })
//         .catch((err) => {
//           console.log(err);
//           message.error(err?.response?.data?.message || "บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง");
//         });
//     }
//     form.resetFields();
//     setManagementData({ ...managementData, loading: true, statusModal: false });
//   };

//   const onFilter = async (event: TdataTransportCreateDto) => {
//     const filter = { name: { contains: event.name } };
//     setManagementData({
//       ...managementData,
//       params: filter,
//       loading: true,
//     });
//   };

//   const onChangePagination = (pagination: TablePaginationConfig) => {
//     setManagementData({
//       ...managementData,
//       pagination: { ...pagination },
//       loading: true,
//     });
//   };

//   async function onSaveRoadMap(
//     transpotId: string,
//     trabspotLine: ITTransportForm[]
//   ): Promise<void> {
//     const form = trabspotLine.map((data, index) => ({
//       cusId: data.cusId,
//       level: index + 1,
//       cusName: data.cusName,
//       tptlId: transpotId,
//     }));
//     await transportServices
//       .setTranspotLine(transpotId, form)
//       .then(({ data, err }) => {
//         message.success("บันทึกแล้ว");
//         onManageLine(transpotId);
//       })
//       .catch((err) => {
//         console.log(err);
//         message.error(err?.response?.data?.message || "บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง");
//       });
//   }

//   async function onManageLine(tptlId: string): Promise<void> {
//     const customers = await transportServices.findCustomerList();

//     const lines = await transportServices.findTransportsLineByTptlId(tptlId);
//     const selectedList = lines.data.map((line) => line.cusId);
//     const customersOpt = customers.filter(
//       (cus) => !selectedList.includes(cus.cusId)
//     );

//     setCustomerList(customersOpt);
//     setTranspotLineManage({ tptlId: tptlId, transpotLine: lines.data });
//   }

//   function onCloseModallDetail(): void {
//     setTransportDetailId(undefined);
//     setBillsList([]);
//   }
//   async function onShowModalDetail(tptlId: string) {
//     const bills = await transportServices.findBillsByTransportationLine(tptlId);
//     setBillsList(bills);
//     setTransportDetailId(tptlId);
//   }
//   return (
//     <Spin spinning={managementData.loading} size="large">
//       <Card
//         title={
//           <div className="flex justify-start pb-2">
//             <div className=" ont-bold text-2xl">ขึ้นโครง</div>
//           </div>
//         }
//       >
//         <FrameFilter formFilter={formFilter} onFilter={onFilter} />
//       </Card>
//       <Card styles={{ body: { padding: 5 } }} title={`ข้อมูล`}>
//         <FrameTable
//           onClickModal={onClickModal}
//           managementData={managementData}
//           onChangePagination={onChangePagination}
//           onManageLine={onManageLine}
//           onShowModalDetail={onShowModalDetail}
//         />
//       </Card>
//       {transportDetailId && (
//         <FrameDetails
//           transportDetailId={transportDetailId}
//           onCloseModallDetail={onCloseModallDetail}
//           billsList={billsList}
//         />
//       )}
//     </Spin>
//   );
// }
