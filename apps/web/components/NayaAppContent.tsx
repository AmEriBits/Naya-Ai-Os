"use client";

import dynamic from "next/dynamic";
import GoShopLoader from "@/components/ui/goshop-loader";

const NayaApp = dynamic(() => import("@/components/NayaApp"), {
  ssr: false,
  loading: () => <GoShopLoader />,
});

export default function NayaAppContent() {
  return <NayaApp />;
}
