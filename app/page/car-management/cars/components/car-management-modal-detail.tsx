import React, { useState } from "react";
import { ITypeCar } from "../common";
import { Button, Modal } from "antd";

interface CarManagementModalDetailProps {
  detail: ITypeCar;
}

export const CarManagementModalDetail: React.FC<
  CarManagementModalDetailProps
> = ({ detail }): React.ReactElement => {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <>
      <Button type="primary" ghost onClick={() => setModalOpen(true)}>
        {`รายละเอียด`}
      </Button>
      <Modal
        title="รายละเอียด"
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
