type KeyMapper = (key: string) => string;

function mapKeysRecursively(data: unknown, keyMapper: KeyMapper): unknown {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return data;
  }

  const newObject: Record<string, unknown> = {};

  for (const [originalKey, originalValue] of Object.entries(
    data as Record<string, unknown>
  )) {
    const newKey = keyMapper(originalKey);

    newObject[newKey] = mapKeysRecursively(originalValue, keyMapper);
  }

  return newObject;
}

export function standardize_keys<T>(data: T): unknown {
  const standardizeFn: KeyMapper = (key) => key.replace(/ /g, "_");
  return mapKeysRecursively(data, standardizeFn);
}

export function destandardize_keys<T>(data: T): unknown {
  const destandardizeFn: KeyMapper = (key) => key.replace(/_/g, " ");
  return mapKeysRecursively(data, destandardizeFn);
}
