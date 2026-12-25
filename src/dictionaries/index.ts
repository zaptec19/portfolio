import en from "./en.json";

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface Project {
  id: string;
  featured?: boolean;
  title: string;
  /** Shown between the title and the subtitle, when the title is the project rather than the job. */
  role?: string;
  subtitle?: string;
  dates?: string;
  /** One or two lines for the closed card. */
  summary?: string;
  description: string;
  tech: string[];
  stats?: { label: string; value: string }[];
  github: string;
  /** The working site, when there is one. "demo" is where to read more. */
  live?: string;
  demo: string;
  images: ProjectImage[];
}

/** The shape of en.json, the only place site text lives. */
export type Dictionary = Omit<typeof en, "projects"> & {
  projects: Omit<(typeof en)["projects"], "list"> & { list: Project[] };
};

export const dict: Dictionary = en;

/** Look up one of the links in contact.social by its id. */
export const socialHref = (id: string) =>
  dict.contact.social.find((link) => link.id === id)?.href ?? "";
