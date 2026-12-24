import AboutClient from "@/components/AboutClient";
import { dict } from "@/dictionaries";
import { pageMetadata } from "@/utils/pageMetadata";

export const metadata = pageMetadata(dict.tabTitles.about, "/about");

export default function AboutPage() {
  return <AboutClient dict={dict.about} quote={dict.cta} footerDict={dict.footer} empty={dict.site.empty} />;
}
