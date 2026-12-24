import type { Metadata } from "next";
import CvClient from "@/components/CvClient";
import { dict } from "@/dictionaries";
import { pageMetadata } from "@/utils/pageMetadata";

export const metadata: Metadata = {
  ...pageMetadata(dict.tabTitles.cv, "/cv"),
  robots: { index: false, follow: false },
};

export default function CvPage() {
  return <CvClient dict={dict.cv} footerDict={dict.footer} empty={dict.site.empty} />;
}
