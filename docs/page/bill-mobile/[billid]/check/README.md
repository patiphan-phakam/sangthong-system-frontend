# Page: /page/bill-mobile/[billid]/check

> ภาพรวมดูที่ [`../../../../../CLAUDE.md`](../../../../../CLAUDE.md)

Path: `app/page/bill-mobile/[billid]/check`

## คืออะไร

หน้าสำหรับพนักงาน/คนขับใช้งานบนมือถือ (หรือคอม) เพื่อทำขั้นตอน "เช็คบิล" ของบิลใบหนึ่ง รวมถึงแนบรูปหลักฐาน — ไฟล์คู่แฝดของ [pack](../pack/README.md) (โครงสร้างเหมือนกันทุกอย่าง ต่างกันแค่ endpoint/entity ที่ผูก)

## ไฟล์หลัก

- `page.tsx` — state หลัก, `handleSaveImage` เรียก backend `POST /api/bill-check-images/upload/:billCheckId` ทีละไฟล์ แล้ว refetch รายการรูป
- `components/bill-detail-image-form.tsx` — ฟอร์มแนบรูป มี 3 ปุ่ม (ดูด้านล่าง)

## ปุ่มแนบรูป (ปุ่ม "ถ่ายรูป" ที่ 3 เพิ่ม 2026-09-05)

`components/bill-detail-image-form.tsx` มี 3 ปุ่มสำหรับเพิ่มรูป:

1. **Upload** — `<Upload>` ปกติ เปิด file picker ของเบราว์เซอร์
2. **Camera** — `<Upload capture="environment">` — attribute `capture` ทำให้มือถือเปิดกล้องอัตโนมัติ **แต่ไม่มีผลบนเบราว์เซอร์ desktop เลย** (เปิด file picker เหมือนปุ่ม Upload) เป็นข้อจำกัดของ HTML เอง ไม่ใช่ bug
3. **ถ่ายรูป** (ปุ่มใหม่ เพิ่ม 2026-09-05) — ใช้ `navigator.mediaDevices.getUserMedia` เปิดกล้อง live จริงในหน้าเว็บผ่าน `<Modal>` + `<video>`, กด "ถ่ายรูป" ในโมดัลจะ capture เฟรมปัจจุบันลง `<canvas>` แล้วแปลงเป็นไฟล์ `.jpg` ส่งเข้า flow เดียวกับปุ่มอื่น (`handleSaveImage`) — **ใช้งานได้ทั้งบนคอมและมือถือ** ต่างจากปุ่ม Camera ที่ใช้ได้แค่มือถือ ปิดกล้อง (`stream.getTracks().stop()`) ทุกครั้งที่ปิด modal หรือ component unmount กันไฟกล้องค้าง ถ้าผู้ใช้ไม่อนุญาตกล้องจะขึ้น `message.error` แจ้งเตือน

**หมายเหตุ:** local state `fileList` ใน component นี้ไม่เคยถูก set ค่ากลับหลัง `onChange` ของ `Upload` เลย (เป็นโค้ดเดิมที่มีอยู่ก่อน) — ไม่กระทบการทำงานเพราะรูปที่แสดงจริงในหน้ามาจาก prop `images` ที่ refetch จาก server ใหม่ทุกครั้งหลังอัปโหลด/ลบ ไม่ได้พึ่งพา `fileList` ในการแสดงผล

### แก้บั๊ก: กด "ถ่ายรูป" แล้ว Modal เปิดแต่ไม่เห็นภาพจากกล้องเลย (ยืนยันสาเหตุจริงแล้ว แก้ 2026-09-05)

**อาการ:** permission กล้องถูกอนุญาตครบทุกชั้น (ทั้งระดับเว็บไซต์ใน browser settings และระดับ macOS System Settings → Privacy & Security → Camera) `getUserMedia()` resolve สำเร็จได้ stream จริงจากกล้อง (เห็นชื่อกล้องจริงใน log เช่น `FaceTime HD Camera`) แต่ `<video>` ใน Modal ไม่เคยแสดงภาพเลย เกิดเหมือนกันทั้ง Chrome และ Edge บน `http://localhost:3000` (ไม่ใช่ปัญหา HTTPS เพราะ localhost เป็น secure context อยู่แล้ว)

**สาเหตุจริงที่ยืนยันด้วย log (ไม่ใช่เรื่อง `.play()`/`muted`/permission อย่างที่สงสัยตอนแรก):** โค้ดเดิมใช้ `useEffect` ที่ dependency เป็น `[cameraOpen]` เพื่อแนบ `stream` เข้า `videoRef.current.srcObject` — ปัญหาคือ **`videoRef.current` ยังเป็น `null` อยู่ตอนที่ effect นี้รัน** เพราะ Ant Design `Modal` (ใช้ `destroyOnClose`) mount `<video>` เข้า DOM จริง**ช้ากว่า**จังหวะที่ effect ของเราทำงาน (คนละ timing กัน) ทำให้เงื่อนไข `if (cameraOpen && videoRef.current && streamRef.current)` เป็น false เงียบๆ ทุกครั้ง — โค้ดข้างในทั้งหมด (`srcObject`, `.play()`, log ต่างๆ) เลยไม่เคยถูกรันเลยสักครั้ง ยืนยันได้จาก log ที่มีแค่ `[camera] getUserMedia success` แต่ไม่มี log จากใน effect ตามมาเลย

**วิธีแก้ที่ถูกจุด:** เปลี่ยนจาก `useEffect` เป็น **callback ref** บน `<video>` แทน — callback ref จะถูกเรียกทันทีที่ React สร้าง DOM node จริงๆ (ไม่ว่า Modal จะ mount ช้าแค่ไหนก็ตาม) จึงรับประกันได้ว่า `srcObject`/`play()` จะถูกเรียกตอนที่ node มีอยู่จริงเสมอ:

```tsx
const videoRef = useRef<HTMLVideoElement | null>(null);

const videoCallbackRef = (node: HTMLVideoElement | null) => {
  videoRef.current = node;
  if (node) attachStreamToVideo(node); // set srcObject, muted, play()
};

<video ref={videoCallbackRef} autoPlay playsInline muted />
```

**บทเรียน:** ถ้าต้องทำ imperative DOM operation (เช่น attach `MediaStream`) ทันทีที่ element ปรากฏจริงใน DOM ที่อยู่ใน component ที่ mount/unmount แบบ dynamic (Modal, Portal, conditional render) — ใช้ **callback ref แทน `useEffect` ที่ผูกกับ state** เสมอ เพราะ `useEffect` รับประกันแค่ "รันหลัง commit ของ render นั้น" ไม่ได้รับประกันว่า DOM node ของ component ลูกที่ mount แบบมีเงื่อนไข/portal จะพร้อมแล้ว ณ จังหวะนั้นเป๊ะๆ
