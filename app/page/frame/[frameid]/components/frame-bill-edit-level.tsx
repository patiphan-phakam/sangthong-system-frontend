import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Checkbox,
  message,
  Modal,
  Spin,
  Table,
  TablePaginationConfig,
} from "antd";
import React, { useContext, useMemo, useState } from "react";
import {
  TdataBill,
  TdataTransport,
  TFrameDetail,
  TmanagementDataDescription,
  TransportationRouteCreateInput,
  TransportationRouteDetailCreateManyInput,
} from "../../common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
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
import FrameServices from "../../services/index.service";
import { useSession } from "next-auth/react";

type Props = {
  setFrameManagementStatus: (status: boolean) => void;
  selectedFrames: TFrameDetail[];
  setSelectedFrames: (selectedFrames: TFrameDetail[]) => void;
  frameManagementStatus: boolean;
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

export const FrameBillEditLevel: React.FC<Props> = ({
  setFrameManagementStatus,
  selectedFrames,
  setSelectedFrames,
  frameManagementStatus,
}) => {
  const { data: session } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameServices(useAxiosAuth);
  const [loadingConfrime, setLoadingConfrime] = useState<boolean>(false);
  const columns: any = [
    { key: "sort", align: "center", width: 80, render: () => <DragHandle /> },
    {
      title: tr("ลำดับ"),
      dataIndex: "level",
      key: "level",
      align: "center",
    },
    {
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
    },
  ];

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    console.log(active);
    console.log(over);
    if (active.id !== over?.id) {
      const formIndex = selectedFrames.findIndex(
        (record) => record.level === active?.id
      );
      const toIndex = selectedFrames.findIndex(
        (record) => record.level === over?.id
      );
      const newData = arrayMove(selectedFrames, formIndex, toIndex);
      console.log(newData);
      setSelectedFrames(newData);
    }
  };

  const confirmOrder = async () => {
    setLoadingConfrime(true);
    const dataDetail = selectedFrames.map(
      (item: TFrameDetail, index: number) => ({
        id: item.id,
        level: index + 1,
      })
    ) as { id: number; level: number }[];

    const resUpdateLevel = await frameServices.updateLevelFrameDetail(
      dataDetail
    );
    message.success(tr("สำเร็จ"));
    setLoadingConfrime(false);
    setFrameManagementStatus(false);
  };

  return (
    <Modal
      title={tr("จัดการข้อมูลขึ้นโครง")}
      open={frameManagementStatus}
      onCancel={() => setFrameManagementStatus(false)}
      footer={false}
    >
      <Spin
        spinning={loadingConfrime}
        tip={tr("กำลังดำเนินการสร้างโปรดรอสักครู่....")}
      >
        <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
          <SortableContext
            items={selectedFrames.map((i) => i.level)}
            strategy={verticalListSortingStrategy}
          >
            <Table
              size="small"
              components={{ body: { row: Row } }}
              dataSource={selectedFrames}
              columns={columns}
              pagination={false}
              rowKey={`level`}
              scroll={{ x: "max-content" }}
            />
          </SortableContext>
        </DndContext>
        <div className=" flex justify-end pt-2">
          <Button type="primary" onClick={confirmOrder}>{tr("ยืนยัน")}</Button>
        </div>
      </Spin>
    </Modal>
  );
};
