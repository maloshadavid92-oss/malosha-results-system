
import type { Grade } from './types';

export const primaryGradingScheme: Grade[] = [
  { grade: 'A', minScore: 81, maxScore: 100, points: 1, description: 'Excellent' },
  { grade: 'B', minScore: 61, maxScore: 80, points: 2, description: 'Very Good' },
  { grade: 'C', minScore: 41, maxScore: 60, points: 3, description: 'Good' },
  { grade: 'D', minScore: 21, maxScore: 40, points: 4, description: 'Satisfactory' },
  { grade: 'E', minScore: 0, maxScore: 20, points: 5, description: 'Fail' },
];

export const oLevelGradingScheme: Grade[] = [
  { grade: 'A', minScore: 75, maxScore: 100, points: 1, description: 'Excellent' },
  { grade: 'B', minScore: 65, maxScore: 74, points: 2, description: 'Very Good' },
  { grade: 'C', minScore: 45, maxScore: 64, points: 3, description: 'Good' },
  { grade: 'D', minScore: 30, maxScore: 44, points: 4, description: 'Pass' },
  { grade: 'F', minScore: 0, maxScore: 29, points: 5, description: 'Fail' },
];

export const aLevelGradingScheme: Grade[] = [
  { grade: 'A', minScore: 80, maxScore: 100, points: 1, description: 'Excellent performance' },
  { grade: 'B', minScore: 70, maxScore: 79, points: 2, description: 'Very good' },
  { grade: 'C', minScore: 60, maxScore: 69, points: 3, description: 'Good' },
  { grade: 'D', minScore: 50, maxScore: 59, points: 4, description: 'Average' },
  { grade: 'E', minScore: 40, maxScore: 49, points: 5, description: 'Satisfactory' },
  { grade: 'S', minScore: 35, maxScore: 39, points: 6, description: 'Subsidiary' },
  { grade: 'F', minScore: 0, maxScore: 34, points: 7, description: 'Fail' },
];

export const getDefaultGradingScheme = (level: 'Primary' | 'O-LEVEL' | 'A-LEVEL'): Grade[] => {
  switch (level) {
    case 'Primary':
      return primaryGradingScheme;
    case 'O-LEVEL':
      return oLevelGradingScheme;
    case 'A-LEVEL':
      return aLevelGradingScheme;
    default:
      return [];
  }
};

/**
 * Calculates the grade based on a score and a grading scheme.
 * Handles decimal scores by rounding them to the nearest integer to match integer-based schemes.
 * @param score The score, as a string. Can be a number or '-'.
 * @param scheme The grading scheme to use.
 * @returns The calculated grade as a string.
 */
export const calculateGrade = (score: string, scheme: Grade[]): string => {
  if (score.trim() === '-') {
    return '-'; // Return dash for students who didn't take the exam
  }
  if (score.trim() === '') {
    return ''; // Return empty if input is empty
  }

  const numericScore = parseFloat(score);
  if (isNaN(numericScore)) {
    return 'INV'; // Handle invalid non-numeric input
  }

  // Round the score to handle decimals for schemes defined with integer bounds
  // This prevents gaps like 40.5 being N/A between 40 and 41.
  const roundedScore = Math.round(numericScore);

  const gradeEntry = scheme.find(g => roundedScore >= g.minScore && roundedScore <= g.maxScore);
  
  return gradeEntry ? gradeEntry.grade : 'N/A'; // N/A for scores outside the defined range
};
