import { useSession } from "next-auth/react";

export const checkModle = (module: string) => {
  const { data: session } = useSession();
  const array = session?.user.module || [];
  return array.includes(module);
};
