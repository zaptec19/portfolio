import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { mallory, goudyIni } from "@/app/fonts";
import { cookies } from "next/headers";
import "./globals.css";
import Navbar from "@/components/Navbar";
import SystemOverride from "@/components/SystemOverride";
import { AnimationProvider } from "@/context/AnimationContext";
import CustomContextMenu from "@/components/CustomContextMenu";
import GhostInTheMachine from "@/components/GhostInTheMachine";
import CurveLoader from "@/components/CurveLoader";
import ReaderModeWrapper from "@/components/ReaderModeWrapper";
import CursorDot from "@/components/CursorDot";
import LenisProvider from "@/components/LenisProvider";
import { dict } from "@/dictionaries";
import { pageMetadata } from "@/utils/pageMetadata";
import { siteUrl } from "@/utils/siteUrl";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...pageMetadata(dict.site.title, "/"),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const readerMode = cookieStore.get("reader-mode")?.value === "true";

  const htmlClassName = ["scroll-smooth", mallory.variable, goudyIni.variable].join(" ");

  return (
    <html lang="en" className={htmlClassName} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`${spaceGrotesk.className} text-black antialiased selection:bg-black selection:text-white`}>
        <CurveLoader dict={dict.loader} name={dict.site.name} />
        <SystemOverride />
        <CustomContextMenu dict={dict.menu} />
        <GhostInTheMachine dict={dict.easterEgg} />
        <CursorDot />
        <AnimationProvider initialReaderMode={readerMode}>
          <Navbar dict={dict.nav} contact={dict.contact} logo={dict.site.logo} empty={dict.site.empty} cvFile={dict.cv.file} />
          <LenisProvider>
            <ReaderModeWrapper dict={dict}>{children}</ReaderModeWrapper>
          </LenisProvider>
        </AnimationProvider>
      </body>
    </html>
  );
}
