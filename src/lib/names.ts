/** Strip the extension and add " (2)", " (3)"… until the name is unused. */
export function uniqueName(filename: string, taken: Set<string>) {
  const base = filename.replace(/(?!^)\.[^.]*$/, "");
  let name = base;
  for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
  taken.add(name);
  return name;
}
