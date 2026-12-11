// คัดลอกข้อความ — navigator.clipboard ใช้ได้เฉพาะ https/localhost; UAT เป็น http จึงมีทางสำรอง
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const el = document.createElement("textarea");
  el.value = text;
  el.style.cssText = "position:fixed;opacity:0";
  // วางในกล่อง modal ที่เปิดอยู่ (ถ้ามี) ไม่อย่างนั้น modal ดึง focus กลับแล้วคัดลอกไม่ติด
  (document.activeElement?.closest(".ant-modal-wrap") || document.body).appendChild(el);
  el.select();
  const ok = document.execCommand("copy");
  el.remove();
  if (!ok) throw new Error("copy failed");
}
