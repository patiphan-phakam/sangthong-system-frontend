export type IWallboardType = {
  id: number;
  key: number;
  wlbId: string;
  userId: string;
  itemCount: number;
  billCount: number;
  Type: "withdraw" | "pack" | "check";
  createdAt: Date;
  updatedAt: Date;
  fullName: string;
};

export type RankData = {
  key: number;
  name: string;
  score: number;
  avatar: string;
};
