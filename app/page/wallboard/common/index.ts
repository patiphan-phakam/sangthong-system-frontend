export type IWallboardType = {
  id: number;
  wlbId: string;
  userId: string;
  itemCount: number;
  billCount: number;
  Type: string;
  createdAt: Date;
  updatedAt: Date;
};

export type RankData = {
  key: number;
  name: string;
  score: number;
  avatar: string;
};
