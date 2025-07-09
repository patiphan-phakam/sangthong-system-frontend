import { CrownFilled, StarFilled, TrophyFilled } from "@ant-design/icons";

export const getMedal = (rank: number) => {
  switch (rank) {
    case 1:
      return (
        <CrownFilled className="text-yellow-500 text-2xl animate-pulse drop-shadow-lg" />
      );
    case 2:
      return <TrophyFilled className="text-gray-400 text-xl drop-shadow-md" />;
    case 3:
      return <StarFilled className="text-orange-400 text-xl drop-shadow-md" />;
    default:
      return (
        <div className="bg-gradient-to-r from-green-400 to-green-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm shadow-md">
          {rank}
        </div>
      );
  }
};
