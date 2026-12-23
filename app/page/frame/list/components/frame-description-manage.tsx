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
  TdataTransport,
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

export type TdataFrameList = TdataTransport & {
  frameId?: string;
  carId?: null;
  frameStatus?: string;
  userId?: string;
  carName?: string | null;
  tptlName?: string;
  carMileage?: string | null;
  carRegistration?: string | null;
};
type Props = {
  onCloseFrameManagement: () => void;
  selectedFrames: TdataFrameList[];
  setSelectedFrames: (selectedFrames: TdataFrameList[]) => void;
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

interface TdataTransportNew extends TdataTransport {
  frameId: string;
}

export const FrameDescriptionManage: React.FC<Props> = ({
  onCloseFrameManagement,
  selectedFrames,
  setSelectedFrames,
}) => {
  const { data: session } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameServices(useAxiosAuth);
  const [loadingConfrime, setLoadingConfrime] = useState<boolean>(false);
  const columns: any = [
    { key: "sort", align: "center", width: 80, render: () => <DragHandle /> },
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) => index + 1,
    },

    {
      title: tr("ชื่อสายขนส่ง"),
      dataIndex: "tptlName",
      key: "tptlName",
    },
  ];

  const onDragEnd = ({ active, over }: DragEndEvent) => {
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

  const confirmOrder = async () => {
    setLoadingConfrime(true);
    const data = {
      name: "name",
      createBy: session?.user.userId,
      carRegistration: "",
      carMileage: "",
    } as TransportationRouteCreateInput;
    const resultCreate = await frameServices.transportationRouteCreateArgs(
      data
    );
    if (resultCreate) {
      const dataDetail = selectedFrames.map(
        (item: TdataFrameList, index: number) => ({
          frameId: item.frameId,
          trId: resultCreate.trId,
          tptlId: item.tptlId,
          name: item.tptlName,
          level: index.toString(),
        })
      ) as TransportationRouteDetailCreateManyInput[];
      const transportationRouteDetailCreateManyInput =
        await frameServices.transportationRouteDetailCreateManyInput(
          dataDetail
        );
      if (transportationRouteDetailCreateManyInput.count > 0) {
        message.success(tr("สำเร็จ"));
        onCloseFrameManagement();
      }
    }
  };

  return (
    <Modal
      title={tr("จัดการข้อมูลขึ้นโครง")}
      open={true}
      onCancel={onCloseFrameManagement}
      footer={false}
    >
      <Spin
        spinning={loadingConfrime}
        tip={tr("กำลังดำเนินการสร้างโปรดรอสักครู่....")}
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
        <div className=" flex justify-end pt-2">
          <Button type="primary" onClick={confirmOrder}>{tr("ยืนยัน")}</Button>
        </div>
      </Spin>
    </Modal>
  );
};
