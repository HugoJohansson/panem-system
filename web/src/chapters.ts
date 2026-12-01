// Artikelns kapitel. Bara metadata, ingen modell.
export interface Chapter {
  id: string;
  /** Rubrik, som i dockans tooltip och i "Nästa"-kortet. */
  title: string;
  /** Kort namn under symbolen. */
  short: string;
  /** Kapitelnummer, utelämnat för översikten. */
  num?: number;
}

export const CHAPTERS: Chapter[] = [
  { id: "oversikt", title: "Översikt", short: "Översikt" },
  { id: "skorden", title: "Skörden", short: "Skörden", num: 1 },
  { id: "floden", title: "Spannmål", short: "Spannmål", num: 2 },
  { id: "kanslighet", title: "Känslighet och osäkerhet", short: "Känslighet", num: 3 },
  { id: "kallor", title: "Metod och källor", short: "Källor", num: 4 },
];
export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);

export function chapterLabel(c: Chapter): string {
  return c.num ? `${c.num} ${c.title}` : c.title;
}
