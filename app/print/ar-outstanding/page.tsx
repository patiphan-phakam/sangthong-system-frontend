"use client";
// พิมพ์รายงานลูกหนี้ค้างชำระ A4 แนวนอน (VAL-0025 R23-A1) — ตัวกรองมาจาก query ของหน้า /page/ar/outstanding
// API: GET /ar/reports/outstanding (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, day } from "@/app/lib/pif/labels";
import { cleanFilter, OUTSTANDING_FILTERS, OutstandingTable } from "@/app/lib/pif/ar-outstanding";

function Report() {
  const sp = useSearchParams();
  const { status } = useSession();
  const api = usePif();
  const params = cleanFilter(Object.fromEntries(OUTSTANDING_FILTERS.map((k) => [k, sp.get(k) || ""])));
  const { data: d, loading } = useLoad<any>(() => (api.ready ? api.finance.get("/ar/reports/outstanding", { params }) : null), [api, sp.toString()]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => { if (d?.asOf) { document.title = tr("ลูกหนี้ค้างชำระ {0}", d.asOf); } }, [d]); // ดูตัวอย่างก่อน แล้วกดปุ่ม "พิมพ์" เอง
  if (!d) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("โหลดรายงานไม่ได้") : tr("กำลังโหลด…")}</div>;
  const ch: Record<string, string> = { pos: tr("หน้าร้าน"), other: tr("ช่องทางอื่น") };
  const filt = [
    params.q && `${tr("รหัส/ชื่อ")} ${params.q}`,
    params.customerType && `${tr("ประเภท")} ${d.options?.types?.find((x: any) => x.value === params.customerType)?.label || params.customerType}`,
    params.province && `${tr("จังหวัด")} ${params.province}`,
    params.district && `${tr("อำเภอ")} ${params.district}`,
    params.line && `${tr("สาย")} ${params.line}`,
    params.channel && `${tr("ช่องทาง")} ${ch[params.channel] || params.channel}`,
    params.overdue && tr("เฉพาะร้านที่เกินกำหนด"),
  ].filter(Boolean).join(" · ");
  return (
    <div className="sheet">
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("📄 พิมพ์ / บันทึก PDF")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      <div className="head">
        <div><b style={{ fontSize: 16 }}>{tr("คลังยาแสงทองเภสัช")}</b><br />{tr("รายละเอียดลูกหนี้ค้างชำระ (รายบิล)")}</div>
        <div style={{ textAlign: "right" }}>{tr("ณ วันที่ {0}", day(d.asOf))}<br /><span className="muted">{tr("พิมพ์ {0}", dateTime(new Date().toISOString()))}</span></div>
      </div>
      <div className="muted" style={{ margin: "4px 0 8px" }}>{filt || tr("ลูกค้าทั้งหมด")} · {tr("เกินกำหนดนับจากวันครบกำหนด")}</div>
      <OutstandingTable d={d} print />
      <style jsx global>{`
.bar { padding: 8px 0; }
@media print { .bar { display: none; } }
        @page { size: A4 landscape; margin: 10mm; }
        body { margin: 0; font-family: "Sarabun", "Tahoma", sans-serif; color: #000; }
        .sheet { padding: 12px; }
        .head { display: flex; justify-content: space-between; border-bottom: 1px solid #000; padding-bottom: 6px; }
        .muted { color: #666; font-size: 12px; }
        @media print { .sheet { padding: 0; } thead { display: table-header-group; } }
      `}</style>
    </div>
  );
}

export default function ArOutstandingPrint() {
  return <Suspense><Report /></Suspense>;
}
