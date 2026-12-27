import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const looks = {
  light: "bg-white text-ink hover:bg-mist",
  violet: "bg-violet text-ink hover:bg-lilac",
  deep: "bg-deep text-white hover:bg-plum-3",
  dark: "bg-plum text-white hover:bg-plum-2",
  outline: "text-white inset-ring-2 inset-ring-plum-3 hover:bg-plum-2",
};

/* A link that looks like a button. Paths starting with "/" stay inside the site. */
export default function Action({ to, look = "violet", className = "", children }: { to: string; look?: keyof typeof looks; className?: string; children: ReactNode }) {
  const style = `inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-7 text-[1.0625rem] font-semibold transition-colors duration-200 ${looks[look]} ${className}`;
  if (to.startsWith("/")) return <Link to={to} className={style}>{children}</Link>;
  return <a href={to} className={style} {...(to.startsWith("http") && { target: "_blank", rel: "noreferrer" })}>{children}</a>;
}
