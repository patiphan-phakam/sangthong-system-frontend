export type TypeDateFilter =
  | "toDay"
  | "yesTerDay"
  | "thisWeek"
  | "lastWeek"
  | "thisMouth"
  | "lastMonth"
  | "yearToDay";

export const optionsDateFilter = [
  { value: "toDay", label: "ToDay" },
  { value: "yesTerDay", label: "Yesterday" },
  { value: "thisWeek", label: "This week" },
  { value: "lastWeek", label: "Last week" },
  { value: "thisMouth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "yearToDay", label: "Year to Day" },
];
