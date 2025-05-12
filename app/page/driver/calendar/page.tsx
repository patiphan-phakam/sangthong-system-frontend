"use client";
import Calendar, { CalendarProps } from "antd/es/calendar";
import { Dayjs } from "dayjs";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import React, { useEffect, useState } from "react";
import { DriverCalendarCreate } from "./components/create-modal";
import { useForm } from "antd/es/form/Form";
import TransportationServices from "../../transportation-line/services/index.service";
import { Badge, Card, Descriptions, Modal, theme } from "antd";
import { TdataTransport } from "../../frame/common";
import DriverCalendarServices from "./services/index.service";
import { TDriverCalendar } from "./types/driverCalendar.type";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { CalendarMode } from "antd/es/calendar/generateCalendar";

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Asia/Bangkok");

const CalendarDriverPage: React.FC = ({}): React.ReactElement => {
  const { token } = theme.useToken();
  const [formAdd] = useForm();
  const useAxiosAuth = UseAxiosAuth();
  const transportationServices = TransportationServices(useAxiosAuth);
  const driverCalendarServices = DriverCalendarServices(useAxiosAuth);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [driverCalendar, setDriverCalendar] = useState<TDriverCalendar[]>([]);
  const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSchedule, setSelectedSchedule] =
    useState<TDriverCalendar | null>(null);
  const [scheduleData, setScheduleData] = useState<TDriverCalendar[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs());
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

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
  };

  useEffect(() => {
    getConfig();
  }, []);

  useEffect(() => {
    fetchData();
  }, [loading]);

  const onSave = async (values: any) => {
    const data = {
      transportName: transportations.find(
        (x) => x.tptlId === values["transportId"]
      )?.name,
      startDate: values["date"][0],
      endDate: values["date"][1],
      note: values["note"],
      transportId: values["transportId"],
    };
    driverCalendarServices.create(data).finally(() => {
      setLoading(true);
      setOpenModalAdd(false);
    });
  };

  const onDelete = async (calendarId: string) => {
    driverCalendarServices.delete(calendarId).finally(() => {
      setLoading(true);
    });
  };

  const getTransportColor = (transportName: string): string => {
    if (!transportColors[transportName]) {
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
      transportColors[transportName] = colors[index];
    }
    return transportColors[transportName];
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
              color={getTransportColor(schedule.transportName)}
              text={
                <span
                  className="cursor-pointer text-xs hover:text-blue-500"
                  onClick={() => handleScheduleClick(schedule)}>
                  {schedule.transportName}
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

  return (
    <>
      <Card>
        <DriverCalendarCreate
          formAdd={formAdd}
          onSubmitSave={onSave}
          setOpenModalAdd={setOpenModalAdd}
          openModalAdd={openModalAdd}
          transportations={transportations}
        />
        <Calendar dateCellRender={dateCellRender} />
      </Card>

      {selectedSchedule && (
        <Modal
          title={`Transport Schedule: ${selectedSchedule.transportName}`}
          open={isModalOpen}
          onCancel={handleModalClose}
          footer={null}
          width={600}>
          <Descriptions bordered column={1}>
            <Descriptions.Item label="Transport Name">
              {selectedSchedule.transportName}
            </Descriptions.Item>
            <Descriptions.Item label="Duration">
              {formatDuration(selectedSchedule)}
            </Descriptions.Item>
            {/* <Descriptions.Item label="Transport ID">
              {selectedSchedule.transportId}
            </Descriptions.Item>
            <Descriptions.Item label="Calendar ID">
              {selectedSchedule.calendarId}
            </Descriptions.Item> */}
            <Descriptions.Item label="Note">
              {selectedSchedule.note || "No notes"}
            </Descriptions.Item>
            <Descriptions.Item label="Created">
              {dayjs(selectedSchedule.createdAt).format("YYYY-MM-DD HH:mm")}
            </Descriptions.Item>
            <Descriptions.Item label="Last Updated">
              {dayjs(selectedSchedule.updatedAt).format("YYYY-MM-DD HH:mm")}
            </Descriptions.Item>
          </Descriptions>
        </Modal>
      )}
    </>
  );
};

export default CalendarDriverPage;
