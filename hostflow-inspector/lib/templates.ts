export type ChecklistItem = {
  id: string;
  label: string;
  description?: string;
  weight?: number; // default 1
  requirePhotoOnFail?: boolean;
};

export type ChecklistSection = {
  id: string;
  title: string;
  items: ChecklistItem[];
};

export const HOSTFLOW_TURNOVER_TEMPLATE_V1: ChecklistSection[] = [
  {
    id: 'entry',
    title: 'Entry & Living',
    items: [
      { id: 'entry_floor', label: 'Floors vacuumed / mopped', requirePhotoOnFail: true },
      { id: 'entry_surfaces', label: 'Surfaces wiped (tables, shelves, remotes)', requirePhotoOnFail: true },
      { id: 'entry_trash', label: 'Trash removed + bins reset', requirePhotoOnFail: true },
    ],
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    items: [
      { id: 'kitchen_sink', label: 'Sink + faucet cleaned', requirePhotoOnFail: true },
      { id: 'kitchen_counter', label: 'Counters wiped + disinfected', requirePhotoOnFail: true },
      { id: 'kitchen_microwave', label: 'Microwave wiped inside/out', requirePhotoOnFail: true },
      { id: 'kitchen_fridge', label: 'Fridge checked for leftovers', requirePhotoOnFail: true },
    ],
  },
  {
    id: 'bathroom',
    title: 'Bathroom(s)',
    items: [
      { id: 'bath_toilet', label: 'Toilet cleaned (inside/out)', requirePhotoOnFail: true },
      { id: 'bath_shower', label: 'Shower/tub cleaned (no hair)', requirePhotoOnFail: true },
      { id: 'bath_mirror', label: 'Mirror + fixtures polished', requirePhotoOnFail: true },
      { id: 'bath_towels', label: 'Fresh towels placed', requirePhotoOnFail: true },
    ],
  },
  {
    id: 'bedrooms',
    title: 'Bedrooms',
    items: [
      { id: 'bed_made', label: 'Beds made (tight corners)', requirePhotoOnFail: true },
      { id: 'bed_lint', label: 'Lint/hair removed from linens', requirePhotoOnFail: true },
      { id: 'bed_floor', label: 'Floors vacuumed', requirePhotoOnFail: true },
    ],
  },
  {
    id: 'restock',
    title: 'Restock & Final Reset',
    items: [
      { id: 'restock_tp', label: 'Toilet paper stocked', requirePhotoOnFail: false },
      { id: 'restock_paper', label: 'Paper towels stocked', requirePhotoOnFail: false },
      { id: 'restock_soap', label: 'Soap/shampoo stocked', requirePhotoOnFail: false },
      { id: 'final_photos', label: 'Final “ready” photos taken', requirePhotoOnFail: true, weight: 2 },
    ],
  },
  {
    id: 'damage',
    title: 'Damage & Missing Items',
    items: [
      { id: 'damage_check', label: 'Checked for damage/missing items', requirePhotoOnFail: true, weight: 2 },
    ],
  },
];
