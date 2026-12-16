"use client";
// ค้นหาเรื่องคืน (§26): RT, SR, เลขรับเรื่องบริษัท, เลข CN, ลูกค้า, รหัสสินค้า, ล็อต, บิล
import { tr } from "@/app/lib/pif/i18n";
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
      <PageCard title={tr("ค้นหาเรื่องคืน")}>
        <Input.Search allowClear enterButton={tr("ค้นหา")} size="large" placeholder={tr("เลข RT / SR / เลขรับเรื่องของบริษัท / เลข CN / ชื่อร้าน / รหัสสินค้า / ล็อต / เลขบิล")} onSearch={search} />
      </PageCard>
      {empty && <PageCard title=" "><Empty description={tr("ไม่พบ")} /></PageCard>}
      {res?.rts.length > 0 && (
        <PageCard title={tr("ใบรับคืน ({0})", res.rts.length)}>
          <List dataSource={res.rts} renderItem={(r: any) => (
            <List.Item><Link href={`/page/returns/rt/${r.id}`}>{r.no}</Link>&nbsp;· {r.cusName} · {dateTime(r.receivedAt)} · {r.lines.length}{" "}{tr("บรรทัด")}{" "}{r.closedAt ? <Tag color="green">{tr("ปิดแล้ว")}</Tag> : null}</List.Item>
          )} />
        </PageCard>
      )}
      {res?.srs.length > 0 && (
        <PageCard title={tr("ใบส่งคืนบริษัท ({0})", res.srs.length)}>
          <List dataSource={res.srs} renderItem={(s: any) => (
            <List.Item><Link href={`/page/returns/supplier?sr=${s.id}`}>{s.no}</Link>&nbsp;· {s.supplierName}{s.ackNo ? tr(" · เลขรับเรื่อง {0}", s.ackNo) : ""} {tag(SR_STATUS, s.status)}</List.Item>
          )} />
        </PageCard>
      )}
      {res?.credits.length > 0 && (
        <PageCard title={tr("CN ลูกค้า ({0})", res.credits.length)}>
          <List dataSource={res.credits} renderItem={(c: any) => (
            <List.Item>{c.no || c.draftNo} · {c.cusName} · {money(c.amount)} {tag(CNC_STATUS, c.status)}{c.rtId && <Link href={`/page/returns/rt/${c.rtId}`}>{tr("&nbsp;ดูเรื่องคืน")}</Link>}</List.Item>
          )} />
          <Typography.Text type="secondary">{tr("จัดการ CN ที่หน้า CN ลูกค้า")}</Typography.Text>
        </PageCard>
      )}
    </div>
  );
}
