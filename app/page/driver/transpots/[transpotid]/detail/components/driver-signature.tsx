import { tr } from "@/app/lib/pif/i18n";
import { Button, Image } from "antd";
import { RcFile } from "antd/es/upload";
import React, { useRef, useState, useEffect } from "react";
interface props {
  signatureShow: { driverDetailId: string; image?: string };
  onUpdateSignature: (driverDetailId: string, image: RcFile) => void;
}
const DriverSignature: React.FC<props> = ({
  signatureShow,
  onUpdateSignature,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);

  const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      const { x, y } = getCoords(event);
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      const { x, y } = getCoords(event);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setImageData(null);
    }
  };

  const saveImage = async () => {
    const file = await canvasToRcFile(canvasRef);
    if (file) {
      onUpdateSignature(signatureShow.driverDetailId, file);
    }

    // Optional: trigger download
    // const link = document.createElement("a");
    // link.download = "signature.png";
    // link.href = dataUrl;
    // link.click();
  };
  const canvasToRcFile = (
    canvasRef: React.RefObject<HTMLCanvasElement>,
    fileName = "signature.png"
  ): Promise<RcFile | null> => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);

      canvas.toBlob((blob) => {
        if (!blob) return resolve(null);

        const file = new File([blob], fileName, {
          type: blob.type,
        }) as RcFile;

        // RcFile is essentially File + extra properties, add dummy UID
        file.uid = `${Date.now()}`;

        resolve(file);
      }, "image/png");
    });
  };
  const getCoords = (event: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;

    if ("touches" in event) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else {
      clientX = event.clientX;
      clientY = event.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#000";
      }
    }
  }, []);

  return (
    <div className=" w-full">
      <canvas
        ref={canvasRef}
        height={400}
        width={300}
        style={{ border: "1px solid #ccc", touchAction: "none" }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        onTouchCancel={stopDrawing}
      />
      <div style={{ marginTop: "10px" }} className=" space-x-2">
        <Button onClick={clearCanvas}>{tr("ล้าง")}</Button>
        <Button onClick={saveImage} type="primary">
          {tr("บันทึก")}
        </Button>
      </div>
      {signatureShow.image && (
        <div>
          <h4>Preview:</h4>
          <Image
            style={{ height: 80 }}
            src={
              signatureShow.image
                ? `${process.env.BACKEND_URL}/api/public/driver-detail/signature/${signatureShow.image}`
                : "error"
            }
            // fallback={blankImage}
          />
        </div>
      )}
    </div>
  );
};

export default DriverSignature;
