import React, { useEffect, useState } from "react";
import { Row, Col, Button, Input } from "antd";

interface NumpadProps {
  valueNumpad: string;
  setValueNumpad: (value: string) => void;
  onChange?: (value: string) => void;
  maxLength?: number;
}

const Numpad: React.FC<NumpadProps> = ({
  valueNumpad,
  setValueNumpad,
  onChange,
  maxLength = 10,
}) => {
  const handleClick = (input: string) => {
    let newValue = valueNumpad;

    if (input === "C") {
      newValue = "";
    } else if (input === "⌫") {
      newValue = valueNumpad.slice(0, -1);
    } else if (valueNumpad.length < maxLength) {
      newValue = valueNumpad + input;
    }

    setValueNumpad(newValue);
    onChange?.(newValue);
  };

  const buttons = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["C", "0", "⌫"],
  ];

  return (
    <div style={{ maxWidth: 300, margin: "auto" }}>
      <Input
        value={valueNumpad}
        readOnly
        style={{ marginBottom: 16, fontSize: 18, textAlign: "center" }}
      />
      {buttons.map((row, rowIndex) => (
        <Row gutter={[8, 8]} key={rowIndex} justify="center">
          {row.map((btn) => (
            <Col span={8} key={btn}>
              <Button block size="large" onClick={() => handleClick(btn)}>
                {btn}
              </Button>
            </Col>
          ))}
        </Row>
      ))}
    </div>
  );
};

export default Numpad;
