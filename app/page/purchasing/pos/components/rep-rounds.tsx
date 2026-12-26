"use client";
// ต่อรองกับผู้แทน (spec 4.2): เทียบต้นฉบับ/รอบก่อน/ล่าสุด, ร้านแก้กลับ (พร้อมเหตุผล+รูป), ลำดับเหตุการณ์, ข้อความ/รูปไปกลับ
import { tr } from "@/app/lib/pif/i18n";
import { LinkOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Empty, Input, InputNumber, Modal, Select, Space, Table, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { CompareRounds, LINE_STATUS, MessageBox, PhotoPicker, PoThread, UpFile } from "@/app/lib/pif/po-thread";
import { REP_OPEN } from "./po-actions";
import { RepLinkBox } from "./rep-link";

export function RepRounds({ po, names, reps, canEdit, canLink, canDecide, onChanged }: { po: any; names: Record<string, string>; reps: any[]; canEdit: boolean; canLink: boolean; canDecide: boolean; onChanged: () => void }) {
  const api = usePif();
  const rounds: any[] = po.rounds || [];
  const last = rounds[rounds.length - 1];
  const [linkOpen, setLinkOpen] = useState(false);
  const [counter, setCounter] = useState<any[] | null>(null);
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<UpFile[]>([]);
  const set = (i: number, patch: any) => setCounter((c) => c!.map((y, j) => (j === i ? { ...y, ...patch } : y)));

  const sendBack = async () => {
    if (!counter) return;
    const r = await run(api.purchasing.post(`/pos/${po.id}/rounds`, { lines: counter, note, fileIds: files.map((f) => f.id) }), tr("ส่งกลับให้ผู้แทนแล้ว"));
    if (r) { setCounter(null); setNote(""); setFiles([]); onChanged(); }
  };
  const message = async (text: string, fileIds: string[]) => {
    const r = await run(api.purchasing.post(`/pos/${po.id}/messages`, { text, fileIds }), tr("ส่งข้อความแล้ว"));
    if (r) onChanged();
    return !!r;
  };
  const decide = (e: any) => {
    if (e.status !== "pending" || !canDecide) return null;
    const go = async (action: "accept" | "reject", reason?: string) => { if (await run(api.purchasing.post(`/proposals/${e.id}/decide`, { action, reason }), action === "accept" ? tr("รับข้อเสนอแล้ว") : tr("แจ้งไม่รับแล้ว"))) onChanged(); };
    const reject = () => {
      let reason = "";
      Modal.confirm({
        title: tr("ไม่รับข้อเสนอ: {0}", e.title),
        content: <Input.TextArea rows={3} placeholder={tr("เหตุผลที่ไม่รับ (ผู้แทนเห็น)")} onChange={(x) => (reason = x.target.value)} />,
        okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"),
        onOk: () => go("reject", reason.trim()),
      });
    };
    return <Space style={{ marginTop: 4 }}><Button size="small" type="primary" onClick={() => go("accept")}>{tr("รับข้อเสนอ")}</Button><Button size="small" danger onClick={reject}>{tr("ไม่รับ")}</Button></Space>;
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        {canLink && REP_OPEN.includes(po.status) && <Button icon={<LinkOutlined />} onClick={() => setLinkOpen(true)}>{tr("ลิงก์ให้ผู้แทน")}</Button>}
        {canEdit && po.status === "replied" && last?.by === "rep" && (
          <Button onClick={() => setCounter((last.lines as any[]).map((l) => ({ ...l, reason: "" })))}>{tr("แก้กลับให้ผู้แทน")}</Button>
        )}
        {po.status === "replied" && <Alert type="warning" showIcon message={tr("ผู้แทนแก้กลับมา — ตรวจด้านล่าง แล้วกด 'ยืนยันข้อตกลงกับผู้แทน' หรือ 'แก้กลับให้ผู้แทน'")} />}
      </Space>
      {rounds.length ? <CompareRounds rounds={rounds} names={names} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่ได้ส่งผู้แทน")} />}

      <Typography.Title level={5} style={{ marginTop: 20 }}>{tr("ลำดับเหตุการณ์")}</Typography.Title>
      <PoThread events={po.thread} names={names} proposalActions={decide} />
      {canEdit && REP_OPEN.includes(po.status) && <MessageBox placeholder={tr("ข้อความถึงผู้แทน (ผู้แทนเห็นในลิงก์)")} onSend={message} />}

      <Modal title={tr("ลิงก์ให้ผู้แทน (ไม่ต้อง login)")} open={linkOpen} onCancel={() => setLinkOpen(false)} footer={null} destroyOnClose>
        <RepLinkBox reps={reps} />
      </Modal>

      <Modal title={tr("แก้กลับให้ผู้แทน · รอบ {0}", (last?.no || 0) + 1)} open={!!counter} width={1100} okText={tr("ส่งกลับ")} cancelText={tr("ยกเลิก")} onOk={sendBack} onCancel={() => setCounter(null)} destroyOnClose>
        <Table
          rowKey="key"
          size="small"
          pagination={false}
          scroll={{ x: 900 }}
          dataSource={counter || []}
          columns={[
            { title: tr("สินค้า"), render: (_, x: any) => <>{names[x.proId] || x.proId}<div style={{ fontSize: 12, color: "#888" }}>{x.proId}</div></> },
            { title: tr("หน่วย"), dataIndex: "unitName" },
            { title: tr("จำนวน"), render: (_, x: any, i) => <InputNumber min={0} value={x.qty} onChange={(v) => set(i, { qty: v ?? 0 })} /> },
            { title: tr("ราคา/หน่วย"), render: (_, x: any, i) => <InputNumber min={0} value={x.price} onChange={(v) => set(i, { price: v ?? 0 })} /> },
            { title: tr("วันส่ง"), render: (_, x: any, i) => <DatePicker format="DD/MM/YYYY" value={x.eta ? dayjs(x.eta) : null} onChange={(v) => set(i, { eta: v ? v.format("YYYY-MM-DD") : null })} /> },
            {
              title: tr("สถานะ"),
              render: (_, x: any, i) => (
                <Select value={x.status} style={{ width: 150 }} onChange={(v) => set(i, { status: v })} options={Object.entries(LINE_STATUS).map(([value, s]) => ({ value, label: value === "ok" ? tr("สั่ง") : value === "out" ? tr("ไม่เอา") : s.label }))} />
              ),
            },
            { title: tr("เหตุผลที่แก้"), render: (_, x: any, i) => <Input value={x.reason} maxLength={500} onChange={(e) => set(i, { reason: e.target.value })} /> },
          ]}
        />
        <Input.TextArea style={{ margin: "8px 0" }} rows={2} maxLength={500} placeholder={tr("หมายเหตุถึงผู้แทน")} value={note} onChange={(e) => setNote(e.target.value)} />
        <PhotoPicker files={files} onChange={setFiles} />
      </Modal>
    </div>
  );
}
