"use client";
// ค้นหาเรื่องคืน (§26): RT, SR, เลขรับเรื่องบริษัท, เลข CN, ลูกค้า, รหัสสินค้า, ล็อต, บิล
import { Empty, Input, List, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { dateTime, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { CNC_STATUS, SR_STATUS, tag } from "@/app/lib/pif/returns-ui";

export default function SearchPage() {
  const api = usePif();
  const [res, setRes] = useState<any>(null);
  const search = async (q: string) => setRes(q.trim().length >= 2 ? await run(api.returns.get("/search", { params: { q } })) : null);
  const empty = res && !res.rts.length && !res.srs.length && !res.credits.length;
  return (
    <div>
      <PageCard title="ค้นหาเรื่องคืน">
        <Input.Search allowClear enterButton="ค้นหา" size="large" placeholder="เลข RT / SR / เลขรับเรื่องของบริษัท / เลข CN / ชื่อร้าน / รหัสสินค้า / ล็อต / เลขบิล" onSearch={search} />
      </PageCard>
      {empty && <PageCard title=" "><Empty description="ไม่พบ" /></PageCard>}
      {res?.rts.length > 0 && (
        <PageCard title={`ใบรับคืน (${res.rts.length})`}>
          <List dataSource={res.rts} renderItem={(r: any) => (
            <List.Item><Link href={`/page/returns/rt/${r.id}`}>{r.no}</Link>&nbsp;· {r.cusName} · {dateTime(r.receivedAt)} · {r.lines.length} บรรทัด {r.closedAt ? <Tag color="green">ปิดแล้ว</Tag> : null}</List.Item>
          )} />
        </PageCard>
      )}
      {res?.srs.length > 0 && (
        <PageCard title={`ใบส่งคืนบริษัท (${res.srs.length})`}>
          <List dataSource={res.srs} renderItem={(s: any) => (
            <List.Item><Link href={`/page/returns/supplier?sr=${s.id}`}>{s.no}</Link>&nbsp;· {s.supplierName}{s.ackNo ? ` · เลขรับเรื่อง ${s.ackNo}` : ""} {tag(SR_STATUS, s.status)}</List.Item>
          )} />
        </PageCard>
      )}
      {res?.credits.length > 0 && (
        <PageCard title={`CN ลูกค้า (${res.credits.length})`}>
          <List dataSource={res.credits} renderItem={(c: any) => (
            <List.Item>{c.no || c.draftNo} · {c.cusName} · {money(c.amount)} {tag(CNC_STATUS, c.status)}{c.rtId && <Link href={`/page/returns/rt/${c.rtId}`}>&nbsp;ดูเรื่องคืน</Link>}</List.Item>
          )} />
          <Typography.Text type="secondary">จัดการ CN ที่หน้า CN ลูกค้า</Typography.Text>
        </PageCard>
      )}
    </div>
  );
}
