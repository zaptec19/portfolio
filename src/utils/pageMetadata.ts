import type { Metadata } from "next";
import { dict } from "@/dictionaries";

// Shown when a link to the site is shared. Without it, apps pick a picture off the page.
// Apps remember it by address, so give a new picture a new file name.
const previewImage = {
  url: "/images/link-preview.jpg",
  width: 1200,
  height: 630,
  alt: "Vishwa Sahay, beside a blue crystal bird",
};

/** Title, description and link-preview tags shared by every page. */
export function pageMetadata(title: string, path: string): Metadata {
  const { description, name } = dict.site;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: name,
      type: "website",
      locale: "en_US",
      images: [previewImage],
    },
    twitter: { card: "summary_large_image", title, description, images: [previewImage] },
  };
}
