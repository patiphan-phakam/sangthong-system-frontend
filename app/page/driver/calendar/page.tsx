"use client";
import Calendar, { CalendarProps } from "antd/es/calendar";
import { Dayjs } from "dayjs";
import React, { useEffect, useState } from "react";
import { DriverCalendarCreate } from "./components/create-modal";
import { useForm } from "antd/es/form/Form";
import { RcFile } from "antd/es/upload";
import { Card } from "antd";

const CalendarDriverPage: React.FC = ({}): React.ReactElement => {
  const [formAdd] = useForm();
  const [openModalAdd, setOpenModalAdd] = useState(false);

  const onPanelChange = (value: Dayjs, mode: CalendarProps<Dayjs>["mode"]) => {
    console.log(value.format("YYYY-MM-DD"), mode);
  };

  const onSave = async (values: any) => {};

  return (
    <>
      <Card>
        <DriverCalendarCreate
          formAdd={formAdd}
          onSubmitSave={onSave}
          setOpenModalAdd={setOpenModalAdd}
          openModalAdd={openModalAdd}
        />
        <Calendar onPanelChange={onPanelChange} />
      </Card>
    </>
  );
};

export default CalendarDriverPage;
