// Change the contact details and links here. Nothing else needs editing.
const email = "info@juneinfra.com";

const mail = (subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;

export const site = {
  email,
  demoUrl: mail("Skygrit demo request"),
  talkUrl: mail("Question about Skygrit"),

  // Leave a link empty and it shows as plain text or a plain icon, not a dead link.
  privacyUrl: "",
  termsUrl: "",
  xUrl: "",
  instagramUrl: "",
  linkedinUrl: "",
};

export const navLinks = [
  { label: "How it works", href: "#how-it-works" },
  { label: "The apps", href: "#the-apps" },
  { label: "Benefits", href: "#benefits" },
  { label: "Results", href: "#results" },
];
