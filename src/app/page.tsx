import TabTitleUpdater from "@/components/TabTitleUpdater";
import HomeClientWrapper from "@/components/HomeClientWrapper";
import { dict } from "@/dictionaries";

export default function Home() {
  return (
    <>
      <TabTitleUpdater dict={dict.tabTitles} />
      <HomeClientWrapper dict={dict} />
    </>
  );
}
