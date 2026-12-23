"use client";
// ใบแจ้งซ่อม/ใบซ่อม 1 ใบ: อนุมัติ (repair.approve) → บันทึกอู่/รายการ/ยอด/ใบเสร็จ → ส่งซ่อม (รถสถานะซ่อม) → ซ่อมเสร็จ (+ นับรอบบำรุงใหม่)
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Descriptions, Drawer, Input, InputNumber, Modal, Select, Space, Table, Tag } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { FleetFiles, FleetUpload, REPAIR_STATUS, fmtDateTime, fmtNum, useFleetSettings } from "@/app/lib/pif/fleet-ui";

const KIND: Record<string, string> = { part: tr("อะไหล่"), labor: tr("ค่าแรง"), other: tr("อื่น ๆ") };

export function RepairDrawer({ id, onClose }: { id?: string; onClose: (changed?: boolean) => void }) {
  const api = usePif();
  const { can } = usePerms("fleet");
  const { settings } = useFleetSettings();
  const r = useLoad<any>(() => (api.ready && id ? api.fleet.get(`/repairs/${id}`) : null), [api, id]);
  const [shop, setShop] = useState<string>();
  const [lines, setLines] = useState<any[]>([]);
  const [receiptIds, setReceiptIds] = useState<string[]>([]);
  const [note, setNote] = useState<string>();
  const [changed, setChanged] = useState(false);
  const x = r.data;
  useEffect(() => {
    if (!x) return;
    setShop(x.shop || undefined);
    setLines(Array.isArray(x.lines) ? x.lines : []);
    setReceiptIds(x.receiptIds || []);
    setNote(x.note || undefined);
  }, [x]);
  const open = !!id;
  const closed = x && ["done", "rejected", "cancelled"].includes(x.status);
  const editable = x && !closed && ["approved", "in_repair"].includes(x.status) && can("repair.manage");
  const total = lines.reduce((s, l) => s + Number(l.qty || 0) * Number(l.price || 0), 0);

  const decide = (approve: boolean) => {
    let reason = "";
    Modal.confirm({
      title: approve ? tr("อนุมัติซ่อม {0}?", x.no) : tr("ไม่อนุมัติ {0}", x.no),
      content: <Input.TextArea rows={2} placeholder={approve ? tr("หมายเหตุ (ถ้ามี)") : tr("เหตุผลที่ไม่อนุมัติ")} onChange={(e) => (reason = e.target.value)} />,
      okText: approve ? tr("อนุมัติ") : tr("ไม่อนุมัติ"),
      okButtonProps: { danger: !approve },
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (await run(api.fleet.post(`/repairs/${x.id}/decide`, { approve, note: reason || undefined }), approve ? tr("อนุมัติแล้ว") : tr("ไม่อนุมัติแล้ว"))) { setChanged(true); r.reload(); }
      },
    });
  };
  const save = async (status?: string, extra: any = {}) => {
    const body: any = { shop, lines: lines.filter((l) => l.desc), receiptIds, note, ...extra };
    if (status) body.status = status;
    if (await run(api.fleet.patch(`/repairs/${x.id}`, body), status === "done" ? tr("ปิดงานซ่อมแล้ว") : status === "in_repair" ? tr("ส่งซ่อมแล้ว — รถสถานะซ่อม") : tr("บันทึกแล้ว"))) { setChanged(true); r.reload(); }
  };
  const finish = () => {
    let items: string[] = [];
    let mileage: number | null = null;
    Modal.confirm({
      title: tr("ซ่อมเสร็จ — รถกลับมาใช้งาน"),
      width: 520,
      content: (
        <Space direction="vertical" style={{ width: "100%" }}>
          <div>{tr("งานนี้มีการบำรุงตามรอบด้วยไหม (นับรอบใหม่ให้)")}</div>
          <Checkbox.Group options={(settings?.items || []).filter((i: any) => i.active).map((i: any) => ({ value: i.id, label: i.name }))} onChange={(v) => (items = v as string[])} />
          <InputNumber min={0} placeholder={tr("เลขไมล์ตอนรับรถ")} style={{ width: "100%" }} onChange={(v) => (mileage = v as number)} />
        </Space>
      ),
      okText: tr("ปิดงานซ่อม"),
      cancelText: tr("ยกเลิก"),
      onOk: () => save("done", { maintenanceItemIds: items, mileage, confirm: true }),
    });
  };

  return (
    <Drawer open={open} width={760} onClose={() => { onClose(changed); setChanged(false); }} title={x ? <Space>{x.no}<Tag color={REPAIR_STATUS[x.status]?.color}>{REPAIR_STATUS[x.status]?.label}</Tag></Space> : tr("ใบแจ้งซ่อม")}
      extra={x && (
        <Space>
          {x.status === "pending" && can("repair.approve") && <><Button danger onClick={() => decide(false)}>{tr("ไม่อนุมัติ")}</Button><Button type="primary" onClick={() => decide(true)}>{tr("อนุมัติ")}</Button></>}
          {x.status === "approved" && can("repair.manage") && <Button type="primary" onClick={() => save("in_repair")}>{tr("ส่งซ่อม")}</Button>}
          {["approved", "in_repair"].includes(x.status) && can("repair.manage") && <Button type="primary" onClick={finish}>{tr("ซ่อมเสร็จ")}</Button>}
          {["pending", "approved"].includes(x.status) && can("repair.manage") && <Button onClick={() => save("cancelled")}>{tr("ยกเลิกใบ")}</Button>}
        </Space>
      )}>
      {x && (
        <Space direction="vertical" style={{ width: "100%" }} size={12}>
          {x.status === "pending" && !can("repair.approve") && <Alert type="info" showIcon message={tr("รอผู้มีสิทธิ์อนุมัติ")} />}
          <Descriptions size="small" column={2} bordered>
            <Descriptions.Item label={tr("รถ")}>{x.vehicle?.name} {x.vehicle?.registration}</Descriptions.Item>
            <Descriptions.Item label={tr("เลขไมล์")}>{fmtNum(x.mileage)}</Descriptions.Item>
            <Descriptions.Item label={tr("แจ้งโดย")}>{x.reportedBy} · {fmtDateTime(x.reportedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("อนุมัติ")}>{x.decidedBy ? `${x.decidedBy} · ${fmtDateTime(x.decidedAt)}` : "-"}{x.decisionNote ? ` — ${x.decisionNote}` : ""}</Descriptions.Item>
            <Descriptions.Item label={tr("อาการ")} span={2}>{x.symptom}</Descriptions.Item>
            <Descriptions.Item label={tr("ช่วงซ่อม")} span={2}>{fmtDateTime(x.startAt)} → {fmtDateTime(x.endAt)}</Descriptions.Item>
          </Descriptions>
          <FleetFiles ids={x.photoIds} size={72} />
          <h4 style={{ margin: 0 }}>{tr("ใบซ่อม")}</h4>
          <Input placeholder={tr("อู่ / ร้าน")} value={shop} onChange={(e) => setShop(e.target.value)} disabled={!editable} maxLength={120} />
          <Table scroll={{ x: "max-content" }} size="small" rowKey={(_, i) => String(i)} pagination={false} dataSource={lines}
            columns={[
              { title: tr("รายการ"), render: (_, l: any, i) => <Input size="small" value={l.desc} disabled={!editable} onChange={(e) => setLines(lines.map((y, j) => (j === i ? { ...y, desc: e.target.value } : y)))} /> },
              { title: tr("ชนิด"), width: 110, render: (_, l: any, i) => <Select size="small" value={l.kind || "part"} disabled={!editable} style={{ width: 100 }} options={Object.entries(KIND).map(([value, label]) => ({ value, label }))} onChange={(v) => setLines(lines.map((y, j) => (j === i ? { ...y, kind: v } : y)))} /> },
              { title: tr("จำนวน"), width: 90, render: (_, l: any, i) => <InputNumber size="small" min={0} value={l.qty} disabled={!editable} onChange={(v) => setLines(lines.map((y, j) => (j === i ? { ...y, qty: v } : y)))} /> },
              { title: tr("ราคา"), width: 110, render: (_, l: any, i) => <InputNumber size="small" min={0} value={l.price} disabled={!editable} onChange={(v) => setLines(lines.map((y, j) => (j === i ? { ...y, price: v } : y)))} /> },
              { title: tr("รวม"), align: "right", width: 100, render: (_, l: any) => fmtNum(Number(l.qty || 0) * Number(l.price || 0), 2) },
              ...(editable ? [{ title: "", width: 40, render: (_: any, __: any, i: number) => <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => setLines(lines.filter((_, j) => j !== i))} /> }] : []),
            ]}
            footer={() => <Space style={{ width: "100%", justifyContent: "space-between" }}>{editable ? <Button size="small" icon={<PlusOutlined />} onClick={() => setLines([...lines, { desc: "", kind: "part", qty: 1, price: 0 }])}>{tr("เพิ่มรายการ")}</Button> : <span />}<b>{tr("รวม {0} บาท", fmtNum(total, 2))}</b></Space>}
          />
          {editable ? <FleetUpload value={receiptIds} onChange={setReceiptIds} label={tr("แนบใบเสร็จ")} /> : <FleetFiles ids={receiptIds} />}
          <Input.TextArea rows={2} placeholder={tr("หมายเหตุ")} value={note} onChange={(e) => setNote(e.target.value)} disabled={!editable} maxLength={2000} />
          {editable && <Button onClick={() => save()}>{tr("บันทึกใบซ่อม")}</Button>}
          {!editable && x.status === "pending" && <Alert type="info" message={tr("บันทึกอู่/รายการได้หลังอนุมัติ")} />}
        </Space>
      )}
    </Drawer>
  );
}
