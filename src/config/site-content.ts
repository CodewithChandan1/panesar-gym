/**
 * OWNER-EDITABLE WEBSITE CONTENT
 * ------------------------------------------------------------------
 * Change the numbers and reviews below — no other code needs to change.
 *
 * IMPORTANT: Only put REAL numbers and REAL reviews here.
 *  - `membersCount` / `yearsExperience`: use your actual figures.
 *  - `REVIEWS`: copy real reviews from your Google / Justdial listing
 *    (with the member's permission to show their name). Leave the list
 *    empty and the website shows your 4.8★ rating with "Read reviews on
 *    Google" links instead of quotes.
 */

export const SITE_STATS = {
  /** Shown in the hero + About counters, e.g. 650 → "650+" */
  membersCount: 650,
  /** Years the gym / Coach Avtar Singh has been training people */
  yearsExperience: 10,
  /** Google / Justdial rating */
  rating: 4.8,
  /** Coach Avtar Singh's title (from the gym's Instagram bio) */
  trainerTitle: "5× Mr India",
} as const;

export type MemberReview = {
  /** Member's name as it appears on Google / Justdial */
  name: string;
  /** Short line under the name, e.g. "Google review" or "Member since 2023" */
  badge: string;
  /** 1–5 */
  rating: number;
  /** The review text, copied exactly */
  quote: string;
  /** Optional photo in /public/images/reviews/, e.g. "/images/reviews/gurveer.jpg" */
  photo?: string;
};

export const REVIEWS: MemberReview[] = [
  // Copied word-for-word from the Panesar Gym Google Business listing (4.8★, 52 reviews).
  {
    name: "Vir Vikas",
    badge: "Google review • Local Guide",
    rating: 5,
    quote:
      "Great gym to make yourself in shape..Coach is very cooperative and supportive. The equipments are not digital but fully operational and gym fees is very decent..",
  },
  {
    name: "Sahil Dhanda",
    badge: "Google review",
    rating: 5,
    quote: "Very nice gym.well experienced trainer.very good environment of the gym",
  },
  {
    name: "Vineet Sharma",
    badge: "Google review",
    rating: 5,
    quote: "This was my best experience 🫡❤️‍🔥trainer is so good and supportive",
  },
  {
    name: "Bhavnesh Thakur",
    badge: "Google review",
    rating: 5,
    quote: "Excellent training and good atmosphere",
  },
  {
    name: "Rohit K Dhiman",
    badge: "Google review • Local Guide",
    rating: 5,
    quote: "Good place to workout with good accessories",
  },
  {
    name: "Chander Mohan",
    badge: "Google review",
    rating: 5,
    quote: "Very nice gym and great trainer",
  },
];

/** Where visitors can read every review */
export const REVIEW_LINKS = {
  google:
    "https://www.google.com/search?q=panesar+gym+jalandhar#lrd=0x391a5924ceaace85:0x7def12b317f934de,1,,,,",
  justdial:
    "https://www.justdial.com/Jalandhar/search?q=Panesar%20Gym%20Unisex",
} as const;
