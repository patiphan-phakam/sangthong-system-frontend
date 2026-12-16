"use client";
// PO ที่ยังค้างของสินค้านี้: ตามผู้แทน / ยกเลิกใบ / ปิดยอดค้างเฉพาะสินค้านี้ (ใบที่รับไปบางส่วน) พร้อมเหตุผล
import { tr } from "@/app/lib/pif/i18n";
import { Button, Empty, Input, message, Modal, Space, Table, Tag } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { run, usePif, usePerms } from "@/app/lib/pif/api";
import { day, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { CANCELLABLE, CancelPoModal, FollowUpModal, LastFollowUp } from "../../pos/components/po-actions";

export function OpenPosModal({ row, name, onClose, onChanged }: { row: any; name: string; onClose: () => void; onChanged: () => void }) {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const [following, setFollowing] = useState<any>(null);
  const [cancelling, setCancelling] = useState<any>(null);
  const closeLine = (p: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ปิดยอดค้าง {0}", name),
      content: <Input.TextArea autoFocus rows={3} maxLength={500} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (!reason.trim()) { message.warning(tr("ใส่เหตุผลก่อน")); throw new Error("no reason"); }
        for (const id of p.lineIds) if (!(await run(api.purchasing.post(`/pos/${p.id}/lines/${id}/close`, { reason: reason.trim() })))) return;
        message.success(tr("ปิดยอดค้างแล้ว"));
        onChanged();
      },
    });
  };
  return (
    <>
      <Modal title={tr("PO ที่ยังค้าง · {0}", name)} open={!!row} width={960} footer={null} onCancel={onClose}>
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={row?.openPos || []}
          locale={{ emptyText: <Empty description={tr("ไม่มี PO ค้างแล้ว")} /> }}
          scroll={{ x: 760 }}
          columns={[
            { title: "PO", render: (_, p: any) => <><Link href={`/page/purchasing/pos/${p.id}`}>{p.no}</Link><div><Tag color={PO_STATUS[p.status]?.color}>{PO_STATUS[p.status]?.label}</Tag></div></> },
            { title: tr("ค้างรับ"), align: "right", render: (_, p: any) => `${qty(p.remaining)} ${p.unitName}` },
            { title: tr("สั่งเมื่อ"), render: (_, p: any) => <>{day(p.createdAt)}<div style={{ fontSize: 12, color: "#d46b08" }}>{tr("ค้างมา {0} วัน", dayjs().diff(dayjs(p.createdAt), "day"))}</div></> },
            { title: tr("วันส่ง"), dataIndex: "eta", render: (v) => (v ? <span style={dayjs(v).isBefore(dayjs(), "day") ? { color: "#cf1322" } : undefined}>{day(v)}{dayjs(v).isBefore(dayjs(), "day") ? tr(" (เลยกำหนด)") : ""}</span> : "-") },
            { title: tr("การตามล่าสุด"), render: (_, p: any) => (p.followUp ? <LastFollowUp f={p.followUp} /> : tr("ยังไม่เคยตาม")) },
            {
              title: "",
              render: (_, p: any) => (
                <Space wrap size={4}>
                  {can("po.rep_round") && <Button size="small" type="primary" onClick={() => setFollowing(p)}>{tr("ตาม PO")}</Button>}
                  {CANCELLABLE.includes(p.status) && can("po.cancel") && <Button size="small" danger onClick={() => setCancelling(p)}>{tr("ยกเลิก PO")}</Button>}
                  {p.status === "partially_received" && can("po.close_line") && <Button size="small" danger onClick={() => closeLine(p)}>{tr("ปิดยอดค้างรายการนี้")}</Button>}
                </Space>
              ),
            },
          ]}
        />
      </Modal>
      <FollowUpModal po={following} onClose={() => setFollowing(null)} onDone={onChanged} />
      <CancelPoModal po={cancelling} onClose={() => setCancelling(null)} onDone={onChanged} />
    </>
  );
}
