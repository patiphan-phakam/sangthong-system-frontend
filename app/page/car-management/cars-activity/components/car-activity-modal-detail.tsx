import { tr } from "@/app/lib/pif/i18n";
import React, { useState } from "react";
import { ITypeCarActivity } from "../common";
import { Button, Modal } from "antd";

interface CarManagementModalDetailProps {
  detail: ITypeCarActivity;
}

export const CarActivityModalDetail: React.FC<
  CarManagementModalDetailProps
> = ({ detail }): React.ReactElement => {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <>
      <Button type="primary" ghost onClick={() => setModalOpen(true)}>
        {tr("รายละเอียด")}
      </Button>
      <Modal
        title={tr("รายละเอียด")}
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        footer={false}
      >
        <p>Some contents...</p>
        <p>Some contents...</p>
        <p>Some contents...</p>
      </Modal>
    </>
  );
};
