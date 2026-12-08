"use client";
// สินค้าคืนค้างของบริษัท ในหน้าลิงก์ผู้แทน — ต้องกดยืนยันว่าดูแล้วก่อนส่งคำตอบ PO
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Image, message, Space, Table, Tag, Typography } from "antd";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";

const api = axios.create({ baseURL: "/svc/purchasing/public" });
const STATUS: Record<string, [string, string]> = {
  wait_supplier: [tr("รอส่งให้บริษัท"), "orange"],
  at_supplier: [tr("ส่งบริษัทแล้ว"), "blue"],
  supplier_ack: [tr("บริษัทรับเรื่อง"), "geekblue"],
  supplier_decided: [tr("บริษัทแจ้งผลแล้ว รอของ/เครดิต"), "purple"],
  wait_customer_choice: [tr("บริษัทไม่รับ รอร้านค้าเลือก"), "red"],
};

export function RepReturnsCard({ token }: { token: string }) {
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.get(`/rep-returns/${token}`).then((r) => setData(r.data)).catch(() => setData({ available: false, rows: [], acked: true }));
  }, [token]);
  useEffect(load, [load]);
  const names = useProductNames((data?.rows || []).map((r: any) => r.proId));
  const ack = async () => {
    setBusy(true);
    try {
      await api.post(`/rep-returns/${token}/ack`, { lineIds: data.rows.map((r: any) => r.lineId) });
      message.success(tr("บันทึกการยืนยันแล้ว"));
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("บันทึกไม่ได้"));
    }
    setBusy(false);
    load();
  };
  if (!data) return null;
  if (!data.available) return <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("ยังดึงรายการสินค้าคืนไม่ได้ ลองรีเฟรชอีกครั้ง")} />;
  return (
    <Card style={{ marginBottom: 12 }} title={tr("สินค้าคืนที่ค้างกับบริษัทของคุณ ({0})", data.rows.length)}>
      {!data.rows.length ? (
        <Typography.Text type="secondary">{tr("ไม่มีสินค้าคืนค้าง")}</Typography.Text>
      ) : (
        <>
          {!data.acked && <Alert style={{ marginBottom: 8 }} type="warning" showIcon message={tr("กรุณาตรวจรายการ แล้วกดยืนยันว่าดูแล้ว ก่อนรับออเดอร์ / ส่งคำตอบ PO")} />}
          <Table
            rowKey="lineId"
            size="small"
            pagination={false}
            scroll={{ x: 900 }}
            dataSource={data.rows}
            columns={[
              { title: tr("รับคืนเมื่อ"), width: 130, render: (_, r: any) => <>{dateTime(r.receivedAt)}<div>{r.rtNo}</div></> },
              { title: tr("ร้านที่ส่งคืน"), width: 150, dataIndex: "shopName" },
              { title: tr("สินค้า"), width: 200, render: (_, r: any) => <>{names[r.proId] || r.proId}<div style={{ fontSize: 12, color: "#888" }}>{tr("ล็อต")}{" "}{r.lotNo || "-"}{" "}{tr("· หมดอายุ")}{" "}{day(r.expDate)}<br />{r.reason}</div></> },
              { title: tr("จำนวน"), width: 90, align: "right", render: (_, r: any) => `${qty(r.qtyBase / (r.unitNum || 1))} ${r.unitName || ""}` },
              { title: tr("ราคาทุน"), width: 90, align: "right", render: (_, r: any) => (r.cost === null ? "-" : money(r.cost)) },
              { title: tr("สถานะ"), width: 150, render: (_, r: any) => <><Tag color={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0] || r.status}</Tag>{r.srNo && <div style={{ fontSize: 12 }}>{r.srNo}</div>}</> },
              { title: tr("รูป (กดเพื่อขยาย)"), width: 200, render: (_, r: any) => (r.photoIds.length ? <Image.PreviewGroup><Space size={4} wrap>{r.photoIds.map((id: string) => <Image key={id} width={48} height={48} style={{ objectFit: "cover" }} src={`/svc/purchasing/public/rep-returns/${token}/photos/${id}`} alt="" />)}</Space></Image.PreviewGroup> : "-") },
            ]}
          />
          <div style={{ marginTop: 12 }}>
            {data.acked ? <Tag color="green">{tr("ยืนยันว่าดูแล้ว")}</Tag> : <Button type="primary" loading={busy} onClick={ack}>{tr("ยืนยันว่าดูรายการสินค้าคืนแล้ว")}</Button>}
          </div>
        </>
      )}
    </Card>
  );
}
