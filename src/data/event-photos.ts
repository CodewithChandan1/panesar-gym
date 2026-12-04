import { GYM_REEL_PHOTOS } from "./gym-reel-photos";

export interface EventPhoto {
  id: string;
  src: string;
  srcSet?: string;
  alt: string;
  album: string;
  width: number;
  height: number;
  focus?: string;
}

export const EVENT_PHOTOS: EventPhoto[] = GYM_REEL_PHOTOS;
