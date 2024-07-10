import { useSession } from "next-auth/react";

export const checkModle = (module: string) => {
  const { data: session } = useSession();
  console.log(session);
  const array = session?.user.module || [];
  return array.includes(module);
};
