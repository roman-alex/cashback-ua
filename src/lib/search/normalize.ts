export function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase("uk-UA")
    .replace(/['ʼ’‘`´]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !["та", "і", "й"].includes(word))
    .join(" ");
}
