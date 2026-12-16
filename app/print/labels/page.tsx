"use client";
// ป้ายบาร์โค้ดสินค้า — ข้อมูลมาจากหน้าสินค้า (POST /barcodes/labels → sessionStorage "master.labels")
// อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ · ขนาดป้ายเริ่มต้น 50×30 มม. (สติกเกอร์ทั่วไป) ปรับได้ก่อนพิมพ์
import { tr } from "@/app/lib/pif/i18n";
import { QRCode } from "antd";
import { useEffect, useState } from "react";
import { Ean13, isEan13 } from "@/app/lib/pif/master";

interface Label {
  unitId: string;
  barcode: string;
  kind: string;
  productCode: string;
  legacyCode?: string | null;
  nameTh: string;
  unit: string;
  copies: number;
}

export default function LabelsPrint() {
  const [labels, setLabels] = useState<Label[] | null>(null);
  const [w, setW] = useState(50);
  const [h, setH] = useState(30);
  useEffect(() => {
    try {
      setLabels(JSON.parse(sessionStorage.getItem("master.labels") || "[]"));
    } catch {
      setLabels([]);
    }
    document.title = tr("ป้ายบาร์โค้ด");
  }, []);

  if (!labels) return null;
  if (!labels.length) return <div style={{ padding: 40, fontFamily: "sans-serif" }}>{tr("ไม่มีป้ายให้พิมพ์ — กลับไปเลือกจากหน้าสินค้า")}</div>;
  const all = labels.flatMap((l) => Array.from({ length: l.copies }, (_, i) => ({ ...l, key: `${l.unitId}-${i}` })));

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <style>{`
        @media print { .no-print { display: none !important; } body { margin: 0; } @page { size: ${w}mm ${h}mm; margin: 0; } .label { page-break-after: always; border: none !important; margin: 0 !important; } }
        .label { width: ${w}mm; height: ${h}mm; box-sizing: border-box; padding: 1.5mm 2mm; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; border: 1px dashed #bbb; margin: 4px; background: #fff; }
        .label svg { max-width: 100%; height: auto; }
      `}</style>
      <div className="no-print" style={{ padding: 12, borderBottom: "1px solid #eee", display: "flex", gap: 12, alignItems: "center" }}>
        <b>{tr("ป้ายบาร์โค้ด {0} ดวง", all.length)}</b>
        <label>{tr("กว้าง (มม.)")} <input type="number" value={w} min={20} max={120} onChange={(e) => setW(Number(e.target.value) || 50)} style={{ width: 60 }} /></label>
        <label>{tr("สูง (มม.)")} <input type="number" value={h} min={15} max={100} onChange={(e) => setH(Number(e.target.value) || 30)} style={{ width: 60 }} /></label>
        <button onClick={() => window.print()} style={{ padding: "6px 16px" }}>{tr("พิมพ์")}</button>
        <span style={{ color: "#888", fontSize: 12 }}>{tr("เครื่องพิมพ์สติกเกอร์: ตั้งขนาดกระดาษให้ตรงกับป้าย และปิด header/footer ของเบราว์เซอร์")}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", padding: 8 }}>
        {all.map((l) => (
          <div className="label" key={l.key}>
            <div style={{ fontSize: 9, lineHeight: 1.15, width: "100%", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {l.nameTh}
            </div>
            {isEan13(l.barcode) ? <Ean13 code={l.barcode} module={1.4} height={Math.max(20, h * 1.6)} /> : <QRCode value={l.barcode} size={Math.max(48, h * 2.2)} bordered={false} />}
            <div style={{ fontSize: 8, display: "flex", justifyContent: "space-between", width: "100%" }}>
              <span>{l.productCode}{l.legacyCode ? ` / ${l.legacyCode}` : ""}</span>
              <b>{l.unit}</b>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
