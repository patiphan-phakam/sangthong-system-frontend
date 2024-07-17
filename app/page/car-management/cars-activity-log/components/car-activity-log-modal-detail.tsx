import React, { useState } from "react";
import { ITypeCarActivitylog } from "../common";
import { Button, Modal } from "antd";

interface CarManagementModalDetailProps {
  detail: ITypeCarActivitylog;
}

export const CarActivityLogModalDetail: React.FC<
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
