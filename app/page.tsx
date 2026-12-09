import { redirect } from "next/navigation";

import { hasSession } from "@/lib/server";

export default async function Home() {
  redirect((await hasSession()) ? "/runs" : "/login");
}
