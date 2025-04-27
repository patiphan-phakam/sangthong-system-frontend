import { Button, Checkbox, Modal, Table, TablePaginationConfig } from "antd";
import React, { useContext, useMemo, useState } from "react";
import { TdataTransport, TmanagementDataDescription } from "../../common";
import { formatDate } from "@/utils";
import Link from "next/link";
import { Key } from "antd/es/table/interface";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DndContext, DragEndEvent } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SyntheticListenerMap } from "@dnd-kit/core/dist/hooks/utilities";
import { HolderOutlined } from "@ant-design/icons";
type Props = {
  onCloseFrameManagement: () => void;
  selectedFrames: TdataTransport[];
  setSelectedFrames: (selectedFrames: TdataTransport[]) => void;
};
interface RowContextProps {
  setActivatorNodeRef?: (element: HTMLElement | null) => void;
  listeners?: SyntheticListenerMap;
}
const RowContext = React.createContext<RowContextProps>({});
const DragHandle: React.FC = () => {
  const { setActivatorNodeRef, listeners } = useContext(RowContext);
  return (
    <Button
      type="text"
      size="small"
      icon={<HolderOutlined />}
      style={{ cursor: "move" }}
      ref={setActivatorNodeRef}
      {...listeners}
    />
  );
};
interface RowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  "data-row-key": string;
}

const Row: React.FC<RowProps> = (props) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props["data-row-key"] });

  const style: React.CSSProperties = {
    ...props.style,
    transform: CSS.Translate.toString(transform),
    transition,
    ...(isDragging ? { position: "relative", zIndex: 9999 } : {}),
  };

  const contextValue = useMemo<RowContextProps>(
    () => ({ setActivatorNodeRef, listeners }),
    [setActivatorNodeRef, listeners]
  );

  return (
    <RowContext.Provider value={contextValue}>
      <tr {...props} ref={setNodeRef} style={style} {...attributes} />
    </RowContext.Provider>
  );
};

export const FrameDescriptionManage: React.FC<Props> = ({
  onCloseFrameManagement,
  selectedFrames,
  setSelectedFrames,
}) => {
  const columns: any = [
    { key: "sort", align: "center", width: 80, render: () => <DragHandle /> },
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) => index + 1,
    },

    {
      title: "ชื่อสายขนส่ง",
      dataIndex: "tptlName",
      key: "tptlName",
    },
  ];
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    console.log({ active, over });
    if (active.id !== over?.id) {
      const activeIndex = selectedFrames.findIndex(
        (record) => record.id === active?.id
      );
      const overIndex = selectedFrames.findIndex(
        (record) => record.id === over?.id
      );
      const newData = arrayMove(selectedFrames, activeIndex, overIndex);
      setSelectedFrames(newData);
    }
  };
  return (
    <Modal
      title={"จัดการข้อมูลขึ้นโครง"}
      open={true}
      onCancel={onCloseFrameManagement}
      footer={false}
    >
      <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
        <SortableContext
          items={selectedFrames.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            size="small"
            components={{ body: { row: Row } }}
            dataSource={selectedFrames}
            columns={columns}
            pagination={false}
            rowKey={`id`}
            scroll={{ x: "max-content" }}
            // rowSelection={rowSelection}
          />
        </SortableContext>
      </DndContext>
    </Modal>
  );
};
