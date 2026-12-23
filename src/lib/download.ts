export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Give the browser time to start reading before releasing the URL
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadZip(
  files: { name: string; blob: Blob }[],
  filename: string,
) {
  // Loaded on first use, as most visits never make a ZIP
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const file of files) zip.file(file.name, file.blob);
  download(await zip.generateAsync({ type: "blob" }), filename);
}
