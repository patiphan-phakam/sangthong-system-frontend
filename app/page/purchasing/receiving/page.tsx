"use client";
// คิวรอรับสินค้า: PO ที่รับได้ + ผู้แทนแจ้งส่งของ + ความคืบหน้ารายบรรทัด + ใบรับ/ใบไม่รับที่ทำไปแล้ว — กดรับ/ไม่รับได้จากหน้านี้ (2026-12-14)
import { tr } from "@/app/lib/pif/i18n";
import { CarOutlined, ReloadOutlined } from "@ant-design/icons";
import { Badge, Button, Card, Empty, Input, Progress, Segmented, Space, Spin, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ReceiveDrawer } from "../pos/components/receive-drawer";
import { RejectDrawer } from "../pos/components/reject-drawer";
import { ReceiptDrawer, REVIEW } from "../receipts/receipt-drawer";

type Filter = "all" | "shipped" | "late" | "partial";

export default function ReceivingQueuePage() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const list = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/receiving/queue", { params: { q: search || undefined } }) : null), [api, search]);
  const [po, setPo] = useState<any>(null);
  const [mode, setMode] = useState<"receive" | "reject" | null>(null);
  const [loadingPo, setLoadingPo] = useState<string>();
  const [receiptId, setReceiptId] = useState<string>();

  const today = dayjs().startOf("day");
  const isLate = (r: any) => r.eta && dayjs(r.eta).isBefore(today);
  const rows = useMemo(() => (list.data || []).filter((r) => (
    filter === "all" ? true
      : filter === "shipped" ? r.shipments.length > 0
      : filter === "late" ? isLate(r)
      : r.progress.done > 0 || r.receipts.length > 0
  )), [list.data, filter]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = (f: Filter) => (list.data || []).filter((r) => (f === "shipped" ? r.shipments.length > 0 : f === "late" ? isLate(r) : r.progress.done > 0 || r.receipts.length > 0)).length;

  // ฟอร์มรับ/ไม่รับใช้ PO เต็ม (ราคา หน่วย ของแถม ผู้ขาย) — โหลดตอนกด
  const open = async (id: string, m: "receive" | "reject") => {
    setLoadingPo(id);
    try {
      const r = await api.purchasing.get(`/pos/${id}`);
      setPo(r.data);
      setMode(m);
    } finally {
      setLoadingPo(undefined);
    }
  };
  const names = useMemo(() => Object.fromEntries((list.data || []).flatMap((r) => r.lines.map((l: any) => [l.proId, l.name || l.proId]))), [list.data]);
  const done = () => { setMode(null); setPo(null); list.reload(); };

  return (
    <PageCard
      title={tr("รอรับสินค้า")}
      extra={<Button icon={<ReloadOutlined />} onClick={list.reload}>{tr("รีเฟรช")}</Button>}
    >
      <Space wrap style={{ marginBottom: 12 }}>
        <Input.Search
          allowClear
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onSearch={setSearch}
          placeholder={tr("ค้นเลขที่ PO / บริษัท / เลขบิล / ชื่อสินค้า")}
          style={{ width: 380 }}
        />
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: tr("ทั้งหมด ({0})", list.data?.length || 0) },
            { value: "shipped", label: tr("ผู้แทนแจ้งส่งแล้ว ({0})", count("shipped")) },
            { value: "late", label: tr("เลยกำหนดส่ง ({0})", count("late")) },
            { value: "partial", label: tr("รับไปบางส่วน ({0})", count("partial")) },
          ]}
        />
      </Space>
      <Spin spinning={list.loading}>
        {!rows.length ? <Empty description={tr("ไม่มี PO ที่รอรับ")} /> : (
          <Space direction="vertical" style={{ width: "100%" }} size={12}>
            {rows.map((r) => {
              const pct = r.progress.lines ? Math.round((r.progress.done / r.progress.lines) * 100) : 0;
              const st = PO_STATUS[r.status];
              return (
                <Card
                  key={r.id}
                  size="small"
                  title={
                    <Space wrap>
                      <Link href={`/page/purchasing/pos/${r.id}`}><b>{r.no}</b></Link>
                      {st && <Tag color={st.color}>{st.label}</Tag>}
                      {r.isRetro && <Tag color="purple">{tr("ไม่มี PO")}</Tag>}
                      <span>{r.supplier?.name}</span>
                      {r.department && <Typography.Text type="secondary">· {r.department}</Typography.Text>}
                      {r.eta && <Tag color={isLate(r) ? "red" : "blue"}>{tr("กำหนดส่ง")} {day(r.eta)}{isLate(r) ? tr(" · เลยกำหนด") : ""}</Tag>}
                      {r.pendingApprovals > 0 && <Tag color="gold">{tr("พักรออนุมัติ {0}", r.pendingApprovals)}</Tag>}
                    </Space>
                  }
                  extra={
                    <Space>
                      {can("receipt.receive") && <Button type="primary" loading={loadingPo === r.id && mode !== "reject"} onClick={() => open(r.id, "receive")}>{tr("รับสินค้า")}</Button>}
                      {can("receipt.reject") && <Button danger loading={loadingPo === r.id && mode === "reject"} onClick={() => open(r.id, "reject")}>{tr("ไม่รับ / ตีกลับ")}</Button>}
                    </Space>
                  }
                >
                  <Space wrap size={24} style={{ marginBottom: 8 }}>
                    <Space>
                      <Progress type="circle" size={42} percent={pct} />
                      <span>{tr("ครบ {0}/{1} รายการ", r.progress.done, r.progress.lines)}</span>
                    </Space>
                    {r.supplier?.minExpiryMonths ? <Typography.Text type="secondary">{tr("อายุขั้นต่ำ {0} เดือน", r.supplier.minExpiryMonths)}</Typography.Text> : null}
                    {r.shipments.map((s: any) => (
                      <Tag key={s.id} icon={<CarOutlined />} color="cyan">
                        {tr("ผู้แทนแจ้งส่ง")} {s.invoiceNo}{s.carrier ? ` · ${s.carrier}` : ""}{s.trackingNo ? ` ${s.trackingNo}` : ""}{s.etaDate ? ` · ${tr("ถึง")} ${day(s.etaDate)}` : ""}
                      </Tag>
                    ))}
                  </Space>
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    dataSource={r.lines}
                    scroll={{ x: 800 }}
                    columns={[
                      { title: tr("สินค้า"), render: (_, l: any) => <>{l.name || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
                      { title: tr("สั่ง"), width: 110, align: "right", render: (_, l: any) => <>{qty(l.orderedBase / (l.unitNum || 1))} {l.unitName}</> },
                      { title: tr("รับแล้ว"), width: 110, align: "right", render: (_, l: any) => qty(l.receivedBase / (l.unitNum || 1)) },
                      { title: tr("ไม่รับ"), width: 90, align: "right", render: (_, l: any) => (l.rejectedBase ? <Typography.Text type="danger">{qty(l.rejectedBase / (l.unitNum || 1))}</Typography.Text> : "-") },
                      { title: tr("ค้างรับ"), width: 110, align: "right", render: (_, l: any) => (l.closed ? <Tag>{tr("ปิดยอด")}</Tag> : l.remainingBase > 0 ? <b>{qty(l.remainingBase / (l.unitNum || 1))}</b> : <Tag color="green">{tr("ครบ")}</Tag>) },
                      { title: tr("กำหนดส่ง"), width: 110, render: (_, l: any) => day(l.eta) },
                    ]}
                  />
                  {(r.receipts.length > 0 || r.rejections.length > 0) && (
                    <Space wrap style={{ marginTop: 8 }}>
                      {r.receipts.map((g: any) => (
                        <Badge key={g.id} count={g.editCount ? tr("แก้ {0}", g.editCount) : 0} color="orange" size="small">
                          <Tag style={{ cursor: "pointer" }} color={REVIEW[g.reviewStatus]?.[1]} onClick={() => setReceiptId(g.id)}>
                            {g.no} · {g.invoiceNo || "-"} · {dateTime(g.receivedAt)} · {REVIEW[g.reviewStatus]?.[0] || g.reviewStatus}
                          </Tag>
                        </Badge>
                      ))}
                      {r.rejections.map((x: any) => (
                        <Tag key={x.id} color="red">{x.no} · {tr("ไม่รับ")} {x.lines} {tr("รายการ")} · {dateTime(x.at)}</Tag>
                      ))}
                    </Space>
                  )}
                </Card>
              );
            })}
          </Space>
        )}
      </Spin>
      <ReceiveDrawer po={po} names={names} open={mode === "receive" && !!po} onClose={() => setMode(null)} onDone={done} />
      <RejectDrawer po={po} names={names} open={mode === "reject" && !!po} onClose={() => setMode(null)} onDone={done} />
      <ReceiptDrawer id={receiptId} open={!!receiptId} onClose={() => setReceiptId(undefined)} onChanged={list.reload} />
    </PageCard>
  );
}
