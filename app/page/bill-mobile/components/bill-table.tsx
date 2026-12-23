// รายการบิล (เบิก / เช็ค / แพ็ก) — มือถือแสดงเป็นการ์ดรายบิล, จอใหญ่แสดงเป็นตาราง
// สถานะแต่ละขั้นบอกทั้งไอคอน + คำ (ไม่ใช้สีอย่างเดียว) — ดู docs/ui-guidelines.md
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Grid,
  List,
  Modal,
  Table,
  TablePaginationConfig,
  TableProps,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import React, { useState } from "react";
import { TdataBill, TmanagementData } from "../common";
import { formatDateTime, formatNumberWithCommas } from "@/utils";
import {
  CheckCircleFilled,
  ExclamationCircleFilled,
  MinusCircleOutlined,
  PauseCircleFilled,
  SyncOutlined,
  EditOutlined,
} from "@ant-design/icons";
import BillServices from "../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useRouter } from "next/navigation";
import { UI } from "@/config/theme";

const { confirm } = Modal;
const { Text } = Typography;

type Step = "bills" | "check" | "pack";
const STEPS: { key: Step; label: string; field: "billWithdrawStatus" | "billCheckStatus" | "billPackingStatus"; log: string }[] = [
  // log = ข้อความที่บันทึกลง bill log ตอนเข้าไปทำต่อ (ค่าเดิมของระบบ — ห้ามเปลี่ยน เพราะหน้า bill/ ใช้ค่าเดียวกัน)
  { key: "bills", label: tr("เบิก"), field: "billWithdrawStatus", log: tr("เบิคบิล") },
  { key: "check", label: tr("เช็ค"), field: "billCheckStatus", log: tr("เช็คของ") },
  { key: "pack", label: tr("แพ็ก"), field: "billPackingStatus", log: tr("แพ็กของ") },
];

// สถานะของขั้นตอน (เบิก/เช็ค/แพ็ก)
const stepState = (s?: string | null) => {
  switch (s) {
    case "COMPLETE":
      return { text: tr("เสร็จ"), color: UI.success, icon: <CheckCircleFilled /> };
    case "INPROGRESS":
      return { text: tr("กำลังทำ"), color: "#0958d9", icon: <SyncOutlined /> };
    case "PAUSE":
      return { text: tr("พักไว้"), color: UI.warning, icon: <PauseCircleFilled /> };
    case "EDIT":
      return { text: tr("แก้ไข"), color: "#531dab", icon: <EditOutlined /> };
    case "NEW":
    case null:
    case undefined:
    case "null":
      return { text: tr("ยังไม่ทำ"), color: UI.textSecondary, icon: <MinusCircleOutlined /> };
    default:
      return { text: s, color: UI.danger, icon: <ExclamationCircleFilled /> };
  }
};

// สถานะบิลทั้งใบ
const BILL_STATUS: Record<string, { text: string; color: string }> = {
  NEW: { text: tr("ใหม่"), color: "gold" },
  INPROGRESS: { text: tr("กำลังทำ"), color: "blue" },
  PAUSE: { text: tr("พักไว้"), color: "orange" },
  EDIT: { text: tr("แก้ไข"), color: "purple" },
  COMPLETE: { text: tr("เสร็จ"), color: "green" },
  CANCEL: { text: tr("ยกเลิก"), color: "red" },
};
export const BillStatusTag = ({ status }: { status?: string | null }) => {
  const s = status && status !== "null" ? BILL_STATUS[status] || { text: status, color: "default" } : BILL_STATUS.NEW;
  return <Tag color={s.color} style={{ marginInlineEnd: 0 }}>{s.text}</Tag>;
};

const clean = (v?: string | null) => (v && v !== "null" ? v : "");

// คอลัมน์ที่ API ส่งมาแต่ยังไม่อยู่ใน type เดิม
type Row = TdataBill & { billDate?: string | Date | null; deliveryStatus?: string | null };

