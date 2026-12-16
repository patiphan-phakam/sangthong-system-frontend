"use client";
// จุดวางขายหน้าร้านของสินค้า (VAL-0011 P-05) — คนละเรื่องกับจุดวางในคลัง · ใช้เรียงใบหยิบ/ตรวจบิล + แสดงใน POS
import { tr } from "@/app/lib/pif/i18n";
import { InputNumber, message, Select, Space, Tooltip } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";

export function ShelfPicker({ product, canEdit, onSaved }: { product: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const locs = useLoad<any[]>(() => (api.ready ? api.master.get("/shelf-locations") : null), [api]);
  const [slot, setSlot] = useState<number | null>(product.shelfSlot ?? null);
  useEffect(() => setSlot(product.shelfSlot ?? null), [product.shelfSlot]);
  const save = async (shelfLocationId: string | null, shelfSlot: number | null) => {
    if (await run(api.master.put(`/products/${product.id}/shelf`, { shelfLocationId, shelfSlot: shelfLocationId ? shelfSlot || 1 : null }))) {
      message.success(tr("ย้ายจุดวางแล้ว"));
      onSaved();
    }
  };
  return (
    <Tooltip title={tr("จุดวางขายหน้าร้าน — ใช้เรียงใบหยิบ/ตรวจบิล และแสดงในหน้าร้าน (POS)")}>
      <Space size={4}>
        <span style={{ fontSize: 12, color: "#888" }}>{tr("จุดวางขาย")}</span>
        <Select
          size="small"
          style={{ width: 200 }}
          allowClear
          showSearch
          optionFilterProp="label"
          disabled={!canEdit}
          loading={locs.loading}
          placeholder={tr("ยังไม่กำหนด")}
          value={product.shelfLocationId || undefined}
          onChange={(v) => save(v || null, slot)}
          options={(locs.data || []).filter((l) => l.active || l.id === product.shelfLocationId).map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))}
        />
        <InputNumber
          size="small"
          min={1}
          max={9999}
          style={{ width: 70 }}
          disabled={!canEdit || !product.shelfLocationId}
          placeholder={tr("ลำดับ")}
          value={slot}
          onChange={(v) => setSlot(v as number | null)}
          onBlur={() => product.shelfLocationId && slot !== (product.shelfSlot ?? null) && save(product.shelfLocationId, slot)}
        />
      </Space>
    </Tooltip>
  );
}
