import {
  Button,
  Card,
  Divider,
  Form,
  Input,
  Modal,
  StepProps,
  Steps,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
} from "antd";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ColumnType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { ITTransport } from "../common";
import { UserOutlined } from "@ant-design/icons";
export interface prop {
  //   dataSource: ITTransport[];
}

interface RowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  "data-row-key": string;
}

const Row = (props: RowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: props["data-row-key"],
  });

  const style: React.CSSProperties = {
    ...props.style,
    transform: CSS.Translate.toString(transform),
    transition,
    cursor: "move",
    ...(isDragging ? { position: "relative", zIndex: 9999 } : {}),
  };

  return (
    <tr
      {...props}
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
    />
  );
};

const UserTable: React.FC<prop> = (
  {
    // dataSource
  }
) => {
  const [dataSource, setDataSource] = useState([
    { id: 1, customerId: "1", customerName: "Shop 1" },
    { id: 2, customerId: "2", customerName: "Shop 2" },
    { id: 3, customerId: "3", customerName: "Shop 3" },
    { id: 4, customerId: "4", customerName: "Shop 4" },
  ]);
  const [addShopStatus, setAddShopStatus] = useState(false);
  const [step, setStep] = useState<StepProps[]>([]);
  useEffect(() => {
    if (dataSource.length > 0) {
      onSaveRoadMap();
    }
  }, [dataSource]);

  const columns: TableColumnsType<ITTransport> = [
    {
      title: "id",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "Customer",
      dataIndex: "customerName",
      key: "customerName",
    },
  ];

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        // https://docs.dndkit.com/api-documentation/sensors/pointer#activation-constraints
        distance: 1,
      },
    })
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (active.id !== over?.id) {
      setDataSource((prev) => {
        const activeIndex = prev.findIndex((i) => i.id === active.id);
        const overIndex = prev.findIndex((i) => i.id === over?.id);
        return arrayMove(prev, activeIndex, overIndex);
      });
    }
  };

  function onSaveRoadMap(): void {
    const plan: StepProps[] = dataSource.map((data) => ({
      title: data.customerName,
      status: "finish",
      icon: <UserOutlined />,
    }));
    setStep(plan);
  }

  function onAddRoadMap(): void {
    setAddShopStatus(true);
  }
  function addShop(values: any): void {
    console.log(values);
    const data = {
      id: dataSource.length + 1,
      customerId: String(dataSource.length),
      customerName: values.customerName,
      no: dataSource.length + 1,
    };
    setDataSource([...dataSource, data]);
  }

  return (
    <>
      <div className=" space-x-2">
        <Button onClick={onAddRoadMap} type="primary">
          Add
        </Button>
        <Button type="primary">Save</Button>
      </div>

      <DndContext
        sensors={sensors}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          // rowKey array
          items={dataSource.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            size="small"
            dataSource={dataSource}
            columns={columns}
            rowKey="id"
            scroll={{ x: "max-content" }}
            components={{
              body: {
                row: Row,
              },
            }}
          />
        </SortableContext>
      </DndContext>
      <Card className=" h-50  overflow-auto">
        <Steps items={step} responsive={true} />
      </Card>

      <Modal
        title={"Add Shop"}
        open={addShopStatus}
        footer={[]}
        onCancel={() => setAddShopStatus(false)}
      >
        <Form onFinish={addShop}>
          <Form.Item label="Customer Name" name="customerName">
            <Input />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Save
          </Button>
        </Form>
      </Modal>
    </>
  );
};
export default UserTable;
