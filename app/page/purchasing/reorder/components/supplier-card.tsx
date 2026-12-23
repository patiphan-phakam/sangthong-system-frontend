"use client";
// ข้อมูลบริษัทยาของสินค้าที่เลือก + ปุ่มกรองคลิกเดียว (พี่แจ็ค 2026-12-14: เลือกสินค้าแล้วเห็นบริษัท/ผู้แทน กรองเฉพาะเจ้านั้นได้เลย — สั่งทีละเยอะ ไม่อยากกรอกซ้ำ)
import { tr } from "@/app/lib/pif/i18n";
import { CloseOutlined, FilterOutlined, PhoneOutlined } from "@ant-design/icons";
import { Button, Card, Space, Tag, Typography } from "antd";
import { Supplier } from "@/app/lib/pif/pickers";

const PAY: Record<string, string> = { transfer: tr("โอน"), cheque: tr("เช็ค"), cash: tr("เงินสด") };
const small = { fontSize: 12 } as const;

export function SupplierInfo({ sup, departmentId, compact }: { sup: Supplier; departmentId?: string | null; compact?: boolean }) {
  const depts = departmentId ? sup.departments.filter((d) => d.id === departmentId) : sup.departments;
  const shown = compact ? depts.slice(0, 3) : depts;
  return (
    <div style={small}>
      <Space size={[8, 4]} wrap>
        <Typography.Text strong>{sup.code} · {sup.name}</Typography.Text>
        <Tag>{tr("เครดิต {0} วัน", sup.creditDays ?? "-")}</Tag>
        {sup.payMode && <Tag>{tr(PAY[sup.payMode] || sup.payMode)}</Tag>}
        <Tag color={sup.vat === false ? "default" : "blue"}>{sup.vat === false ? tr("ไม่มี VAT") : "VAT 7%"}</Tag>
        {sup.minExpiryMonths ? <Tag>{tr("อายุขั้นต่ำ {0} เดือน", sup.minExpiryMonths)}</Tag> : null}
        {!sup.active && <Tag color="red">{tr("ปิดใช้")}</Tag>}
      </Space>
      {shown.map((d) => (
        <div key={d.id} style={{ marginTop: 4 }}>
          <Typography.Text type="secondary" style={small}>{d.name}: </Typography.Text>
          {d.reps.length ? d.reps.map((r) => (
            <span key={r.id} style={{ marginRight: 10 }}>
              {r.name}
              {r.phone && <> <PhoneOutlined /> <a href={`tel:${r.phone}`}>{r.phone}</a></>}
              {r.lineId && <> · LINE {r.lineId}</>}
            </span>
          )) : <Typography.Text type="secondary" style={small}>{tr("ยังไม่มีผู้แทน")}</Typography.Text>}
        </div>
      ))}
      {compact && depts.length > shown.length && <Typography.Text type="secondary" style={small}>{tr("+ อีก {0} แผนก", depts.length - shown.length)}</Typography.Text>}
    </div>
  );
}

// แถบ "เพิ่งเลือก" — โผล่หลังกรอกจำนวนสินค้าที่ยังไม่ได้กรองบริษัท
export function PickedSupplierBar({ row, sup, onSupplier, onDepartment, onClose }: { row: any; sup?: Supplier; onSupplier: () => void; onDepartment: () => void; onClose: () => void }) {
  if (!row?.supplier) return null;
  return (
    <Card size="small" style={{ marginBottom: 8, borderColor: "#00a191", background: "#f3fbfa" }}>
      <Space align="start" style={{ width: "100%", justifyContent: "space-between" }}>
        <div>
          <Typography.Text type="secondary" style={small}>{tr("เพิ่งเลือก {0} — ของบริษัท", row.name || row.proId)}</Typography.Text>
          {sup ? <SupplierInfo sup={sup} departmentId={row.departmentId} compact /> : <div>{row.supplier.name}{row.department ? ` · ${row.department}` : ""}</div>}
        </div>
        <Space wrap>
          <Button size="small" type="primary" icon={<FilterOutlined />} onClick={onSupplier}>{tr("ดูเฉพาะบริษัทนี้")}</Button>
          {row.departmentId && <Button size="small" icon={<FilterOutlined />} onClick={onDepartment}>{tr("ดูเฉพาะแผนก/ผู้แทนนี้ ({0})", row.department)}</Button>}
          <Button size="small" type="text" icon={<CloseOutlined />} onClick={onClose} />
        </Space>
      </Space>
    </Card>
  );
}

// การ์ดบริษัทที่กำลังกรองอยู่ — อยู่เหนือตาราง ให้เห็นเครดิต/ผู้แทนตลอดตอนสั่ง
export function ActiveSupplierCard({ sup, departmentId, onClear }: { sup?: Supplier; departmentId?: string; onClear: () => void }) {
  if (!sup) return null;
  return (
    <Card size="small" style={{ marginBottom: 8, background: "#fafafa" }}>
      <Space align="start" style={{ width: "100%", justifyContent: "space-between" }}>
        <div>
          <Typography.Text type="secondary" style={small}>{departmentId ? tr("กำลังดูเฉพาะแผนก/ผู้แทน") : tr("กำลังดูเฉพาะบริษัท")}</Typography.Text>
          <SupplierInfo sup={sup} departmentId={departmentId} />
        </div>
        <Button size="small" icon={<CloseOutlined />} onClick={onClear}>{tr("ดูทุกบริษัท")}</Button>
      </Space>
    </Card>
  );
}
