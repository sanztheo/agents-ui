import { readFile } from "node:fs/promises";

export const readJson = async (path: string): Promise<unknown | null> => {
  try {
    return JSON.parse(await readFile(path, "utf8")) as unknown;
  } catch {
    return null;
  }
};

export const asRecord = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

export const getString = (record: Record<string, unknown>, key: string) => {
  const value = record[key];
  return typeof value === "string" ? value : "";
};

export const getRecord = (record: Record<string, unknown>, key: string) =>
  asRecord(record[key]);

export const keysOfRecord = (value: unknown) => Object.keys(asRecord(value));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
