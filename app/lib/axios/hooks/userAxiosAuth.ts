"use client";

import { axiosAuth } from "../axios";
import { signOut, useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRefreshToken } from "./useRefreshToken";
import config from "@/config";

const useAxiosAuth = () => {
  const { data: session } = useSession();
  const refreshToken = useRefreshToken();

  useEffect(() => {
    const requestIntercept = axiosAuth.interceptors.request.use(
      (config) => {
        if (!config.headers["Authorization"]) {
          config.headers["Authorization"] = `Bearer ${
            (session?.user as any).accessToken
          }`;
        }
        return config;
      },
      (error) => {
        Promise.reject(error);
      }
    );

    const responseIntercept = axiosAuth.interceptors.response.use(
      (response) => response,
      async (error) => {
        const prevRequest = error.config;
        if (error.response.status === 401 && !prevRequest.sent) {
          prevRequest.sent = true;
          prevRequest.headers["Authorization"] = `Bearer ${
            (session?.user as any).accessToken
          }`;
          signOut();
          return axiosAuth(prevRequest);
        }
        Promise.reject(error);
      }
    );

    return () => {
      axiosAuth.interceptors.request.eject(requestIntercept);
      axiosAuth.interceptors.response.eject(responseIntercept);
    };
  }, [session]);

  useEffect(() => {
    if (session) {
      const renewTokenTask = setInterval(async () => {
        await refreshToken();
      }, config.refreshTokenIntervalInSeconds * 1000);
      return () => {
        clearTimeout(renewTokenTask);
      };
    }
  }, []);

  return axiosAuth;
};

export default useAxiosAuth;
