import type { Metadata } from "next";
import { ContactPage } from "@/screens/contactPage";

export const metadata: Metadata = {
  title: "Contact — Abd Elrahman Essam",
};

export default function Page() {
  return <ContactPage />;
}
