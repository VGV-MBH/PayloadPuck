import type { ComponentConfig, SlotComponent } from "@puckeditor/core";

/**
 * Widget registry (FR-204 / T-025 seed): Heading, Text, Image, Card, TwoColumns.
 * One registry feeds BOTH the editor canvas and the public renderer (FR-402 single preview).
 * Accessibility DoD (NFR-302) is declared per widget — CI gate wiring is T-051, out of slice.
 */

const heading: ComponentConfig<{ text: string; level: "h1" | "h2" | "h3" }> = {
  fields: {
    text: { type: "text", label: "Text" },
    level: {
      type: "select",
      label: "Ebene",
      options: [
        { label: "Überschrift 1", value: "h1" },
        { label: "Überschrift 2", value: "h2" },
        { label: "Überschrift 3", value: "h3" },
      ],
    },
  },
  defaultProps: { text: "Neue Überschrift", level: "h2" },
  render: ({ text, level }) => {
    const Tag = level;
    return <Tag>{text}</Tag>;
  },
};

const text: ComponentConfig<{ body: string }> = {
  fields: { body: { type: "textarea", label: "Absatz" } },
  defaultProps: { body: "Neuer Absatz" },
  render: ({ body }) => <p>{body}</p>,
};

const image: ComponentConfig<{ src: string; alt: string }> = {
  fields: {
    src: { type: "text", label: "Bild-URL" },
    alt: { type: "text", label: "Alternativtext (Pflicht für WCAG)" },
  },
  defaultProps: { src: "/placeholder.svg", alt: "" },
  render: ({ src, alt }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <>{src ? <img src={src} alt={alt} style={{ maxWidth: "100%" }} /> : null}</>
  ),
};

/** Nesting container — depth limit validated server-side (FR-202), not in the component. */
const card: ComponentConfig<{ title: string; children?: SlotComponent }> = {
  fields: {
    title: { type: "text", label: "Titel" },
    children: { type: "slot", label: "Inhalt" },
  },
  defaultProps: { title: "Karte" },
  render: ({ title, children: Children }) => (
    <section style={{ border: "1px solid #d0d0d0", borderRadius: 8, padding: 16 }} aria-label={title}>
      <h3>{title}</h3>
      <div>{typeof Children === "function" ? <Children /> : null}</div>
    </section>
  ),
};

/** Two-column layout (FR-201): left/right independently filled (full-width = no columns). */
const twoColumns: ComponentConfig<{ left?: SlotComponent; right?: SlotComponent }> = {
  fields: {
    left: { type: "slot", label: "Linke Spalte" },
    right: { type: "slot", label: "Rechte Spalte" },
  },
  defaultProps: {},
  render: ({ left: Left, right: Right }) => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <div>{typeof Left === "function" ? <Left /> : null}</div>
      <div>{typeof Right === "function" ? <Right /> : null}</div>
    </div>
  ),
};

export const widgetRegistry = { heading, text, image, card, twoColumns };

export type WidgetKey = keyof typeof widgetRegistry;

/** Registry keys a tenant allow-list may reference (validated against this list server-side). */
export const widgetKeys = Object.keys(widgetRegistry) as WidgetKey[];
