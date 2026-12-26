"use client";
// ผูกร้านเข้าสายอัตโนมัติจากเลขขึ้นต้นรหัสลูกค้า MemberSoft + เรียงตาม ZONE (VAL-0027 R26-M2 / Q-0401)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Checkbox, Collapse, Input, Modal, Popconfirm, Progress, Space, Table, Tag, Typography, Upload, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import React, { useEffect, useMemo, useState } from "react";
import { ITtransportServices } from "../services/index.service";
import { BindCustomer, BindLine, BindMember, LinePlan, defaultPrefixes, parsePrefixes, parseZoneCsv, planBinding } from "../common/auto-bind";

const STORE_KEY = "transport.autobind.prefixes";

type Props = {
  open: boolean;
  services: ITtransportServices;
  onClose: (saved: boolean) => void;
};

const loadSaved = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {};
  } catch {
    return {};
  }
};

export default function TransportAutoBind({ open, services, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [lines, setLines] = useState<BindLine[]>([]);
  const [customers, setCustomers] = useState<BindCustomer[]>([]);
  const [members, setMembers] = useState<Map<string, BindMember[]>>(new Map());
  const [prefixText, setPrefixText] = useState<Record<string, string>>({});
  const [zones, setZones] = useState<Map<string, string> | undefined>();
  const [zoneFile, setZoneFile] = useState<string>("");
  const [move, setMove] = useState(false);
  const [resort, setResort] = useState(false);
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    let stop = false;
    (async () => {
      setLoading(true);
      try {
        const [ls, cs] = await Promise.all([services.findTransportsOptions(), services.findCustomerList()]);
        const bl = (ls || []).map((l) => ({ tptlId: l.tptlId, name: l.name }));
        const mem = new Map<string, BindMember[]>();
        for (const l of bl) {
          const r = await services.findTransportsLineByTptlId(l.tptlId);
          mem.set(l.tptlId, (r?.data || []).map((m) => ({ cusId: m.cusId, cusName: m.cusName || m.customer?.storeName })));
        }
        if (stop) return;
        const saved = loadSaved();
        setLines(bl);
        setCustomers(
          (cs || []).map((c) => ({
            cusId: c.cusId,
            code: (c.cusIdMembersoft || "").trim(),
            name: c.storeName || [c.titleName, c.firstName, c.lastName].filter(Boolean).join(" ") || c.cusId,
          }))
        );
        setMembers(mem);
        setPrefixText(Object.fromEntries(bl.map((l) => [l.tptlId, saved[l.tptlId] ?? defaultPrefixes(l.name).join(", ")])));
      } catch (e: any) {
        message.error(e?.response?.data?.message || tr("โหลดข้อมูลสาย/ลูกค้าไม่สำเร็จ"));
      } finally {
        if (!stop) setLoading(false);
      }
    })();
    return () => {
      stop = true;
    };
  }, [open]);

  const prefixes = useMemo(() => new Map(lines.map((l) => [l.tptlId, parsePrefixes(prefixText[l.tptlId] || "")])), [lines, prefixText]);
  const plan = useMemo(
    () => (lines.length ? planBinding({ lines, prefixes, customers, members, zones, move, resort }) : null),
    [lines, prefixes, customers, members, zones, move, resort]
  );
  const changed = plan?.lines.filter((l) => l.changed) || [];
  const codeOf = useMemo(() => new Map(customers.map((c) => [c.cusId, c.code])), [customers]);

  const savePrefixes = () => {
    localStorage.setItem(STORE_KEY, JSON.stringify(prefixText));
    message.success(tr("จำเลขขึ้นต้นไว้ที่เครื่องนี้แล้ว"));
  };

  const readZone = (file: File) => {
    file.text().then((t) => {
      const r = parseZoneCsv(t);
      if (r.error) {
        message.error(tr(r.error));
        return;
      }
      setZones(r.zones);
      setZoneFile(file.name);
      message.success(`${tr("อ่าน ZONE ได้")} ${r.zones.size.toLocaleString()} ${tr("ร้าน")}`);
    });
    return false; // ไม่อัปโหลด — อ่านในเบราว์เซอร์เท่านั้น
  };

  const apply = async () => {
    if (!changed.length) return;
    setSaving({ done: 0, total: changed.length });
    const fails: string[] = [];
    for (let i = 0; i < changed.length; i++) {
      const l = changed[i];
      const form = l.after.map((m, idx) => ({ cusId: m.cusId, level: idx + 1, cusName: m.cusName, tptlId: l.tptlId }));
      try {
        await services.setTranspotLine(l.tptlId, form);
      } catch (e: any) {
        fails.push(`${l.name}: ${e?.response?.data?.message || tr("บันทึกไม่สำเร็จ")}`);
      }
      setSaving({ done: i + 1, total: changed.length });
    }
    setSaving(null);
    if (fails.length) {
      Modal.error({ title: tr("บางสายบันทึกไม่สำเร็จ"), content: fails.join("\n") });
      onClose(true);
      return;
    }
    message.success(`${tr("ผูกร้านแล้ว")} ${changed.length} ${tr("สาย")}`);
    onClose(true);
  };

  const people = (list: { cusId: string; cusName?: string; name?: string; code?: string }[]) =>
    list.length ? (
      <div className="flex flex-wrap gap-1">
        {list.slice(0, 200).map((m) => (
          <Tag key={m.cusId}>
            {(m.code ?? codeOf.get(m.cusId)) || "-"} {m.cusName ?? m.name}
          </Tag>
        ))}
        {list.length > 200 ? <Tag>+{list.length - 200}</Tag> : null}
      </div>
    ) : (
      <Typography.Text type="secondary">-</Typography.Text>
    );

  const columns = [
    { title: tr("สาย"), dataIndex: "name", key: "name", width: 170 },
    {
      title: tr("เลขขึ้นต้นรหัสลูกค้า"),
      key: "prefix",
      width: 170,
      render: (_: any, l: LinePlan) => (
        <Input
          size="small"
          value={prefixText[l.tptlId] || ""}
          placeholder={tr("เช่น 3 หรือ 21, 24")}
          status={prefixes.get(l.tptlId)?.length ? undefined : "warning"}
          onChange={(e) => setPrefixText({ ...prefixText, [l.tptlId]: e.target.value })}
        />
      ),
    },
    { title: tr("ตอนนี้"), key: "before", align: "right" as const, width: 70, render: (_: any, l: LinePlan) => l.before.length },
    {
      title: tr("เพิ่ม"),
      key: "added",
      align: "right" as const,
      width: 70,
      render: (_: any, l: LinePlan) => (l.added.length ? <Typography.Text type="success">+{l.added.length}</Typography.Text> : "-"),
    },
    {
      title: tr("ย้ายเข้า/ออก"),
      key: "move",
      align: "right" as const,
      width: 100,
      render: (_: any, l: LinePlan) => (l.movedIn.length || l.movedOut.length ? `+${l.movedIn.length} / −${l.movedOut.length}` : "-"),
    },
    {
      title: tr("รหัสไม่ตรงสาย (คงไว้)"),
      key: "nm",
      align: "right" as const,
      width: 120,
      render: (_: any, l: LinePlan) => (l.notMatching.length ? <Typography.Text type="warning">{l.notMatching.length}</Typography.Text> : "-"),
    },
    {
      title: tr("หลังผูก"),
      key: "after",
      align: "right" as const,
      width: 80,
      render: (_: any, l: LinePlan) => <b>{l.after.length}</b>,
    },
    { title: "", key: "st", width: 90, render: (_: any, l: LinePlan) => (l.changed ? <Tag color="blue">{tr("เปลี่ยน")}</Tag> : null) },
  ];

  return (
    <Modal
      open={open}
      width={1100}
      title={tr("ผูกร้านเข้าสายจากรหัสลูกค้า")}
      onCancel={() => !saving && onClose(false)}
      maskClosable={false}
      footer={
        <Space>
          <Button onClick={() => onClose(false)} disabled={!!saving}>
            {tr("ปิด")}
          </Button>
          <Popconfirm
            title={tr("บันทึกการผูกร้าน")}
            description={`${tr("จะเขียนรายชื่อร้านใหม่ทั้งสาย")} ${changed.length} ${tr("สาย")} — ${tr("ลำดับส่งของสายนั้นจะเป็นตามตารางนี้")}`}
            onConfirm={apply}
            disabled={!changed.length}
          >
            <Button type="primary" disabled={!changed.length || loading} loading={!!saving}>
              {tr("บันทึก")} {changed.length ? `(${changed.length} ${tr("สาย")})` : ""}
            </Button>
          </Popconfirm>
        </Space>
      }
    >
      <Space direction="vertical" className="w-full">
        <Alert
          type="info"
          showIcon
          message={tr("ระบบเก่าแบ่งสายด้วยเลขขึ้นต้นรหัสลูกค้า (เช่น 3 = ลำนารายณ์, 21 = ปทุม) — เลขขึ้นต้นที่ยาวกว่าชนะ (31 ชนะ 3)")}
          description={tr("ค่าเริ่มเอาจากเลขในวงเล็บของชื่อสาย แก้ได้ (หลายเลขคั่นด้วย ,) · ร้านที่อยู่ในสายแล้วไม่ถูกเอาออก · ร้านใหม่ต่อท้ายตาม ZONE แล้วตามรหัส")}
        />
        <Space wrap>
          <Upload accept=".csv,text/csv" showUploadList={false} beforeUpload={readZone}>
            <Button icon={<UploadOutlined />}>{tr("ไฟล์ลำดับส่ง ZONE (CSV)")}</Button>
          </Upload>
          {zones ? (
            <Typography.Text type="secondary">
              {zoneFile} · {tr("ตรงกับลูกค้า")} {plan?.withZone.toLocaleString()} {tr("ร้าน")}{" "}
              <Button size="small" type="link" onClick={() => (setZones(undefined), setZoneFile(""))}>
                {tr("ล้าง")}
              </Button>
            </Typography.Text>
          ) : (
            <Typography.Text type="secondary">{tr("ไม่ใส่ = เรียงร้านใหม่ตามรหัส · ไฟล์อ่านในเครื่องนี้เท่านั้น ไม่ส่งขึ้นระบบ")}</Typography.Text>
          )}
          <Checkbox checked={move} onChange={(e) => setMove(e.target.checked)}>
            {tr("ย้ายร้านที่อยู่สายอื่นแต่รหัสตรงสายนี้")}
          </Checkbox>
          <Checkbox checked={resort} onChange={(e) => setResort(e.target.checked)}>
            {tr("เรียงลำดับใหม่ทั้งสายตาม ZONE")}
          </Checkbox>
          <Button size="small" onClick={savePrefixes}>
            {tr("จำเลขขึ้นต้น")}
          </Button>
        </Space>
        {saving ? <Progress percent={Math.round((saving.done / saving.total) * 100)} /> : null}
        <Table
          size="small"
          loading={loading}
          rowKey="tptlId"
          pagination={false}
          dataSource={plan?.lines || []}
          columns={columns}
          scroll={{ y: 420 }}
          expandable={{
            rowExpandable: (l) => l.added.length + l.movedIn.length + l.movedOut.length + l.notMatching.length > 0,
            expandedRowRender: (l) => (
              <Space direction="vertical" className="w-full">
                {l.added.length ? (
                  <div>
                    <b>{tr("เพิ่ม")}</b> {people(l.added)}
                  </div>
                ) : null}
                {l.movedIn.length ? (
                  <div>
                    <b>{tr("ย้ายเข้า")}</b> {people(l.movedIn)}
                  </div>
                ) : null}
                {l.movedOut.length ? (
                  <div>
                    <b>{tr("ย้ายออก")}</b> {people(l.movedOut)}
                  </div>
                ) : null}
                {l.notMatching.length ? (
                  <div>
                    <b>{tr("อยู่ในสายแต่รหัสไม่ตรงเลขขึ้นต้น (คงไว้ — ตรวจเอง)")}</b> {people(l.notMatching)}
                  </div>
                ) : null}
              </Space>
            ),
          }}
        />
        {plan ? (
          <Collapse
            size="small"
            items={[
              {
                key: "u",
                label: `${tr("ร้านที่ยังไม่อยู่สายไหน และรหัสไม่ตรงเลขขึ้นต้นใด")} (${plan.unmatched.length.toLocaleString()})`,
                children: people(plan.unmatched),
              },
              {
                key: "a",
                label: `${tr("รหัสตรงมากกว่าหนึ่งสาย (ไม่ผูก — แก้เลขขึ้นต้น)")} (${plan.ambiguous.length})`,
                children: plan.ambiguous.length ? (
                  <Space direction="vertical">
                    {plan.ambiguous.slice(0, 200).map((x) => (
                      <span key={x.customer.cusId}>
                        {x.customer.code} {x.customer.name} → {x.lines.join(", ")}
                      </span>
                    ))}
                  </Space>
                ) : (
                  "-"
                ),
              },
              {
                key: "m",
                label: `${tr("ร้านที่อยู่หลายสายตอนนี้")} (${plan.inManyLines.length})`,
                children: plan.inManyLines.length ? (
                  <Space direction="vertical">
                    {plan.inManyLines.slice(0, 200).map((x) => (
                      <span key={x.customer.cusId}>
                        {x.customer.code} {x.customer.name} → {x.lines.join(", ")}
                      </span>
                    ))}
                  </Space>
                ) : (
                  "-"
                ),
              },
            ]}
          />
        ) : null}
      </Space>
    </Modal>
  );
}
