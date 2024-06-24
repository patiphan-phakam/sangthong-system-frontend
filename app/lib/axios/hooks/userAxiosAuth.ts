import { axiosUser,  } from "../axios";
// import { useSession, signOut } from "next-auth/react";
import { useEffect } from "react";
// import { useRefreshToken } from "./useRefreshToken";
import { message } from "antd";
import config from "@/config";
// import { Session } from "next-auth";

// export const useAxiosUser = () => {
//     const { data: session } = useSession();
//     useEffect(() => {
//       const requestIntercept = axiosUser.interceptors.request.use(
//         (config) => {
//           if (!config.headers["Authorization"]) {
//             config.headers["Authorization"] = `Bearer ${session?.accessToken}`;
//           }
//           return config;
//         },
//         (error) => {
//           Promise.reject(error);
//         }
//       );
//       const responseIntercept = axiosUser.interceptors.response.use(
//         (response) => response,
//         async (error) => {
//           const prevRequest = error.config;
//           if (error.response.status === 403 && !prevRequest.sent) {
//             prevRequest.sent = true;
//             prevRequest.headers["Authorization"] = `Bearer ${session?.accessToken}`;
//             message.error("หมดอายุการใช้งาน กรุณาเข้าสู่ระบบ");
//             signOut();
//             return axiosUser(prevRequest);
//           }
  
//           Promise.reject(error);
//         }
//       );
//       return () => {
//         axiosUser.interceptors.request.eject(requestIntercept);
//         axiosUser.interceptors.response.eject(responseIntercept);
//       };
//     }, [session]);
  
//     return axiosUser;
//   };