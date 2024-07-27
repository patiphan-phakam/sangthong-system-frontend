import dayjs from "dayjs";

export const getRangeDate = (value: string) => {
  if (value === "toDay") {
    return [dayjs(new Date()), dayjs(new Date())];
  } else if (value === "yesTerDay") {
    return [
      dayjs(new Date()).subtract(1, "day"),
      dayjs(new Date()).subtract(1, "day"),
    ];
  } else if (value === "thisWeek") {
    return [dayjs(new Date()).startOf("week"), dayjs(new Date()).endOf("week")];
  } else if (value === "lastWeek") {
    return [
      dayjs(new Date()).subtract(1, "week").startOf("week"),
      dayjs(new Date()).subtract(1, "week").endOf("week"),
    ];
  } else if (value === "thisMouth") {
    return [
      dayjs(new Date()).startOf("month"),
      dayjs(new Date()).endOf("month"),
    ];
  } else if (value === "lastMonth") {
    return [
      dayjs(new Date()).subtract(1, "month").startOf("month"),
      dayjs(new Date()).subtract(1, "month").endOf("month"),
    ];
  } else if (value === "yearToDay") {
    return [dayjs(new Date()).startOf("year"), dayjs(new Date())];
  } else {
    return undefined;
  }
};
export function formatNumberWithCommas(number: number | undefined) {
  if (number) {
    const formatter = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedNumber = formatter.format(number);
    console.log(formattedNumber);
    return formattedNumber;
  } else {
    return "";
  }
}
export function formatDate(date: string) {
  if (date !== null && date !== "-" && date !== "") {
    return dayjs(date).locale("th").format("DD-MM-YYYY");
  } else {
    return "";
  }
}
export function formatDateTime(date: string) {
  if (date !== null && date !== "-" && date !== "") {
    return dayjs(date).locale("th").format("DD-MM-YYYY HH:mm:ss น.");
  } else {
    return "";
  }
}
export function formatDateTh(date: string) {
  if (date !== null && date !== "-" && date !== "") {
    return dayjs(date).locale("th").add(543, "year").format("DD-MM-YYYY");
  } else {
    return "";
  }
}
export function formatDateTimeTh(date: string) {
  if (date !== null && date !== "-" && date !== "") {
    return dayjs(date)
      .locale("th")
      .add(543, "year")
      .format("DD-MM-YYYY HH:mm:ss น.");
  } else {
    return "";
  }
}

export function checkStatusBill(status: string | null) {
  if (status) {
    if (status === "INPROGRESS") {
      return "bg-blue-important";
    } else if (status === "NEW") {
      return "bg-yellow-important";
    } else if (status === "SUCCESS") {
      return "bg-green-important";
    } else {
      return "bg-red-important";
    }
  }
  return "";
}

export function checkBillStatus(status: string | null) {
  if (status) {
    if (status === "INPROGRESS") {
      return "blue";
    } else if (status === "NEW") {
      return "yellow";
    } else if (status === "SUCCESS") {
      return "grenn";
    } else {
      return "volcano";
    }
  }
  return "";
}
