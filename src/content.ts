import { BadgeCheck, Boxes, Building2, Contact, Database, KeyRound, Landmark, LayoutGrid, Lock, Plane, Rocket, ShieldCheck, ShoppingBag, ShoppingCart, Sprout, Truck, Wallet, Workflow, CreditCard } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/* One for each of the four blocks in the June logo, from the top of the curve to the end. */
export const solutions = [
  { id: "fintech", icon: Landmark, name: "Fintech", full: "Fintech infrastructure", parts: ["Wallets", "KYC and AML", "Payments", "Automation"], text: "Hold money, check who customers are and move payments, without building any of it yourself." },
  { id: "commerce", icon: ShoppingBag, name: "Commerce", full: "Commerce infrastructure", parts: ["Catalogues", "Checkout", "Logistics", "CRM"], text: "Everything between a product and the customer who buys it, from the catalogue to delivery." },
  { id: "compliance", icon: ShieldCheck, name: "Compliance", full: "Compliance and security", parts: ["Privacy", "Encryption", "Data sovereignty"], text: "Enterprise-grade privacy and security sit under every product you launch." },
  { id: "industry", icon: Boxes, name: "Industry", full: "Industry solutions", parts: ["Aviation, with Skygrit"], text: "Complete products for one sector. Skygrit, our first, helps airlines look after passengers when flights are disrupted." },
];

export const stages = [
  { name: "Founders", icon: Rocket, text: "Launch your first product in days, with ready-made packs for fintech, e-commerce, logistics, education and more. No servers to run.", action: "Get started", subject: "Starting with June" },
  { name: "Growing businesses", icon: Sprout, text: "Manage customers, payments, workflows and compliance from one simple dashboard.", action: "Talk to us", subject: "June for my business" },
  { name: "Enterprises", icon: Building2, text: "Bring June into the systems you already run, for scalable, compliant, multi-tenant products.", action: "Contact sales", subject: "June for enterprise" },
];

/* The small icon beside each part of a solution. */
export const partIcons: Record<string, LucideIcon> = {
  Wallets: Wallet, "KYC and AML": BadgeCheck, Payments: CreditCard, Automation: Workflow,
  Catalogues: LayoutGrid, Checkout: ShoppingCart, Logistics: Truck, CRM: Contact,
  Privacy: Lock, Encryption: KeyRound, "Data sovereignty": Database,
  "Aviation, with Skygrit": Plane,
};
