import { redirect } from "next/navigation";

// /nugaduh langsung ke dashboard pesanan
export default function AdminIndex() {
  redirect("/nugaduh/dashboard");
}
