import type { DailyReference } from '../types';

import { decemberVerses } from './december';
import { januaryVerses } from './january';
import { februaryVerses } from './february';
import { marchVerses } from './march';
import { aprilVerses } from './april';
import { mayVerses } from './may';
import { juneVerses } from './june';
import { julyVerses } from './july';
import { augustVerses } from './august';
import { septemberVerses } from './september';
import { octoberVerses } from './october';
import { novemberVerses } from './november';

const monthArrays: Record<number, DailyReference[]> = {
  1: januaryVerses,
  2: februaryVerses,
  3: marchVerses,
  4: aprilVerses,
  5: mayVerses,
  6: juneVerses,
  7: julyVerses,
  8: augustVerses,
  9: septemberVerses,
  10: octoberVerses,
  11: novemberVerses,
  12: decemberVerses
};

export function getDailyReference(date: Date = new Date()): DailyReference | null {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const currentMonthVerses = monthArrays[month];

  if (!currentMonthVerses || currentMonthVerses.length === 0) {
    return null;
  }

  const safeIndex = (day - 1) % currentMonthVerses.length;
  return currentMonthVerses[safeIndex];
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}