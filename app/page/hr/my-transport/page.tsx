"use client";
// ตารางขนส่งของฉัน + ปุ่ม "กลับถึงร้าน" (VAL-0025 R23-D1, Q-0386) — คนขับ/เด็กรถกดในมือถือเมื่อส่งของเสร็จกลับถึงร้าน
// ต้องใช้มือถือที่ HR อนุมัติ (เครื่องเดียวกับลงเวลา) + อยู่ในรัศมีจุดลงเวลา · ไม่ต้องถ่ายรูป · วันละครั้ง (ผิด = ให้คนจัดตารางแก้)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Empty, List, Space, Tag, Typography } from "antd";
import { CarOutlined, EnvironmentOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { UI } from "@/config/theme";
import { LoadState } from "@/app/lib/pif/load-state";
import { deviceKey, getPosition } from "@/app/lib/pif/hr-ui";
import { TIER_COLOR, TIER_LABEL, thDate } from "@/app/lib/pif/transport-ui";

export default function MyTransport() {
  const api = usePif();
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [key, setKey] = useState("");
  useEffect(() => setKey(deviceKey()), []);
  const me = useLoad<any>(() => (api.ready ? api.hr.get(`/transport/me?month=${month.format("YYYY-MM")}`) : null), [api, month]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const today = dayjs().format("YYYY-MM-DD");
  const m = me.data;

  const checkin = async () => {
    setErr("");
    setBusy(true);
    try {
      const p = await getPosition();
      const r = await run(api.hr.post("/transport/checkin", { lat: p.lat, lng: p.lng, accuracy: p.accuracy, deviceKey: key }), tr("บันทึกเวลากลับถึงร้านแล้ว"));
      if (r) me.reload();
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  };

  // โหลดไม่สำเร็จ (เช่น เน็ตหลุด) ≠ ไม่มีทะเบียนพนักงาน — แยกด้วย LoadState
  if (!m) return <PageCard title={tr("ตารางขนส่งของฉัน")}><LoadState load={me} empty={<Alert type="warning" showIcon message={tr("ยังไม่มีทะเบียนพนักงานของผู้ใช้นี้ — แจ้ง HR")} />}>{() => null}</LoadState></PageCard>;
  const todayItems = (m.items || []).filter((x: any) => x.date === today);

  return (
    <PageCard title={tr("ตารางขนส่งของฉัน")}>
      <Space direction="vertical" style={{ width: "100%", maxWidth: 520 }} size="middle">
        {m.member ? (
          <Card size="small" title={<Space><CarOutlined />{tr("กลับถึงร้านวันนี้")}</Space>}>
            {m.checkinToday ? (
              <Alert type="success" showIcon message={`${tr("บันทึกแล้ว")} ${m.checkinToday.time} ${m.checkinToday.source === "manual" ? `(${tr("คนจัดคีย์")})` : ""}`} description={tr("เวลาผิด — แจ้งคนจัดตารางให้แก้")} />
            ) : (
              <Space direction="vertical" style={{ width: "100%" }}>
                <Typography.Text type="secondary">{tr("ส่งของเสร็จกลับถึงร้านแล้วกดปุ่มนี้ (ต้องอยู่ที่ร้าน เปิด GPS) — ใช้คิดเบี้ยกลับเร็ว")}</Typography.Text>
                <Button type="primary" size="large" block icon={<EnvironmentOutlined />} loading={busy} onClick={checkin}>{tr("กลับถึงร้านแล้ว")}</Button>
                {err && <Alert type="error" showIcon message={err} />}
              </Space>
            )}
          </Card>
        ) : (
          <Alert type="info" showIcon message={tr("ยังไม่ได้อยู่ในทีมขนส่ง — ถ้าเป็นคนขับ/เด็กรถ แจ้งคนจัดตาราง")} />
        )}
        <Space>
          <Typography.Text type="secondary">{tr("เดือน")}</Typography.Text>
          <DatePicker picker="month" value={month} onChange={(v) => v && setMonth(v)} allowClear={false} format="MM/YYYY" />
        </Space>
        {!m.published ? (
          <Empty description={tr("ตารางเดือนนี้ยังไม่ประกาศ")} />
        ) : (
          <List
            size="small"
            bordered
            dataSource={m.items}
            locale={{ emptyText: tr("เดือนนี้ไม่มีงานส่ง") }}
            renderItem={(x: any) => (
              <List.Item style={x.date === today ? { background: UI.primarySoft, boxShadow: `inset 3px 0 0 ${UI.primary}` } : undefined}>
                <Space direction="vertical" size={0}>
                  <Space wrap>
                    <Typography.Text strong>{thDate(x.date)}</Typography.Text>
                    {x.date === today && <Tag color="green">{tr("วันนี้")}</Tag>}
                    <Typography.Text>{x.line}</Typography.Text>
                    {x.tier && <Tag color={TIER_COLOR[x.tier]}>{tr(TIER_LABEL[x.tier])}</Tag>}
                  </Space>
                  <Typography.Text type="secondary">{x.with.length ? `${tr("ไปกับ")} ${x.with.join(", ")}` : tr("ไปคนเดียว")}{x.note ? ` · ${x.note}` : ""}</Typography.Text>
                </Space>
              </List.Item>
            )}
          />
        )}
        {m.published && !todayItems.length && month.isSame(dayjs(), "month") && <Typography.Text type="secondary">{tr("วันนี้ไม่มีงานส่งในตาราง")}</Typography.Text>}
      </Space>
    </PageCard>
  );
}
