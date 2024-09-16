// import {
//   Button,
//   Form,
//   FormInstance,
//   Input,
//   InputNumber,
//   Modal,
//   Space,
// } from "antd";
// import React from "react";
// import { TdataTransportCreateDto, TmanagementData } from "../common";

// type Props = {
//   formFilter: FormInstance;
//   onFilter: (event: TdataTransportCreateDto) => void;
// };

// export const FrameFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
//   return (
//     <Form form={formFilter} onFinish={onFilter} layout="vertical">
//       <div className=" grid md:grid-cols-4   gap-2">
//         <div>
//           <Form.Item<TdataTransportCreateDto>
//             label={`ชื่อสายขนส่ง`}
//             name={`name`}
//             className="m-0"
//           >
//             <Input />
//           </Form.Item>
//         </div>
//         <div></div>
//         <div></div>
//         <div></div>
//       </div>
//       <div className=" flex justify-end">
//         <Form.Item className="m-0 pt-1">
//           <Space>
//             <Button type="primary" htmlType="submit">
//               ค้นหา
//             </Button>
//           </Space>
//         </Form.Item>
//       </div>
//     </Form>
//   );
// };
