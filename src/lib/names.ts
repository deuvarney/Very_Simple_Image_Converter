/** Strip the extension and add " (2)", " (3)"… until the name is unused. */
export function uniqueName(filename: string, taken: Set<string>) {
  const base = filename.replace(/(?!^)\.[^.]*$/, "");
  let name = base;
  for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
  taken.add(name);
  return name;
}

export const DEFAULT_PATTERN = "{name}";

/** A download name, without extension, from a pattern such as "{name}-{width}". */
export function fileName(
  pattern: string,
  values: { name: string; width?: number; height?: number; n: number },
) {
  const filled = pattern.replace(
    /\{(name|width|height|n)\}/g,
    (_, key: keyof typeof values) => String(values[key] ?? ""),
  );
  // Characters that file systems reject
  return (
    filled.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim() || values.name
  );
}
