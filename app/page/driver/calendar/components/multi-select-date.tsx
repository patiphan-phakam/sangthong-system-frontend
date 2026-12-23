import { tr } from "@/app/lib/pif/i18n";
import React, { useState } from "react";
import { DatePicker, Tag, Space, Button, Card } from "antd";
import { CloseOutlined, CalendarOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";

interface MultiDatePickerProps {
  onChange?: (dates: Dayjs[]) => void;
  disablePastDates?: boolean;
  maxDates?: number;
  placeholder?: string;
}

const MultiDatePicker: React.FC<MultiDatePickerProps> = ({
  onChange,
  disablePastDates = false,
  maxDates,
  placeholder = "Click to select dates",
}) => {
  const [selectedDates, setSelectedDates] = useState<Dayjs[]>([]);
  const [pickerValue, setPickerValue] = useState<Dayjs | null>(null);

  // Handle date selection
  const handleDateSelect = (date: Dayjs | null): void => {
    if (!date) return;

    const dateString: string = date.format("YYYY-MM-DD");

    // Check if date is already selected
    const isAlreadySelected: boolean = selectedDates.some(
      (d: Dayjs) => d.format("YYYY-MM-DD") === dateString
    );

    if (isAlreadySelected) {
      // Remove date if already selected
      const newDates = selectedDates.filter(
        (d: Dayjs) => d.format("YYYY-MM-DD") !== dateString
      );
      setSelectedDates(newDates);
      onChange?.(newDates);
    } else {
      // Check max dates limit
      if (maxDates && selectedDates.length >= maxDates) {
        return;
      }

      // Add date if not selected
      const newDates = [...selectedDates, date];
      setSelectedDates(newDates);
      onChange?.(newDates);
    }

    // Clear the picker input
    setPickerValue(null);
  };

  // Remove specific date
  const removeDate = (dateToRemove: Dayjs): void => {
    const newDates = selectedDates.filter(
      (d: Dayjs) => d.format("YYYY-MM-DD") !== dateToRemove.format("YYYY-MM-DD")
    );
    setSelectedDates(newDates);
    onChange?.(newDates);
  };

  // Clear all dates
  const clearAllDates = (): void => {
    setSelectedDates([]);
    onChange?.([]);
  };

  // Custom cell render to highlight selected dates
  const dateRender = (current: Dayjs): React.ReactNode => {
    const isSelected: boolean = selectedDates.some(
      (date: Dayjs) =>
        date.format("YYYY-MM-DD") === current.format("YYYY-MM-DD")
    );

    if (isSelected) {
      return (
        <div
          className="ant-picker-cell-inner"
          style={{
            backgroundColor: "#1890ff",
            color: "white",
            borderRadius: "2px",
          }}>
          {current.date()}
        </div>
      );
    }

    return <div className="ant-picker-cell-inner">{current.date()}</div>;
  };

  // Disable past dates (optional)
  const disabledDate = (current: Dayjs): boolean => {
    if (!disablePastDates) return false;
    return current && current < dayjs().startOf("day");
  };

  return (
    <div>
      <DatePicker
        value={pickerValue}
        onChange={handleDateSelect}
        placeholder={placeholder}
        className="w-full"
        dateRender={dateRender}
        disabledDate={disabledDate}
        suffixIcon={<CalendarOutlined />}
      />
      <div className="flex items-center justify-between mb-2 ">
        <label className="text-sm font-medium">
          Selected Dates ({selectedDates.length}):
        </label>
        {selectedDates.length > 0 && (
          <Button
            size="small"
            type="link"
            onClick={clearAllDates}
            className="text-red-500 hover:text-red-700">
            Clear All
          </Button>
        )}
      </div>

      <div className="min-h-[40px] p-3 border border-gray-200 rounded-md bg-gray-50">
        {selectedDates.length === 0 ? (
          <span className="text-gray-400 text-sm">{tr("ยังไม่ได้เลือกวันที่")}</span>
        ) : (
          <Space size={[8, 8]} wrap>
            {selectedDates
              .sort((a: Dayjs, b: Dayjs) => a.valueOf() - b.valueOf())
              .map((date: Dayjs, index: number) => (
                <Tag
                  key={index}
                  closable
                  color="blue"
                  onClose={() => removeDate(date)}
                  closeIcon={<CloseOutlined />}
                  className="flex items-center">
                  {date.format("MMM DD, YYYY")}
                </Tag>
              ))}
          </Space>
        )}
      </div>
    </div>
  );
};

export default MultiDatePicker;
