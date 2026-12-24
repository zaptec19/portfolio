import type { Metadata } from "next";
import NotFoundClient from "@/components/NotFoundClient";
import { dict } from "@/dictionaries";

export const metadata: Metadata = {
  title: dict.notFound.metaTitle,
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundClient dict={dict.notFound} />;
}
