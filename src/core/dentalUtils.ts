import { AnswerValue } from './types';
import { isValidFdiTooth } from './validator';

export type FdiToothClass =
  | 'Permanent Anterior'
  | 'Permanent Bicuspid'
  | 'Permanent Molar'
  | 'Primary Anterior'
  | 'Primary Molar'
  | '';

export function classifyFdiTooth(raw: AnswerValue | undefined): FdiToothClass {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!isValidFdiTooth(s)) return '';
  const n = Number(s);
  const pos = n % 10;

  if (n >= 11 && n <= 48) {
    if (pos <= 3) return 'Permanent Anterior';
    if (pos <= 5) return 'Permanent Bicuspid';
    return 'Permanent Molar';
  }
  if (n >= 51 && n <= 85) {
    return pos <= 3 ? 'Primary Anterior' : 'Primary Molar';
  }
  return '';
}

export function countSurfaces(raw: AnswerValue | undefined): number {
  const valid = new Set(['M', 'O', 'D', 'B', 'L', 'F', 'I']);
  const tokens = Array.isArray(raw)
    ? raw.map((x) => String(x).toUpperCase().trim())
    : typeof raw === 'string'
      ? raw.toUpperCase().replace(/[^MODBLFI]/g, '').split('')
      : [];
  return new Set(tokens.filter((t) => valid.has(t))).size;
}