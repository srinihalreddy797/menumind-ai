/** Even share of a bill per person, rounded up to the next whole rupee (so the total is covered). */
export function splitBill(total: number, people: number): number {
  const n = Math.max(1, Math.floor(people));
  return Math.ceil(total / n);
}
