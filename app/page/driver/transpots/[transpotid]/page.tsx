import { Card } from "antd";
import React from "react";
import FormTranspotBill from "./components/form-transpot-bill";

export default function CheckTranspot() {
  return (
    <div>
      <Card styles={{ body: { padding: 1 } }}>
        <>{`Detail Bill`}</>
        <FormTranspotBill />
      </Card>
    </div>
  );
}
