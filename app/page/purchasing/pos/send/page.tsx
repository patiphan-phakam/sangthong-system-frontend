"use client";
// ส่ง PO ให้ผู้แทน — มาที่นี่ทันทีหลังสร้าง PO (ผู้ใช้ 2026-12-11): ตรวจสิ่งที่ผู้แทนจะเห็น แนบข้อความ/รูป ส่ง แล้วออกลิงก์
import { tr } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined, SendOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Empty, Input, message, Space, Spin, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { day, money, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { PhotoPicker, UpFile } from "@/app/lib/pif/po-thread";
import { useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { RepLinkBox, repsOf } from "../components/rep-link";
import { REP_OPEN } from "../components/po-actions";

export default function SendToRepPage() {
  const ids = (useSearchParams().get("ids") || "").split(",").filter(Boolean).join(",");
  const api = usePif();
  const { can } = usePerms("purchasing");
  const { byId } = useSuppliers();
  const { data: pos, loading, reload } = useLoad<any[]>(() => (api.ready && ids ? Promise.all(ids.split(",").map((id) => api.purchasing.get(`/pos/${id}`))).then((rs) => ({ data: rs.map((r) => r.data) })) : null), [api, ids]);
  const { data: settings } = useLoad<any>(() => (api.ready ? api.purchasing.get("/settings") : null), [api]);
  const names = useProductNames((pos || []).flatMap((p) => p.lines.map((l: any) => l.proId)));
  const [draft, setDraft] = useState<Record<string, { text: string; files: UpFile[] }>>({});
  const [busy, setBusy] = useState(false);
  const of = (id: string) => draft[id] || { text: "", files: [] };
  const set = (id: string, patch: any) => setDraft((d) => ({ ...d, [id]: { ...of(id), ...patch } }));

  if (!ids) return <Empty description={tr("ไม่ได้เลือก PO")} />;
  if (!pos) return <Spin spinning={loading} size="large"><div style={{ height: 300 }} /></Spin>;
  const ready = pos.filter((p) => p.status === "approved");
  const sent = pos.filter((p) => REP_OPEN.includes(p.status));

  const send = async (list: any[]) => {
    setBusy(true);
    let ok = 0;
    for (const p of list) if (await run(api.purchasing.post(`/pos/${p.id}/send`, { text: of(p.id).text.trim() || undefined, fileIds: of(p.id).files.map((f) => f.id) }))) ok++;
    setBusy(false);
    if (ok) message.success(tr("ส่งผู้แทนแล้ว {0} ใบ — ออกลิงก์ให้ผู้แทนด้านล่าง", ok));
    reload();
  };
  // ผู้แทน 1 คนเห็นทุกใบของแผนกตัวเองในลิงก์เดียว → ออกลิงก์ต่อผู้ขาย+แผนก
  const groups = Array.from(new Map(sent.map((p) => [`${p.supplierId}|${p.departmentId || ""}`, p])).values()).map((p) => ({ p, list: sent.filter((x) => x.supplierId === p.supplierId && x.departmentId === p.departmentId) }));

  return (
    <div>
      <PageCard
        title={<Space><Link href="/page/purchasing/pos"><ArrowLeftOutlined /></Link>{tr("ส่ง PO ให้ผู้แทน")}</Space>}
        extra={ready.length > 1 && can("po.send") && <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={() => send(ready)}>{tr("ส่งทั้งหมด {0} ใบ", ready.length)}</Button>}
      >
        <Typography.Text type="secondary">{tr("ผู้แทนเปิดลิงก์แล้วแก้จำนวน/ราคา/วันส่ง ใส่เหตุผล เสนอโปร แนบรูป และส่งกลับมาให้เทียบกับต้นฉบับได้ · เหตุผลที่ร้านสั่งเกินแนะนำ ผู้แทนไม่เห็น")}</Typography.Text>
        {settings?.rep_flow === "skip" && <Alert style={{ marginTop: 8 }} type="info" showIcon message={tr("ตอนนี้ระบบตั้งให้ข้ามขั้นส่งผู้แทน (อนุมัติแล้วรับของได้เลย) — ส่งให้ผู้แทนตอบได้ถ้าต้องการ")} />}
      </PageCard>

      {groups.map(({ p, list }) => (
        <PageCard key={p.id} title={<Space wrap>{tr("ลิงก์ให้ผู้แทน")}<span>{p.supplier?.name}</span>{list.map((x) => <Tag key={x.id} color="geekblue">{x.no}</Tag>)}</Space>}>
          {can("replink.manage") ? <RepLinkBox reps={repsOf(byId[p.supplierId], p.departmentId)} /> : <Alert type="info" message={tr("ไม่มีสิทธิ์ออกลิงก์ผู้แทน")} />}
        </PageCard>
      ))}

      {pos.map((p) => (
        <PageCard
          key={p.id}
          title={<Space wrap><Link href={`/page/purchasing/pos/${p.id}`}>{p.no}</Link><Tag color={PO_STATUS[p.status]?.color}>{PO_STATUS[p.status]?.label || p.status}</Tag><span>{p.supplier ? `${p.supplier.code} · ${p.supplier.name}` : ""}</span></Space>}
        >
          <Table scroll={{ x: "max-content" }}
            rowKey="id"
            size="small"
            pagination={p.lines.length > 20 ? { pageSize: 20 } : false}
            dataSource={p.lines}
            columns={[
              { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}{" "}{l.freeOfLineId && <Tag>{tr("ของแถม")}</Tag>}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
              { title: tr("สั่ง"), align: "right", render: (_, l: any) => `${qty(Number(l.qtyBase) / l.unitNum)} ${l.unitName}` },
              { title: tr("แถม"), align: "right", render: (_, l: any) => qty(Number(l.freeBase) / l.unitNum) },
              { title: tr("ราคา/หน่วย"), align: "right", render: (_, l: any) => money(Number(l.netPrice) * l.unitNum) },
              { title: tr("วันส่ง"), dataIndex: "eta", render: day },
            ]}
          />
          <div style={{ margin: "8px 0" }}>{tr("ยอดสุทธิ (ก่อน VAT)")}: <b>{money(p.totals?.total)}</b>{p.note && <> · {tr("หมายเหตุถึงผู้ขาย")}: {p.note}</>}</div>
          {p.status === "approved" && can("po.send") ? (
            <Card size="small">
              <Space direction="vertical" style={{ width: "100%" }}>
                <Input.TextArea rows={2} maxLength={2000} value={of(p.id).text} onChange={(e) => set(p.id, { text: e.target.value })} placeholder={tr("ข้อความถึงผู้แทน (ถ้ามี)")} />
                <Space wrap>
                  <PhotoPicker files={of(p.id).files} onChange={(files) => set(p.id, { files })} />
                  <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={() => send([p])}>{tr("ส่งให้ผู้แทน")}</Button>
                </Space>
              </Space>
            </Card>
          ) : p.status === "draft" || p.status === "pending_approval" ? (
            <Alert type="warning" showIcon message={p.status === "draft" ? tr("ยังเป็นร่าง — ส่งอนุมัติก่อนจึงส่งผู้แทนได้") : tr("รออนุมัติก่อน จึงส่งผู้แทนได้")} action={<Link href={`/page/purchasing/pos/${p.id}`}><Button size="small">{tr("เปิดใบนี้")}</Button></Link>} />
          ) : REP_OPEN.includes(p.status) ? (
            <Alert type="success" showIcon message={tr("ส่งให้ผู้แทนแล้ว")} action={<Link href={`/page/purchasing/pos/${p.id}`}><Button size="small">{tr("ดูการโต้ตอบ")}</Button></Link>} />
          ) : null}
        </PageCard>
      ))}
    </div>
  );
}
