"use client";
// สถานะกลางของการโหลดข้อมูล — กำลังโหลด / โหลดไม่สำเร็จ / ไม่มีข้อมูล (ดู docs/ui-guidelines.md)
// ใช้กับผลของ useLoad():
//   <LoadState load={today} empty={<Alert … />}>{(t) => <หน้าจริง t={t} />}</LoadState>
// - กำลังโหลดครั้งแรก → Skeleton (โหลดซ้ำตอนมีข้อมูลแล้ว แสดงข้อมูลเดิมต่อ ไม่กระพริบ)
// - โหลดไม่สำเร็จ → บอกสาเหตุ + ปุ่ม "ลองใหม่" (ไม่เดาว่า "ไม่มีข้อมูล")
// - สำเร็จแต่ไม่มีข้อมูล (null/undefined/[]) หรือ API ตอบ 404 + ส่ง empty มา → empty (ถ้าไม่ส่ง = Empty ของ antd)
//   (404 = "ไม่พบ" เป็นคำตอบปกติ เช่น ยังไม่มีทะเบียนพนักงาน ไม่ใช่โหลดพัง)
import { tr } from "@/app/lib/pif/i18n";
import { ReloadOutlined } from "@ant-design/icons";
import { Button, Empty, Result, Skeleton } from "antd";
import React from "react";

export interface Loadable<T> {
  data: T | undefined;
  loading: boolean;
  error?: string;
  errorStatus?: number;
  reload: () => void;
}

// ไม่มีสิทธิ์ดูหน้านี้ — บอกว่าต้องใช้สิทธิ์อะไร และให้ขอจากใคร (แทนข้อความลอยๆ ว่า "ไม่มีสิทธิ์")
export function NoAccess({ what, perm }: { what: string; perm: string }) {
  return (
    <Result
      status="info"
      title={tr("ไม่มีสิทธิ์ดู{0}", what)}
      subTitle={tr("ต้องใช้สิทธิ์ {0} — ขอได้จากผู้จัดการร้านหรือผู้ดูแลระบบ", perm)}
      style={{ padding: "24px 12px" }}
    />
  );
}

export function LoadError({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <Result
      status="warning"
      title={tr("โหลดข้อมูลไม่สำเร็จ")}
      subTitle={error}
      extra={onRetry && <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>{tr("ลองใหม่")}</Button>}
      style={{ padding: "24px 12px" }}
    />
  );
}

export function LoadState<T>({
  load,
  empty,
  rows = 4,
  children,
}: {
  load: Loadable<T>;
  empty?: React.ReactNode;
  rows?: number;
  children: (data: T) => React.ReactNode;
}) {
  const { data, loading, error, errorStatus, reload } = load;
  const has = data !== undefined && data !== null && !(Array.isArray(data) && data.length === 0);
  if (has) return <>{children(data as T)}</>;
  if (loading) return <Skeleton active paragraph={{ rows }} />;
  if (error && !(errorStatus === 404 && empty)) return <LoadError error={error} onRetry={reload} />;
  return <>{empty ?? <Empty description={tr("ยังไม่มีข้อมูล")} />}</>;
}
