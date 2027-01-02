import type { Metadata } from "next";
import { AboutPage } from "@/screens/aboutPage";

export const metadata: Metadata = {
  title: "About — Abd Elrahman Essam",
};

export default function Page() {
  return <AboutPage />;
}
