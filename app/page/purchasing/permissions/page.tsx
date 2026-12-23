"use client";
// ตั้งค่าสิทธิ์รายขั้นตอนของ จัดซื้อ / คืนสินค้า / การเงิน / คลัง — ใครอยู่บทบาทไหน + บทบาทไหนทำขั้นไหนได้
// แต่ละระบบเก็บสิทธิ์ของตัวเอง (บันทึกแยกแท็บ) มีผลภายในไม่กี่วินาที และเก็บประวัติทุกครั้ง
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, Button, Checkbox, Collapse, Input, Modal, Select, Space, Spin, Table, Tabs, Tag, Typography } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { run, ServiceName, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { dateTime } from "@/app/lib/pif/labels";

const ANY = "*";
const SERVICES: { key: ServiceName; label: string }[] = [
  { key: "purchasing", label: tr("จัดซื้อ / รับสินค้า") },
  { key: "returns", label: tr("คืนสินค้า / CN ลูกค้า") },
  { key: "finance", label: tr("การเงิน") },
  { key: "inventory", label: tr("คลังสินค้า") },
  { key: "master", label: tr("ข้อมูลหลัก (สินค้า/ราคา)") },
  { key: "partner", label: tr("ระบบผู้แทน") },
];

interface Role { key: string; label: string; users: string[] }
interface Perm { key: string; group: string; label: string; roles: string[]; defaults: string[] }
interface State { version: string | null; updatedBy: string | null; roles: Role[]; permissions: Perm[] }
type UserOption = { value: string; label: string };

const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

function History({ service, state }: { service: ServiceName; state: State }) {
  const api = usePif();
  const [rows, setRows] = useState<any[]>();
  useEffect(() => {
    run<any[]>(api[service].get("/permissions/history")).then(setRows);
  }, [api, service, state.version]);
  const roleName = (k: string) => (k === ANY ? tr("ทุกคน") : state.roles.find((r) => r.key === k)?.label || k);
  const permName = (k: string) => state.permissions.find((p) => p.key === k)?.label || k;
  const changes = (obj: any, title: (k: string) => string, item: (v: string) => string) =>
    Object.entries<any>(obj || {}).map(([k, v]) => {
      const add = v.after.filter((x: string) => !v.before.includes(x));
      const del = v.before.filter((x: string) => !v.after.includes(x));
      return (
        <div key={k}>
          {title(k)}: {add.map((x: string) => <Tag key={"+" + x} color="green">+ {item(x)}</Tag>)}
          {del.map((x: string) => <Tag key={"-" + x} color="red">− {item(x)}</Tag>)}
        </div>
      );
    });
  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      rowKey="id"
      loading={!rows}
      dataSource={rows || []}
      pagination={{ pageSize: 10 }}
      locale={{ emptyText: tr("ยังไม่เคยแก้สิทธิ์จากหน้านี้") }}
      columns={[
        { title: tr("เมื่อ"), dataIndex: "at", width: 150, render: dateTime },
        { title: tr("โดย"), dataIndex: "actor", width: 120 },
        {
          title: tr("เปลี่ยน"),
          render: (_, r: any) => (
            <>
              {changes(r.detail?.members, (k) => tr("บทบาท {0}", roleName(k)), (u) => u)}
              {changes(r.detail?.grants, permName, roleName)}
            </>
          ),
        },
      ]}
    />
  );
}

