import type { Metadata } from "next";

import NayaAppContent from "@/components/NayaAppContent";

export const metadata: Metadata = {
  title: "Plans & Pricing | GoShop",
  description:
    "Explore GoShop household plans, proposed pricing, and the AI capabilities planned for each tier.",
};

export default function PricingRoute() {
  return <NayaAppContent />;
}
