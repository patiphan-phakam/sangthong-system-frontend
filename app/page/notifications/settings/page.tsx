"use client";
// ตั้งค่าแจ้งเตือนกลาง (VAL-0010): ตัวเลขวันที่ใช้เตือน · ต่อเรื่อง: เปิด/ปิด, ให้ใครเห็นเพิ่ม (แม้ไม่มีสิทธิ์), ไม่ให้ใครเห็น (แม้มีสิทธิ์)
// ค่าเริ่มต้น = เห็นตามสิทธิ์ของงานนั้นในหน้าตั้งค่าสิทธิ์ของแต่ละระบบ · แก้ได้เฉพาะสิทธิ์ notify.manage
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, InputNumber, Select, Space, Switch, Table, Tag } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { NOTIFY_SERVICE } from "@/app/lib/pif/notify-bell";

interface Rule { off?: boolean; users?: string[]; exclude?: string[] }
interface Kind { key: string; service: string; kind: string; label: string; group: string; open: number; rule: Rule }
interface Param { key: string; label: string; def: number; min: number; max: number; value: number }
interface Settings { params: Param[]; kinds: Kind[]; updatedBy: string | null; updatedAt: string | null }

export default function NotifySettingsPage() {
  const api = usePif();
  const { can, loaded } = usePerms("notify");
  const edit = can("notify.manage");
  const { data, reload } = useLoad<Settings>(() => (api.ready ? api.notify.get("/settings") : null), [api]);
  const [params, setParams] = useState<Record<string, number>>({});
  const [kinds, setKinds] = useState<Record<string, Rule>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!data) return;
    setParams(Object.fromEntries(data.params.map((p) => [p.key, p.value])));
    setKinds(Object.fromEntries(data.kinds.map((k) => [k.key, k.rule])));
  }, [data]);
  const setRule = (key: string, patch: Rule) => setKinds((s) => ({ ...s, [key]: { ...s[key], ...patch } }));
  const save = async () => {
    setSaving(true);
    const r = await run(api.notify.put("/settings", { params, kinds }), tr("บันทึกแล้ว"));
    setSaving(false);
    if (r) reload();
  };
  const users = (v?: string[]) => v || [];
  return (
    <div>
      <PageCard
        title={tr("ตั้งค่าแจ้งเตือน")}
        extra={edit && <Button type="primary" loading={saving} onClick={save}>{tr("บันทึก")}</Button>}
      >
        {loaded && !edit && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ดูได้อย่างเดียว — แก้ได้เฉพาะผู้มีสิทธิ์ตั้งค่าแจ้งเตือน")} />}
        <div style={{ color: "#888", marginBottom: 12 }}>
          {tr("ค่าเริ่มต้น: แต่ละเรื่องเห็นเฉพาะคนที่มีสิทธิ์ทำงานนั้น (ตั้งในหน้าสิทธิ์ของแต่ละระบบ) · เพิ่มรายคน = ให้เห็นแม้ไม่มีสิทธิ์ · ไม่ให้เห็น = ซ่อนจากคนนั้นแม้มีสิทธิ์")}
          {data?.updatedBy && <> · {tr("แก้ล่าสุดโดย {0}", data.updatedBy)}</>}
        </div>
        <Space wrap size="large">
          {(data?.params || []).map((p) => (
            <Space key={p.key} direction="vertical" size={2}>
              <span>{p.label}</span>
              <InputNumber disabled={!edit} min={p.min} max={p.max} value={params[p.key]} onChange={(v) => setParams((s) => ({ ...s, [p.key]: Number(v ?? p.def) }))} addonAfter={tr("วัน")} />
            </Space>
          ))}
        </Space>
      </PageCard>
      <PageCard title={tr("เรื่องที่แจ้งเตือน")}>
        <Table<Kind>
          size="small"
          rowKey="key"
          pagination={false}
          dataSource={data?.kinds || []}
          scroll={{ x: 900 }}
          columns={[
            { title: tr("กลุ่ม"), dataIndex: "group", width: 130, render: (g, k) => <Space size={2} direction="vertical"><span>{g}</span><Tag style={{ marginInlineEnd: 0 }}>{NOTIFY_SERVICE[k.service] || k.service}</Tag></Space> },
            { title: tr("เรื่อง"), dataIndex: "label", render: (l, k) => <span>{l}{k.open > 0 && <Tag color="blue" style={{ marginInlineStart: 6 }}>{tr("ค้าง {0}", k.open)}</Tag>}</span> },
            { title: tr("แจ้งเตือน"), width: 90, render: (_, k) => <Switch disabled={!edit} checked={!kinds[k.key]?.off} onChange={(on) => setRule(k.key, { off: !on })} /> },
            { title: tr("ให้เห็นเพิ่ม (ชื่อผู้ใช้)"), width: 240, render: (_, k) => <Select mode="tags" disabled={!edit || kinds[k.key]?.off} style={{ width: "100%" }} tokenSeparators={[",", " "]} placeholder={tr("พิมพ์ชื่อผู้ใช้ แล้ว Enter")} value={users(kinds[k.key]?.users)} onChange={(v) => setRule(k.key, { users: v })} open={false} /> },
            { title: tr("ไม่ให้เห็น (ชื่อผู้ใช้)"), width: 240, render: (_, k) => <Select mode="tags" disabled={!edit || kinds[k.key]?.off} style={{ width: "100%" }} tokenSeparators={[",", " "]} placeholder={tr("พิมพ์ชื่อผู้ใช้ แล้ว Enter")} value={users(kinds[k.key]?.exclude)} onChange={(v) => setRule(k.key, { exclude: v })} open={false} /> },
          ]}
        />
      </PageCard>
    </div>
  );
}
