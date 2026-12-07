/*
  The shapes the studio edits for site-wide settings, and the field list for
  page copy. No server imports: the editors load this in the browser, and the
  server's checks read the same list, so a field cannot exist in one and not
  the other.
*/

export type SettingKey = "site" | "nav" | "copy";

export type SiteDraft = {
  name: string;
  url: string;
  tagline: string;
  email: string;
  instagram: string;
};

export type NavItemDraft = { href: string; label: string };
export type NavDraft = { items: NavItemDraft[] };

/** Section -> field -> text. Mirrors `Copy` in lib/content.ts. */
export type CopyDraft = Record<string, Record<string, string>>;

export type CopyField = {
  key: string;
  label: string;
  /** Where it shows, for the hint under the field. */
  hint: string;
  multiline?: boolean;
  max: number;
};

export type CopySection = { key: string; title: string; fields: CopyField[] };

const TITLE: CopyField = { key: "title", label: "Page title", hint: "The large heading, also the browser tab title.", max: 120 };
const INTRO: CopyField = { key: "intro", label: "Introduction", hint: "The paragraph under the title.", multiline: true, max: 1200 };
const DESCRIPTION: CopyField = {
  key: "description",
  label: "Search description",
  hint: "Shown under the page's title in search results and link previews. Around 150 characters.",
  multiline: true,
  max: 300,
};

/** Every line of page copy the site reads from `settings.copy`, grouped by
 *  the page it appears on. */
export const COPY_SECTIONS: CopySection[] = [
  {
    key: "home",
    title: "Home page",
    fields: [
      { key: "heroHeading", label: "Main heading", hint: "The large line at the top of the home page.", max: 120 },
      { key: "heroLead", label: "Introduction", hint: "The paragraph under the main heading.", multiline: true, max: 600 },
      { key: "collectionsHeading", label: "Collections heading", hint: "Above the row of collections.", max: 120 },
      { key: "projectsHeading", label: "Projects heading", hint: "Above the featured projects.", max: 120 },
      { key: "eventsHeading", label: "Events heading", hint: "Above the list of events.", max: 120 },
    ],
  },
  {
    key: "footer",
    title: "Footer, on every page",
    fields: [
      { key: "promptHeading", label: "Prompt heading", hint: "The commission prompt at the foot of every page.", max: 120 },
      { key: "promptBody", label: "Prompt text", hint: "The sentence or two under it.", multiline: true, max: 600 },
    ],
  },
  ...(
    [
      ["collections", "Collections page"],
      ["projects", "Projects page"],
      ["events", "Events page"],
    ] as const
  ).map(([key, title]) => ({ key, title, fields: [TITLE, INTRO, DESCRIPTION] })),
  {
    key: "collectionOrder",
    title: "Collection pages: the order prompt",
    fields: [
      { key: "heading", label: "Heading", hint: "Under the pieces on every collection page.", max: 120 },
      { key: "body", label: "Text", hint: "What to send to get a price.", multiline: true, max: 600 },
      { key: "button", label: "Button", hint: "Links to the custom orders page.", max: 60 },
    ],
  },
  {
    key: "contact",
    title: "Custom orders page",
    fields: [
      TITLE,
      INTRO,
      DESCRIPTION,
      { key: "asideHeading", label: "Side heading", hint: "Above the email and Instagram links, beside the form.", max: 120 },
      { key: "asideBody", label: "Side text", hint: "Under that heading.", multiline: true, max: 600 },
      { key: "stepsHeading", label: "Steps heading", hint: "Above the numbered commission steps.", max: 120 },
      {
        key: "steps",
        label: "Commission steps",
        hint: "One step per line. Shown as a numbered list.",
        multiline: true,
        max: 1200,
      },
    ],
  },
  {
    key: "notFound",
    title: "Page not found",
    fields: [
      { key: "title", label: "Heading", hint: "When a link points at a page that is not there.", max: 120 },
      { key: "intro", label: "Text", hint: "Above the links back into the site.", multiline: true, max: 600 },
    ],
  },
];
