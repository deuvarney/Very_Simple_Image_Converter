/** Strip the extension and add " (2)", " (3)"… until the name is unused. */
export function uniqueName(filename: string, taken: Set<string>) {
  const base = filename.replace(/(?!^)\.[^.]*$/, "");
  let name = base;
  for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
  taken.add(name);
  return name;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