function ServicePermissions({ service, users }: { service: ServiceName; users: UserOption[] }) {
  const api = usePif();
  const [saved, setSaved] = useState<State>();
  const [draft, setDraft] = useState<State>();
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [newRole, setNewRole] = useState("");

  const apply = (s: State) => { setSaved(s); setDraft(JSON.parse(JSON.stringify(s))); };
  const load = useCallback(() => {
    if (!api.ready) return;
    setError(undefined);
    api[service]
      .get("/permissions")
      .then((r) => apply(r.data))
      .catch((e) => setError(e?.response?.data?.message || e.message));
  }, [api, service]);
  useEffect(() => load(), [load]);

  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft]);

  if (error) return <Alert type="warning" showIcon message={error} action={<Button size="small" onClick={load}>{tr("ลองใหม่")}</Button>} />;
  if (!draft || !saved) return <Spin style={{ display: "block", margin: "60px auto" }} />;

  const setUsers = (role: string, list: string[]) => setDraft({ ...draft, roles: draft.roles.map((r) => (r.key === role ? { ...r, users: list.map((x) => x.trim()).filter(Boolean) } : r)) });
  const setGrant = (key: string, roles: string[]) => setDraft({ ...draft, permissions: draft.permissions.map((p) => (p.key === key ? { ...p, roles } : p)) });
  const toggle = (p: Perm, role: string, on: boolean) => setGrant(p.key, on ? [...p.roles, role] : p.roles.filter((r) => r !== role));
  const nobody = (p: Perm) => !p.roles.includes(ANY) && !p.roles.some((r) => draft.roles.find((x) => x.key === r)?.users.length);

  const addRole = () => {
    const key = newRole.trim();
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(key)) return Modal.warning({ title: tr("ชื่อบทบาทใช้ a-z 0-9 _ และขึ้นต้นด้วยตัวอักษร เช่น stock_checker") });
    if (draft.roles.some((r) => r.key === key)) return Modal.warning({ title: tr("มีบทบาทนี้แล้ว") });
    setDraft({ ...draft, roles: [...draft.roles, { key, label: key, users: [] }] });
    setNewRole("");
  };

  const save = async () => {
    setSaving(true);
    const body = {
      version: draft.version,
      members: Object.fromEntries(draft.roles.map((r) => [r.key, r.users])),
      grants: Object.fromEntries(draft.permissions.map((p) => [p.key, p.roles])),
    };
    const r = await run<State>(api[service].put("/permissions", body), tr("บันทึกสิทธิ์แล้ว"));
    setSaving(false);
    if (r) apply(r);
  };
  const confirmSave = () => {
    const empty = draft.permissions.filter(nobody);
    if (!empty.length) return save();
    Modal.confirm({ title: tr("มีขั้นตอนที่ไม่มีใครทำได้"), content: empty.map((p) => p.label).join(", "), okText: tr("บันทึกต่อ"), cancelText: tr("กลับไปแก้"), onOk: save });
  };

  const groups = Array.from(new Set(draft.permissions.map((p) => p.group)));

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      <Space wrap>
        <Button type="primary" disabled={!dirty} loading={saving} onClick={confirmSave}>{tr("บันทึกสิทธิ์")}</Button>
        {dirty && <Button onClick={() => apply(saved)}>{tr("ยกเลิกที่แก้")}</Button>}
        {dirty ? <Tag color="orange">{tr("ยังไม่ได้บันทึก")}</Tag> : <Typography.Text type="secondary">{saved.updatedBy ? tr("แก้ล่าสุดโดย {0}", saved.updatedBy) : tr("ยังใช้ค่าตั้งต้น")}</Typography.Text>}
      </Space>

      <div>
        <Typography.Title level={5}>{tr("1. ใครอยู่ในบทบาทไหน")}</Typography.Title>
        <Table
          size="small"
          rowKey="key"
          pagination={false}
          scroll={{ x: 600 }}
          dataSource={draft.roles}
          columns={[
            { title: tr("บทบาท"), width: 220, render: (_, r: Role) => <><b>{trMsg(r.label)}</b><div style={{ color: "#888", fontSize: 12 }}>{r.key}</div></> },
            {
              title: tr("ผู้ใช้ (username)"),
              render: (_, r: Role) => (
                <Select mode="tags" style={{ width: "100%" }} value={r.users} options={users} optionFilterProp="label" placeholder={tr("เลือกหรือพิมพ์ username")} onChange={(v) => setUsers(r.key, v)} />
              ),
            },
          ]}
        />
        <Space.Compact style={{ marginTop: 8 }}>
          <Input placeholder={tr("เพิ่มบทบาทใหม่ (a-z 0-9 _)")} value={newRole} onChange={(e) => setNewRole(e.target.value)} onPressEnter={addRole} style={{ width: 260 }} />
          <Button onClick={addRole}>{tr("เพิ่มบทบาท")}</Button>
        </Space.Compact>
      </div>

      <div>
        <Typography.Title level={5}>{tr("2. บทบาทไหนทำขั้นไหนได้")}</Typography.Title>
        {groups.map((g) => (
          <Table
            key={g}
            size="small"
            rowKey="key"
            pagination={false}
            style={{ marginBottom: 16 }}
            scroll={{ x: "max-content" }}
            dataSource={draft.permissions.filter((p) => p.group === g)}
            columns={[
              {
                title: trMsg(g),
                fixed: "left" as const,
                width: 280,
                render: (_: any, p: Perm) => (
                  <>
                    {trMsg(p.label)}
                    {!sameSet(p.roles, p.defaults) && (
                      <div><Tag color="blue">{tr("ต่างจากค่าตั้งต้น")}</Tag><a onClick={() => setGrant(p.key, p.defaults)}>{tr("คืนค่าตั้งต้น")}</a></div>
                    )}
                    {nobody(p) && <div><Tag color="red">{tr("ไม่มีใครทำได้")}</Tag></div>}
                  </>
                ),
              },
              ...draft.roles.map((r) => ({
                title: <span style={{ fontSize: 12 }}>{trMsg(r.label)}</span>,
                key: r.key,
                width: 110,
                align: "center" as const,
                render: (_: any, p: Perm) => <Checkbox disabled={p.roles.includes(ANY)} checked={p.roles.includes(r.key)} onChange={(e) => toggle(p, r.key, e.target.checked)} />,
              })),
              {
                title: <span style={{ fontSize: 12 }}>{tr("ทุกคนที่ล็อกอิน")}</span>,
                key: ANY,
                width: 110,
                align: "center" as const,
                render: (_: any, p: Perm) => <Checkbox checked={p.roles.includes(ANY)} onChange={(e) => toggle(p, ANY, e.target.checked)} />,
              },
            ]}
          />
        ))}
      </div>

      <Collapse items={[{ key: "h", label: tr("ประวัติการแก้สิทธิ์"), children: <History service={service} state={saved} /> }]} />
    </Space>
  );
}

