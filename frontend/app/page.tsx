import { cookies } from "next/headers";
import { redirect } from "next/navigation";
export default async function Home() { const token = (await cookies()).get("astu_session")?.value; redirect(token ? "/chat" : "/login"); }