type Props = {
  onClickModal: (status: "detail", record: TdataBill) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  showConfirm: (billId: string) => void; // เลขที่บิล (CompleteBill ใช้ billId)
};

export const BillTable: React.FC<Props> = ({ onClickModal, managementData, onChangePagination, showConfirm }) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [opening, setOpening] = useState(false);

  const go = (billId: string, step: Step) => router.push(`/page/bill-mobile/${billId}/${step}`);

  const openStep = (record: TdataBill, step: (typeof STEPS)[number]) => {
    if (record[step.field] !== "INPROGRESS") return go(record.billId, step.key);
    confirm({
      title: tr("มีคนกำลัง{0}บิลนี้อยู่", step.label),
      icon: <ExclamationCircleFilled />,
      content: tr("บิล {0} — ถ้าเข้าไปทำต่อ จะทำงานในขั้น \"{1}\" ซ้อนกับคนนั้น", record.billId, step.label),
      okText: tr("เข้าไปทำต่อ"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        setOpening(true);
        try {
          const resBill = await billServices.findBillById(record.billId);
          await billServices.createBillLog({
            billId: record.billId,
            action: "INPROGRESS",
            cusId: resBill.cusId,
            storeName: resBill.storeName,
            detail: step.log,
          });
          go(record.billId, step.key);
        } catch (e: any) {
          message.error(e?.response?.data?.message || tr("เปิดบิลไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        } finally {
          setOpening(false);
        }
      },
    });
  };

  const stepButtons = (record: TdataBill, block = false) => (
    <div className={block ? "grid grid-cols-3 gap-2" : "flex gap-1"}>
      {STEPS.map((step) => {
        const st = stepState(record[step.field]);
        return (
          <Button
            key={step.key}
            size={block ? "middle" : "small"}
            onClick={() => openStep(record, step)}
            aria-label={`${step.label}: ${st.text}`}
            style={block ? { height: "auto", padding: "6px 4px", borderColor: st.color } : { borderColor: st.color }}
          >
            {block ? (
              <span className="flex flex-col items-center leading-tight">
                <b>{step.label}</b>
                <span style={{ color: st.color, fontSize: 12 }}>
                  {st.icon} {st.text}
                </span>
              </span>
            ) : (
              <span>
                <span style={{ color: st.color }}>{st.icon}</span> {step.label}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );

  const finished = (r: TdataBill) => r.billStatus === "CANCEL" || r.billStatus === "COMPLETE";
  const pagination = { total: managementData.dataBillCount, showSizeChanger: !isMobile, ...managementData.pagination };
  const loading = managementData.loading || opening;

  // ---------- มือถือ: การ์ดรายบิล ----------
  if (isMobile) {
    return (
      <List
        loading={loading}
        dataSource={managementData.dataBill}
        rowKey={(r) => r.id}
        locale={{ emptyText: tr("ไม่พบบิลในช่วงวันที่นี้ — เปลี่ยนช่วงเวลาหรือเลขที่บิลแล้วกดค้นหา") }}
        pagination={{
          total: pagination.total,
          current: pagination.current,
          pageSize: pagination.pageSize,
          size: "small",
          onChange: (current, pageSize) => onChangePagination({ ...managementData.pagination, current, pageSize }),
        }}
        renderItem={(r: Row) => (
          <Card size="small" style={{ marginBottom: 8 }} styles={{ body: { padding: 12 } }}>
            <div className="flex justify-between items-start gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-base truncate">{r.storeName || "-"}</div>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {r.billId}
                  {clean(r.cusIdMembersoft) && ` · ${r.cusIdMembersoft}`}
                </Text>
              </div>
              <BillStatusTag status={r.billStatus} />
            </div>
            <div className="flex justify-between items-baseline mt-1" style={{ fontSize: 13 }}>
              <Text type="secondary">
                {r.billDate ? formatDateTime(String(r.billDate)) : "-"}
                {clean(r.deliveryStatus) && ` · ${r.deliveryStatus}`}
                {r.numberCrates ? tr(" · {0} ลัง", r.numberCrates) : ""}
              </Text>
              <b className="tnum">{formatNumberWithCommas(r.totalPrice)}</b>
            </div>
            {clean(r.remark) && (
              <div className="mt-1" style={{ fontSize: 13 }}>
                <Text type="secondary">{tr("หมายเหตุ:")}{" "}</Text>
                {r.remark}
              </div>
            )}
            <div className="mt-2">{stepButtons(r, true)}</div>
            <div className="flex justify-between mt-2">
              <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => onClickModal("detail", r)}>{tr("ดูรายละเอียด")}</Button>
              {!finished(r) && (
                <Button size="small" onClick={() => showConfirm(r.billId)}>{tr("จบบิล")}</Button>
              )}
            </div>
          </Card>
        )}
      />
    );
  }

  // ---------- จอใหญ่: ตาราง ----------
  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: tr("ลำดับ"),
      key: "no",
      width: 56,
      render: (_: any, __: TdataBill, index: number) =>
        (Number(managementData.pagination.pageSize) || 10) * ((Number(managementData.pagination.current) || 1) - 1) + 1 + index,
    },
    { title: tr("เลขที่บิล"), dataIndex: "billId", key: "billId" },
    {
      title: tr("ร้าน"),
      dataIndex: "storeName",
      key: "storeName",
      render: (v: string, r: TdataBill) => (
        <div style={{ maxWidth: 220 }}>
          <Tooltip title={v}>
            <Text ellipsis style={{ maxWidth: 220 }}>{v || "-"}</Text>
          </Tooltip>
          {clean(r.cusIdMembersoft) && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.cusIdMembersoft}</Text></div>}
        </div>
      ),
    },
    { title: tr("วันที่"), dataIndex: "billDate", key: "billDate", render: formatDateTime },
    { title: tr("การจัดส่ง"), dataIndex: "deliveryStatus", key: "deliveryStatus", render: (v) => clean(v) || "-" },
    { title: tr("ยอดรวม"), dataIndex: "totalPrice", key: "totalPrice", align: "right", render: formatNumberWithCommas },
    { title: tr("ลัง"), dataIndex: "numberCrates", key: "numberCrates", align: "center", render: (v) => v || "-" },
    {
      title: tr("หมายเหตุ"),
      dataIndex: "remark",
      key: "remark",
      render: (v) => (
        <Tooltip title={clean(v) || undefined}>
          <Text ellipsis style={{ maxWidth: 140 }}>{clean(v) || "-"}</Text>
        </Tooltip>
      ),
    },
    { title: tr("สถานะบิล"), dataIndex: "billStatus", key: "billStatus", align: "center", render: (v) => <BillStatusTag status={v} /> },
    {
      title: tr("เบิก / เช็ค / แพ็ก"),
      key: "steps",
      fixed: "right",
      render: (_: any, r: TdataBill) => stepButtons(r),
    },
    {
      key: "actions",
      fixed: "right",
      render: (_: any, r: TdataBill) => (
        <div className="flex gap-1">
          <Button size="small" onClick={() => onClickModal("detail", r)}>{tr("รายละเอียด")}</Button>
          {!finished(r) && <Button size="small" onClick={() => showConfirm(r.billId)}>{tr("จบบิล")}</Button>}
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBill}
      columns={columns}
      pagination={pagination}
      onChange={onChangePagination}
      rowKey={(r) => r.id}
      scroll={{ x: "max-content" }}
      loading={loading}
      locale={{ emptyText: tr("ไม่พบบิลในช่วงวันที่นี้ — เปลี่ยนช่วงเวลาหรือเลขที่บิลแล้วกดค้นหา") }}
    />
  );
};