export default function PermissionsPage() {
  const api = usePif();
  const [users, setUsers] = useState<UserOption[]>([]);
  useEffect(() => {
    if (!api.ready) return;
    // ใช้เฉพาะ username/ชื่อ ไว้ให้เลือก — ดึงไม่ได้ก็ยังพิมพ์ username เองได้
    api.core
      .get("api/user/options")
      .then((r) => setUsers((r.data || []).filter((u: any) => u.username).map((u: any) => ({ value: u.username, label: Array.from(new Set([u.username, u.nickname || u.firstName].filter(Boolean))).join(" · ") }))))
      .catch(() => setUsers([]));
  }, [api]);

  return (
    <PageCard title={tr("ตั้งค่าสิทธิ์")}>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={tr("แก้ได้เฉพาะคนในบทบาทผู้อนุมัติของระบบนั้น · มีผลภายในไม่กี่วินาที (คนที่เปิดหน้าอยู่ให้รีเฟรชเพื่อให้ปุ่มเปลี่ยน) · แต่ละแท็บบันทึกแยกกัน")}
        description={tr("สิทธิ์นี้คุมว่าใครกดทำขั้นไหนได้ ส่วนใครเห็นเมนูยังตั้งที่ Users Management เหมือนเดิม")}
      />
      <Tabs items={SERVICES.map((s) => ({ key: s.key, label: s.label, children: <ServicePermissions service={s.key} users={users} /> }))} />
    </PageCard>
  );
}
