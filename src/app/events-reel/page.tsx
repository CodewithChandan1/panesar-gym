import type { Metadata } from "next";
import React from "react";
import { PeopleInTheRoomSection } from "@/components/PeopleInTheRoomSection";

export const metadata: Metadata = {
  title: "Inside Panesar Gym Reel",
  description:
    "Photo reel from the training floor, racks, cardio deck, and conditioning zone at Panesar Gym (Unisex Gym), Jalandhar.",
};

export default function EventsReelPreviewPage() {
  return (
    <main className="min-h-screen bg-[#faf9f6]">
      <PeopleInTheRoomSection
        mode="gym"
        heading="The people in the room."
        subtitle="Inside Panesar Gym — Floor, Racks & Conditioning Zone"
      />
    </main>
  );
}
