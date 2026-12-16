// บาร์โค้ด Code 128 (ชุด B: ASCII 32–126) วาดเป็น SVG — ไม่พึ่งไลบรารี
// ใช้พิมพ์เลขที่บิลบนใบเสร็จ ให้ยิงเข้าช่อง "รับคืนสินค้า" (Alt+J) / ค้นบิลได้ — เครื่องยิงพิมพ์ตัวอักษรแล้วกด Enter เอง

// รูปแบบความกว้าง บาร์-ช่อง-บาร์-ช่อง-บาร์-ช่อง (หน่วย = module) ค่า 0–105, 106 = Stop (7 ช่วง)
export const C128 = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];
const START_B = 104;
const STOP = 106;

// ค่าที่จะเข้ารหัส (Start B + ข้อมูล + checksum + Stop) — ตัวอักษรนอก ASCII 32–126 ใช้ไม่ได้
export function code128Values(text: string): number[] | null {
  const data: number[] = [];
  for (const ch of text) {
    const c = ch.charCodeAt(0);
    if (c < 32 || c > 126) return null;
    data.push(c - 32);
  }
  const sum = data.reduce((s, v, i) => s + v * (i + 1), START_B);
  return [START_B, ...data, sum % 103, STOP];
}

// ความกว้างแต่ละช่วงเรียงต่อกัน (เริ่มที่บาร์)
export function code128Widths(text: string): number[] | null {
  const v = code128Values(text);
  return v ? v.flatMap((x) => C128[x].split("").map(Number)) : null;
}

export function Code128({ value, height = 40, module = 1.5, showText = true }: { value: string; height?: number; module?: number; showText?: boolean }) {
  const w = code128Widths(value);
  if (!w) return null;
  const quiet = 10; // ช่องว่างหัว-ท้าย 10 module ตามมาตรฐาน
  const total = w.reduce((a, b) => a + b, 0) + quiet * 2;
  let x = quiet;
  const bars: JSX.Element[] = [];
  w.forEach((n, i) => {
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y={0} width={n} height={height} />);
    x += n;
  });
  return (
    <div style={{ textAlign: "center" }}>
      <svg width={total * module} height={height} viewBox={`0 0 ${total} ${height}`} preserveAspectRatio="none" shapeRendering="crispEdges" style={{ display: "block", margin: "0 auto", maxWidth: "100%" }} fill="#000">
        {bars}
      </svg>
      {showText && <div style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: 1 }}>{value}</div>}
    </div>
  );
}
