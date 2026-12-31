import { redirect } from "next/navigation";
import { CodeFlow } from "@/components/code-flow";
import { getViewer } from "../session";

export default async function Join() {
  if (await getViewer()) redirect("/");
  return <CodeFlow kind="invite" />;
}
