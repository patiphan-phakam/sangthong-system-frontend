import { tr } from "@/app/lib/pif/i18n";
import { Alert, Modal } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

type Props = {
  open: boolean;
  onClose: () => void;
  onScan: (value: string) => void;
};

// บาร์โค้ดบนบิลเป็น Code 39 (มี * ครอบหัวท้าย) — เปิด format อื่นไว้ด้วยเผื่อใช้กับบาร์โค้ดแบบอื่น
const hints = new Map();
hints.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_128,
  BarcodeFormat.EAN_13,
  BarcodeFormat.QR_CODE,
]);
hints.set(DecodeHintType.TRY_HARDER, true);

const ScannerView: React.FC<{ onScan: (value: string) => void }> = ({
  onScan,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        tr("เบราว์เซอร์นี้ไม่รองรับกล้อง (ต้องเปิดผ่าน https หรือ localhost)")
      );
      return;
    }
    let controls: IScannerControls | undefined;
    let stopped = false;

    const reader = new BrowserMultiFormatReader(hints);
    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        videoRef.current!,
        (result, _err, ctrl) => {
          if (!result || stopped) return;
          stopped = true;
          ctrl.stop();
          onScan(result.getText().replace(/\*/g, "").trim());
        }
      )
      .then((ctrl) => {
        controls = ctrl;
        if (stopped) ctrl.stop();
      })
      .catch((err) => {
        console.log(err);
        setError(tr("เปิดกล้องไม่สำเร็จ กรุณาอนุญาตการใช้กล้องในเบราว์เซอร์"));
      });

    return () => {
      stopped = true;
      controls?.stop();
    };
  }, []);

  if (error) return <Alert type="error" message={error} showIcon />;
  return (
    <div className="relative w-full">
      <video
        ref={videoRef}
        className="w-full rounded"
        muted
        playsInline
        autoPlay
      />
      <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 h-24 border-2 border-solid border-red-500 rounded" />
      <div className="text-center text-xs text-gray-500 mt-2">{tr("เล็งบาร์โค้ดให้อยู่ในกรอบสีแดง")}</div>
    </div>
  );
};

export const BarcodeScannerModal: React.FC<Props> = ({
  open,
  onClose,
  onScan,
}) => (
  <Modal
    open={open}
    onCancel={onClose}
    footer={null}
    title={tr("สแกนบาร์โค้ดเลขที่บิล")}
    destroyOnClose
    centered
  >
    {open && <ScannerView onScan={onScan} />}
  </Modal>
);
