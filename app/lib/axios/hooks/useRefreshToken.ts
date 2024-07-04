"use client";

import axios from "@/app/lib/axios/axios";
import { useSession } from "next-auth/react";

export const useRefreshToken = () => {
  const { data: session } = useSession();

  const refreshToken = async () => {
    if (session && session.user) {
      const res = await axios.post("/api/auth/refresh", {
        refreshToken: (session?.user as any).refreshToken,
      });
      if (session) {
        (session?.user as any).accessToken = res.data.accessToken;
        (session?.user as any).refreshToken = res.data.refreshToken;
      }
    }
  };

  return refreshToken;
};
