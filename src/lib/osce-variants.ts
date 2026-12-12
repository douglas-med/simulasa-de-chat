export function selectNextVariantIndex(
  variantCount: number,
  usageCounts: number[],
  previousIndex: number,
  random: () => number = Math.random,
) {
  if (variantCount <= 1) return -1;
  const candidates = Array.from({ length: variantCount }, (_, index) => index)
    .filter((index) => index !== previousIndex);
  const leastUsed = Math.min(...candidates.map((index) => usageCounts[index] ?? 0));
  const untried = candidates.filter((index) => (usageCounts[index] ?? 0) === 0);
  const eligible = untried.length ? untried : candidates.filter((index) => (usageCounts[index] ?? 0) === leastUsed);
  return eligible[Math.min(eligible.length - 1, Math.floor(random() * eligible.length))] ?? -1;
}
