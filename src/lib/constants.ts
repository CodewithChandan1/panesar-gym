export const GYM_INFO = {
  name: "Panesar Gym",
  subtitle: "Unisex Gym",
  fullName: "Panesar Gym (Unisex Gym)",
  address: "GNDU RC, Ladhewali Road, Chohak Kallan Village, Jalandhar, Punjab 144005",
  shortAddress: "GNDU RC, Ladhewali Road, Jalandhar",
  phoneDisplay: "+91 98554 71618",
  phoneRaw: "919855471618",
  telHref: "tel:+919855471618",
  instagramUrl: "https://www.instagram.com/panesar_gym_unisex/",
  instagramHandle: "@panesar_gym_unisex",
  timingsSummary: "Open Daily • 5:30 AM–11:00 AM & 4:00 PM–10:00 PM",
  morningBatch: "5:30 AM – 11:00 AM",
  eveningBatch: "4:00 PM – 10:00 PM",
  trainerName: "Avtar Singh",
  trainerRole: "Head Coach & Sole Trainer",
  rating: "4.8",
  ratingSource: "Google & Justdial",
  mapsEmbedUrl:
    "https://maps.google.com/maps?q=Panesar%20Gym%20GNDU%20RC%20Ladhewali%20Road%20Chohak%20Kallan%20Jalandhar%20Punjab%20144005&t=&z=15&ie=UTF8&iwloc=&output=embed",
  mapsDirectionsUrl:
    "https://www.google.com/maps/search/?api=1&query=GNDU+RC+Ladhewali+Road+Chohak+Kallan+Village+Jalandhar+Punjab+144005",
} as const;

export const DEVELOPER_CONTACT = {
  name: "Chandan",
  whatsappDisplay: "+91 79863 41501",
  whatsappRaw: "917986341501",
} as const;

export const PALETTE = {
  charcoal: "#0E0E11",
  surface: "#16161B",
  surfaceElevated: "#1D1D24",
  /** Default accent — the live accent is the CSS var --accent-volt (Owner → Theme). */
  volt: "#B4F224",
  white: "#FFFFFF",
  grey: "#9B9BA4",
} as const;

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWaMeUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  const target = normalized || GYM_INFO.phoneRaw;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function formatCurrencyINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function formatDateIN(dateInput: Date | string | undefined | null): string {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTimeIN(dateInput: Date | string | undefined | null): string {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDurationHours(minutes: number | undefined | null): string {
  if (!minutes || minutes <= 0) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function resolvePostAuthPath(
  role?: string | null,
  profileCompleted?: boolean
): string {
  if (role === "owner") return "/owner";
  if (profileCompleted === false) return "/complete-profile";
  return "/dashboard";
}
