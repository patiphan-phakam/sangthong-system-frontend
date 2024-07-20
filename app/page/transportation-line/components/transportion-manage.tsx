import {
  Button,
  Card,
  Divider,
  Form,
  Input,
  message,
  Modal,
  Select,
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
import { ITCustomer, ITTransport, ITTransportForm } from "../common";
import { UserOutlined } from "@ant-design/icons";
import { useForm } from "antd/es/form/Form";
export interface prop {
  transpotLineManage: {
    tptlId: string;
    transpotLine: ITTransport[];
  };
  customerList: ITCustomer[];
  onSaveRoadMap: (transpotId: string, trabspotLine: ITTransportForm[]) => void;
  handleCloseModal: () => void;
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

const TransportionManage: React.FC<prop> = ({
  transpotLineManage,
  customerList,
  onSaveRoadMap,
  handleCloseModal,
}) => {
  const [addCusForm] = useForm();
  const [dataSource, setDataSource] = useState<ITTransportForm[]>([]);
  const [addShopStatus, setAddShopStatus] = useState(false);
  const [step, setStep] = useState<StepProps[]>([]);
  useEffect(() => {
    addCusForm.resetFields();
    setAddShopStatus(false);
    setDataSource(transpotLineManage.transpotLine);
  }, [transpotLineManage]);
  // useEffect(() => {
  //   onSaveRoadMap(transpotLineManage.tptlId, dataSource);
  // }, [dataSource]);

  const columns: TableColumnsType<ITTransportForm> = [
    {
      title: "level",
      dataIndex: "level",
      key: "level",
    },
    {
      title: "Customer",
      dataIndex: "cusName",
      key: "cusName",
    },
    {
      title: "Delete",
      dataIndex: "level",
      key: "level",
      render: (data, record, index) => (
        <Button onClick={() => deleteLine(data)} type="primary" danger>
          ลบ
        </Button>
      ),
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
      // setDataSource((prev) => {
      //   const activeIndex = prev.findIndex((i) => i.level === active.id);
      //   const overIndex = prev.findIndex((i) => i.level === over?.id);
      //   return arrayMove(prev, activeIndex, overIndex);
      // });

      const activeIndex = dataSource.findIndex((i) => i.level === active.id);
      const overIndex = dataSource.findIndex((i) => i.level === over?.id);
      const data = arrayMove(dataSource, activeIndex, overIndex);
      onSaveRoadMap(transpotLineManage.tptlId, data);
      setDataSource(data);
    }
  };

  function deleteLine(level: number): void {
    const data = dataSource.filter((field) => field.level !== level);
    // setDataSource(data);
    onSaveRoadMap(transpotLineManage.tptlId, data);
  }
  function onAddRoadMap(): void {
    setAddShopStatus(true);
  }
  function addShopToLine(values: any): void {
    const customer = customerList.findLast((cus) => cus.cusId === values.cusId);
    if (customer) {
      const data = {
        id: dataSource.length + 1,
        cusId: customer.cusId,
        cusName: `${customer.titleName}${customer.firstName} ${customer.lastName}`,
        level: dataSource.length + 1,
      };
      // setDataSource([...dataSource, data]);
      onSaveRoadMap(transpotLineManage.tptlId, [...dataSource, data]);
    } else {
      message.error("ผิดพลาด ไม่สามาถเพิ่ม ลูกค้าได้");
    }
  }

  return (
    <Modal
      footer={[]}
      open={transpotLineManage.tptlId ? true : false}
      onCancel={handleCloseModal}
    >
      <div>
        <br />
      </div>
      <div className="flex justify-end">
        <Button onClick={onAddRoadMap} type="primary">
          Add
        </Button>
        {/* <Button type="primary">Save</Button> */}
      </div>

      <DndContext
        sensors={sensors}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          // rowKey array
          items={dataSource.map((i) => i.level)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            size="small"
            dataSource={dataSource}
            columns={columns}
            pagination={false}
            rowKey="level"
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
        <Form onFinish={addShopToLine} form={addCusForm}>
          <Form.Item label="Customer Name" name="cusId">
            <Select
              options={customerList.map((cus) => ({
                value: cus.cusId,
                label: `${cus.titleName}${cus.firstName} ${cus.lastName}`,
              }))}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Save
          </Button>
        </Form>
      </Modal>
    </Modal>
  );
};
export default TransportionManage;
