import type { Metadata } from "next";
import TrackForm from "@/components/shop/TrackForm";

export const metadata: Metadata = { title: "Track your order · AURA" };

export default function TrackPage() {
  return <TrackForm />;
}
