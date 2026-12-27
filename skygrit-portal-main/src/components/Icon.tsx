const ICONS = import.meta.glob<string>("../assets/icons/*.svg", { eager: true, query: "?url", import: "default" });

/* The icons are single-colour SVGs from Figma, tinted with the text colour. */
export default function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 bg-current" style={{ width: size, height: size, mask: `url("${ICONS[`../assets/icons/${name}.svg`]}") center / contain no-repeat` }} />;
}
