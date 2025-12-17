export type ItemResult = {
  item_id: string;
  status: 'pass' | 'fail' | 'na';
  note?: string | null;
  photo_urls?: string[] | null;
};

export function computeScore(results: ItemResult[]) {
  const applicable = results.filter(r => r.status !== 'na');
  const total = applicable.length;
  const passed = applicable.filter(r => r.status === 'pass').length;
  const score = total === 0 ? 0 : Math.round((passed / total) * 100);
  return { score, total, passed, failed: total - passed };
}
