export type TypeDateFilter =
  | "toDay"
  | "yesTerDay"
  | "thisWeek"
  | "lastWeek"
  | "thisMouth"
  | "lastMonth"
  | "yearToDay"
  | "threedays";

export const optionsDateFilter = [
  { value: "toDay", label: "ToDay" },
  { value: "yesTerDay", label: "Yesterday" },
  { value: "threedays", label: "3 days ago & 3 days from now" },
  { value: "thisWeek", label: "This week" },
  { value: "lastWeek", label: "Last week" },
  { value: "thisMouth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "yearToDay", label: "Year to Day" },
];
