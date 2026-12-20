export interface Photo {
  id: string;
  /** ms since epoch; undefined when the photo has no date */
  takenAt?: number;
  lat?: number;
  lon?: number;
  /** data URL (thumbnail) */
  src: string;
}

export interface Trip {
  id: string;
  name: string;
  country: string;
  start?: number;
  end?: number;
  days: number;
  lat?: number;
  lon?: number;
  photoIds: string[];
  coverId: string;
  /** true when photos have no usable location (the "Unplaced" bucket) */
  unplaced?: boolean;
}
