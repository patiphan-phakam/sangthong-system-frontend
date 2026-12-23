"use client";
// API ของ service จัดซื้อ (purchasing) / คลัง (inventory) / การเงิน (finance)
// เรียกผ่าน /svc/<ชื่อ> (rewrite ใน next.config.js) แนบ token ของ core จาก session
import { tr, trMsg } from "@/app/lib/pif/i18n";
import axios, { AxiosInstance } from "axios";
import { message } from "antd";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import config from "@/config";

export type ServiceName = "purchasing" | "inventory" | "finance" | "returns" | "master" | "sales" | "fleet" | "notify" | "hr" | "partner";

export function errorText(e: any): string {
  const m = e?.response?.data?.message;
  if (m) return trMsg(m);
  if (e?.response?.status === 401) return tr("หมดเวลาเข้าสู่ระบบ — กรุณาเข้าสู่ระบบใหม่");
  if (e?.response?.status === 403) return tr("ไม่มีสิทธิ์ทำรายการนี้");
  return e?.message || tr("เกิดข้อผิดพลาด");
}

function make(baseURL: string, token?: string): AxiosInstance {
  const inst = axios.create({ baseURL, headers: { "Content-Type": "application/json" } });
  inst.interceptors.request.use((c) => {
    if (token) c.headers["Authorization"] = `Bearer ${token}`;
    return c;
  });
  return inst;
}

export function usePif() {
  const { data: session } = useSession();
  const token = (session?.user as any)?.accessToken as string | undefined;
  return useMemo(
    () => ({
      purchasing: make("/svc/purchasing", token),
      inventory: make("/svc/inventory", token),
      finance: make("/svc/finance", token),
      returns: make("/svc/returns", token),
      master: make("/svc/master", token),
      sales: make("/svc/sales", token),
      fleet: make("/svc/fleet", token),
      notify: make("/svc/notify", token),
      hr: make("/svc/hr", token),
      partner: make("/svc/partner", token),
      core: make(config.backendUrl, token),
      ready: !!token,
    }),
    [token]
  );
}

// เรียก API แล้วแสดง error เป็นข้อความไทย — คืน undefined ถ้าไม่สำเร็จ
export async function run<T>(p: Promise<{ data: T }>, ok?: string): Promise<T | undefined> {
  try {
    const r = await p;
    if (ok) message.success(ok);
    return r.data;
  } catch (e) {
    message.error(errorText(e));
    return undefined;
  }
}

// โหลดข้อมูลครั้งแรก + reload()
// error = ข้อความเมื่อโหลดไม่สำเร็จ (undefined = สำเร็จ/ยังไม่โหลด), errorStatus = HTTP status — ใช้คู่กับ <LoadState> (load-state.tsx)
// เพื่อแยก "โหลดไม่สำเร็จ" ออกจาก "ไม่มีข้อมูล" (เดิมทั้งคู่ได้ data = undefined เหมือนกัน)
export function useLoad<T>(fn: () => Promise<{ data: T }> | null, deps: any[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);
  const reload = useCallback(async () => {
    const p = fn();
    if (!p) return;
    setLoading(true);
    try {
      const r = await p;
      setData(r.data);
      setError(undefined);
      setErrorStatus(undefined);
    } catch (e) {
      const msg = errorText(e);
      message.error(msg);
      setData(undefined);
      setError(msg);
      setErrorStatus((e as any)?.response?.status);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, loading, error, errorStatus, reload, setData };
}

// สิทธิ์ของผู้ใช้ในแต่ละ service ตามหน้าตั้งค่าสิทธิ์ (ใช้ซ่อนปุ่ม — API ยังตรวจสิทธิ์เองทุกครั้ง)
// can("po.approve") = ทำขั้นนั้นได้ ; ใส่หลายขั้น = ได้อย่างน้อยหนึ่งขั้น
export function usePerms(service: ServiceName) {
  const api = usePif();
  const [me, setMe] = useState<{ username?: string; roles: string[]; permissions: string[]; loaded: boolean }>({ roles: [], permissions: [], loaded: false });
  useEffect(() => {
    if (!api.ready) return;
    api[service]
      .get("/me")
      .then((r) => setMe({ username: r.data.username, roles: r.data.roles || [], permissions: r.data.permissions || [], loaded: true }))
      .catch(() => setMe({ roles: [], permissions: [], loaded: true }));
  }, [api, service]);
  const can = useCallback((...keys: string[]) => keys.some((k) => me.permissions.includes(k)), [me]);
  return { ...me, can };
}
