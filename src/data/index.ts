import type { DailyReference } from '../types';

// 1. IMPORT YOUR MONTHS HERE // ...
import { decemberVerses } from './december';
import { januaryVerses } from './january';
import { februaryVerses } from './february';
import { marchVerses } from './march';
import { aprilVerses } from './april';
import { mayVerses } from './may';
import { juneVerses } from './june';

// 2. MAP THEM TO THEIR MONTH NUMBER
const monthArrays: Record<number, DailyReference[]> = {
  1: januaryVerses,
  2: februaryVerses,
  3: marchVerses,
  4: aprilVerses,
  5: mayVerses,
  6: juneVerses,
  12: decemberVerses
};

// Fallback if a month is missing
const fallbackVerse: DailyReference = {
  reference: "Psalm 118:24",
  reflection: "This is the day the Lord has made; let us rejoice and be glad in it.",
  prayer: "Father, Thank You for the gift of today. Help me to find joy in Your presence. Amen."
};

export function getDailyReference(date: Date = new Date()): DailyReference {
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate();

  // Get the array for the current month
  const currentMonthVerses = monthArrays[month];

  // If the month file hasn't been created yet, return the fallback verse
  if (!currentMonthVerses || currentMonthVerses.length === 0) {
    return fallbackVerse;
  }

  // Return the exact verse for the day (Day 1 = index 0)
  const safeIndex = (day - 1) % currentMonthVerses.length;
  
  return currentMonthVerses[safeIndex];
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}