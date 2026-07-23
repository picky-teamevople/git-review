import { auth } from "@/lib/auth";
import { Dashboard } from "@/components/Dashboard";

export default async function Page() {
  const session = await auth();
  return <Dashboard session={session} />;
}
