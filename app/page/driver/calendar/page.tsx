"use client";
import { tr } from "@/app/lib/pif/i18n";
import Calendar, { CalendarProps } from "antd/es/calendar";
import { Dayjs } from "dayjs";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import React, { useEffect, useState } from "react";
import { DriverCalendarCreate } from "./components/create-modal";
import { useForm } from "antd/es/form/Form";
import TransportationServices from "../../transportation-line/services/index.service";
import {
  Badge,
  Button,
  Card,
  Descriptions,
  Modal,
  Tabs,
  TabsProps,
  theme,
} from "antd";
import { TdataTransport } from "../../frame/common";
import DriverCalendarServices from "./services/index.service";
import { TDriverCalendar, TUser } from "./types/driverCalendar.type";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { CalendarMode } from "antd/es/calendar/generateCalendar";
import UserServices from "../../users-management/users/services/index.service";
import CalendarUserManagement, {
  ICalendarUser,
} from "./components/create-teams";

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Asia/Bangkok");

const CalendarDriverPage: React.FC = ({}): React.ReactElement => {
  const { token } = theme.useToken();
  const [formAdd] = useForm();
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const driverCalendarServices = DriverCalendarServices(useAxiosAuth);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [driverCalendar, setDriverCalendar] = useState<TDriverCalendar[]>([]);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSchedule, setSelectedSchedule] =
    useState<TDriverCalendar | null>(null);
  const [scheduleData, setScheduleData] = useState<TDriverCalendar[]>([]);
  const [userAll, setUserAll] = useState<TUser[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs());
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [calendarUser, setCalendarUser] = useState<ICalendarUser[]>([]);

  const transportColors: Record<string, string> = {};
  const fetchData = async () => {
    const res = await driverCalendarServices.findAll();
    setScheduleData(res);
    setLoading(false);
  };

  const getConfig = async () => {
    const transportations =
      await transportationServices.findTransportsOptions();
    setTransportations(transportations);
    const res = await userServices.findAllUser();
    setUserAll(res);
  };

  useEffect(() => {
    getConfig();
  }, []);

  useEffect(() => {
    if (loading) fetchData();
  }, [loading]);

  const fecthCalendar = async () => {
    const res = await driverCalendarServices.findAllCalendarUser();
    setCalendarUser(res);
    setLoading(false);
  };

  useEffect(() => {
    if (loading) fecthCalendar();
  }, [loading]);

  const onSave = async () => {
    formAdd.validateFields().then((values) => {
      const data = {
        date: values["date"],
        note: values["note"],
        transport: values["transport"],
        calendarUserId: values["calendarUserId"],
      };
      driverCalendarServices.create(data).finally(() => {
        setLoading(true);
        setOpenModalAdd(false);
      });
      formAdd.resetFields();
    });
  };

  const onDelete = async (calendarId: string) => {
    driverCalendarServices.delete(calendarId).finally(() => {
      setLoading(true);
      setIsModalOpen(false);
    });
  };

  const getTransportColor = (calendarId: string): string => {
    if (!transportColors[calendarId]) {
      const colors: string[] = [
        token.colorPrimary,
        token.colorSuccess,
        token.colorWarning,
        token.colorError,
        "#722ed1",
        "#13c2c2",
        "#eb2f96",
        "#faad14",
      ];
      const index = Object.keys(transportColors).length % colors.length;
      transportColors[calendarId] = colors[index];
    }
    return transportColors[calendarId];
  };

  const getScheduleDatesRange = (
    startDate: string,
    endDate: string
  ): string[] => {
    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const dates: string[] = [];
    let currentDate = start.startOf("day");

    while (currentDate.isBefore(end) || currentDate.isSame(end, "day")) {
      dates.push(currentDate.format("YYYY-MM-DD"));
      currentDate = currentDate.add(1, "day");
    }

    return dates;
  };

  const getSchedulesByDate = (): Record<string, TDriverCalendar[]> => {
    const schedulesByDate: Record<string, TDriverCalendar[]> = {};

    scheduleData.forEach((schedule) => {
      const dateRange = getScheduleDatesRange(
        schedule.startDate.toString(),
        schedule.endDate.toString()
      );

      dateRange.forEach((date) => {
        if (!schedulesByDate[date]) {
          schedulesByDate[date] = [];
        }
        schedulesByDate[date].push(schedule);
      });
    });

    return schedulesByDate;
  };

  const schedulesByDate = getSchedulesByDate();

  const formatDuration = (schedule: TDriverCalendar): string => {
    const start = dayjs(schedule.startDate).format("MMM D, HH:mm");
    const end = dayjs(schedule.endDate).format("MMM D, HH:mm");
    return `${start} - ${end}`;
  };

  const onPanelChange = (date: Dayjs, mode: CalendarMode): void => {
    setSelectedMonth(date);
  };

  const dateCellRender = (date: Dayjs): React.ReactNode => {
    const dateStr = date.format("YYYY-MM-DD");
    const schedulesForDate = schedulesByDate[dateStr] || [];

    return (
      <ul className="px-0 m-0 list-none">
        {schedulesForDate.map((schedule) => (
          <li key={schedule.id} className="mb-1">
            <Badge
              status="processing"
              color={getTransportColor(schedule.calendarId)}
              text={
                <span
                  className="cursor-pointer text-xs hover:text-blue-500"
                  onClick={() => handleScheduleClick(schedule)}>
                  {`${schedule.transport.map((x) => x.name)}-(${
                    schedule.calendarUser?.name || "No name"
                  })`}
                </span>
              }
            />
          </li>
        ))}
      </ul>
    );
  };

  const handleScheduleClick = (schedule: TDriverCalendar): void => {
    setSelectedSchedule(schedule);
    setIsModalOpen(true);
  };

  const handleModalClose = (): void => {
    setIsModalOpen(false);
  };

  const items: TabsProps["items"] = [
    {
      key: "1",
      label: tr("ปฏิทิน"),
      children: (
        <>
          <DriverCalendarCreate
            formAdd={formAdd}
            onSubmitSave={onSave}
            setOpenModalAdd={setOpenModalAdd}
            openModalAdd={openModalAdd}
            transportations={transportations}
            userAll={userAll}
            calendarUser={calendarUser}
          />
          <Calendar cellRender={dateCellRender} />
        </>
      ),
    },
    {
      key: "2",
      label: tr("ปฏิทินทีม"),
      children: (
        <>
          <CalendarUserManagement
            userAll={userAll}
            dataSource={calendarUser}
            loading={loading}
            setLoading={setLoading}
          />
        </>
      ),
    },
  ];

  return (
    <>
      <Card>
        <Tabs defaultActiveKey="1" items={items} />
      </Card>
      {selectedSchedule && (
        <Modal
          title={`Transport Schedule: ${selectedSchedule.transport
            .map((x) => x.name)
            .join(", ")}`}
          open={isModalOpen}
          onCancel={handleModalClose}
          footer={null}
          width={600}>
          <Descriptions bordered column={1}>
            <Descriptions.Item label={tr("ชื่อสายขนส่ง")}>
              {selectedSchedule.transport.map((x) => x.name).join(", ")}
            </Descriptions.Item>
            <Descriptions.Item label={tr("ระยะเวลา")}>
              {formatDuration(selectedSchedule)}
            </Descriptions.Item>
            {/* <Descriptions.Item label="รหัสสายขนส่ง">
              {selectedSchedule.transportId}
            </Descriptions.Item> */}
            <Descriptions.Item label={tr("ทีม")}>
              {selectedSchedule.calendarUser?.name || "No name"}
            </Descriptions.Item>
            <Descriptions.Item label={tr("หมายเหตุ")}>
              {selectedSchedule.note || "No notes"}
            </Descriptions.Item>
            <Descriptions.Item label={tr("สร้างเมื่อ")}>
              {dayjs(selectedSchedule.createdAt).format("YYYY-MM-DD HH:mm")}
            </Descriptions.Item>
            <Descriptions.Item label={tr("แก้ไขล่าสุด")}>
              {dayjs(selectedSchedule.updatedAt).format("YYYY-MM-DD HH:mm")}
            </Descriptions.Item>
          </Descriptions>
          <div className="flex justify-center m-2">
            <Button
              type="primary"
              onClick={() => onDelete(selectedSchedule.calendarId)}
              danger>
              {tr("ลบ")}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default CalendarDriverPage;
