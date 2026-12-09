import fs from "fs";
import path from "path";
import { SITE_STATS } from "@/config/site-content";

export interface SiteMediaManifest {
  heroImage: string;
  heroVideo: string;
  aboutImage: string;
  aboutVideo: string;
  trainer: {
    id: string;
    name: string;
    role: string;
    bio: string;
    personalTrainingNote: string;
    experience: string;
    title: string;
    instagram: string;
    image: string;
  };
  gallery: {
    src: string;
    caption: string;
    source: "instagram" | "generated";
  }[];
  instagramCount: number;
  missingRealSlots: string[];
}

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function findInstagramSlot(
  instagramFiles: string[],
  slotPrefix: string
): string | null {
  const match = instagramFiles.find((file) => {
    const lower = file.toLowerCase();
    const ext = path.extname(lower);
    const base = path.basename(lower, ext);
    return IMAGE_EXTENSIONS.has(ext) && base === slotPrefix;
  });
  return match ? `/images/instagram/${match}` : null;
}

export function getSiteMediaManifest(): SiteMediaManifest {
  const igDir = path.join(process.cwd(), "public", "images", "instagram");
  let igFiles: string[] = [];
  try {
    if (fs.existsSync(igDir)) {
      igFiles = fs
        .readdirSync(igDir)
        .filter((f) => IMAGE_EXTENSIONS.has(path.extname(f).toLowerCase()))
        .sort();
    }
  } catch {
    igFiles = [];
  }

  const missingRealSlots: string[] = [];

  const heroIg = findInstagramSlot(igFiles, "hero");
  if (!heroIg) missingRealSlots.push("hero.jpg (Hero gym floor shot)");

  const aboutIg = findInstagramSlot(igFiles, "about");
  if (!aboutIg) missingRealSlots.push("about.jpg (About Panesar Gym shot)");

  const trainerIg =
    findInstagramSlot(igFiles, "trainer") || findInstagramSlot(igFiles, "trainer-1");
  if (!trainerIg) missingRealSlots.push("trainer.jpg (Avtar Singh portrait)");

  const trainer = {
    id: "trainer",
    name: "Avtar Singh",
    role: "Head Coach & Trainer",
    title: SITE_STATS.trainerTitle,
    bio: `${SITE_STATS.trainerTitle} Avtar Singh personally guides every member's workouts on the floor. Whenever you are unsure about form, machine setup, or an exercise movement, he demonstrates it clearly and trains right along with you.`,
    personalTrainingNote:
      "General exercise guidance is included for every member. Dedicated 1-on-1 Personal Training is separate — price on discussion (talk to us).",
    experience: `${SITE_STATS.yearsExperience}+ Years Coaching`,
    instagram: "https://www.instagram.com/panesar_gym_unisex/",
    image: trainerIg || "/images/generated/trainer-1.webp",
  };

  const defaultGallery = [
    {
      slot: "gallery-1",
      src: "/images/generated/gallery-1.webp",
      caption: "Smith Machine, Cable Crossover & Free-Weight Floor",
    },
    {
      slot: "gallery-2",
      src: "/images/generated/gallery-2.webp",
      caption: "Coach Avtar Singh Training With Members",
    },
    {
      slot: "gallery-3",
      src: "/images/generated/gallery-3.webp",
      caption: "Head Coach Avtar Singh on the Panesar Gym Floor",
    },
    {
      slot: "gallery-4",
      src: "/images/generated/gallery-4.webp",
      caption: "Panesar Gym Entrance — Ladhewali Road",
    },
  ];

  const gallerySlotNames = new Set(defaultGallery.map((g) => g.slot));
  const usedSlots = new Set(["hero", "about", "trainer", "trainer-1", "gallery-5", ...gallerySlotNames]);
  const extraIgGallery = igFiles.filter((file) => {
    const base = path.basename(file, path.extname(file)).toLowerCase();
    return !usedSlots.has(base);
  });

  const gallery: SiteMediaManifest["gallery"] = [];
  for (const g of defaultGallery) {
    const override = findInstagramSlot(igFiles, g.slot);
    if (override) {
      gallery.push({ src: override, caption: g.caption, source: "instagram" });
    } else {
      missingRealSlots.push(`${g.slot}.jpg (${g.caption})`);
      gallery.push({ src: g.src, caption: g.caption, source: "generated" });
    }
  }

  extraIgGallery.forEach((file, idx) => {
    gallery.push({
      src: `/images/instagram/${file}`,
      caption: `Panesar Gym — Real Floor Shot #${idx + 1}`,
      source: "instagram",
    });
  });

  return {
    heroImage: heroIg || "/images/generated/hero-gym.webp",
    heroVideo: "/media/hero-loop.mp4",
    aboutImage: aboutIg || "/images/generated/about-gym.webp",
    aboutVideo: "/media/about-loop.mp4",
    trainer,
    gallery: gallery.slice(0, 8),
    instagramCount: igFiles.length,
    missingRealSlots,
  };
}
