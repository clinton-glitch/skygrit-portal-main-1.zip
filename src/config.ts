import instagram from "./assets/instagram.svg";
import linkedin from "./assets/linkedin.svg";
import x from "./assets/x.svg";

// Change the contact details and links here. Nothing else needs editing.
const partnerships = "partnerships@juneinfra.com";
const mail = (subject: string) => `mailto:${partnerships}?subject=${encodeURIComponent(subject)}`;

export const site = {
  email: "info@juneinfra.com",
  partnerships,
  phone: "+234 705 024 7379",
  whatsappUrl: "https://wa.me/2347050247379",
  demoUrl: mail("June demo request"),
  callUrl: mail("Free discovery call"),
  partnerUrl: mail("Joining the June partner network"),
  // Change this to https://skygrit.juneinfra.com once the new Skygrit page is on that address.
  skygritUrl: "https://skygrit-landing.vercel.app",
};

export const social = [
  { label: "Instagram", icon: instagram, href: "https://www.instagram.com/june.infra/" },
  { label: "X", icon: x, href: "https://x.com/Juneinfra" },
  { label: "LinkedIn", icon: linkedin, href: "https://www.linkedin.com/company/juneinfra/" },
];

export const nav = [
  { label: "About", to: "/about" },
  { label: "Solutions", to: "/solutions" },
  { label: "Contact", to: "/contact" },
];
