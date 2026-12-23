/**
 * Results are held in memory, so very large batches can crash a tab,
 * especially on phones.
 */
export const isLargeBatch = (files: { size: number }[]) =>
  files.length > 100 ||
  files.reduce((total, { size }) => total + size, 0) > 300 * 1024 * 1024;
