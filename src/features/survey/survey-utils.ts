/** Stable value stored for an option, made from its label. */
export function toOptionValue(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** camelCase key for a field, made from its label. */
export function toFieldKey(label: string) {
  const words = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

  const camel = words
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join("");

  const key = /^[a-z]/.test(camel) ? camel : `field${camel}`;

  return key.slice(0, 56);
}

/** Returns `base`, or `base2`, `base3`... when it is already taken. */
export function makeUnique(base: string, taken: Set<string>) {
  if (!taken.has(base)) return base;

  let counter = 2;

  while (taken.has(`${base}${counter}`)) counter += 1;

  return `${base}${counter}`;
}
