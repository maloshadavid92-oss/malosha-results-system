import type { SchoolSettings, Student, StudentResult } from '@/lib/types';

export interface HistoricalStudentEnrollment {
  class: string;
  stream: string;
  examId: string;
}

/**
 * Resolves which class & stream a student belonged to in a given academic year.
 * Order of precedence:
 * 1. Current enrollment (`student.year === year`)
 * 2. Saved immutable promotion snapshot (`student.academicHistory[year]`)
 * 3. Legacy fallback inferred from historical `allResults` for students promoted before academicHistory existed
 */
export function getStudentHistoricalEnrollment(
  student: Student,
  year: string | number,
  allResults?: StudentResult[] | null
): HistoricalStudentEnrollment | null {
  const yearStr = String(year);
  if (String(student.year) === yearStr) {
    return {
      class: student.class,
      stream: student.stream || '',
      examId: student.examId || '',
    };
  }

  const hist = student.academicHistory?.[yearStr];
  if (hist && hist.class) {
    return {
      class: hist.class,
      stream: hist.stream || '',
      examId: hist.examId || student.examId || '',
    };
  }

  if (allResults && allResults.length > 0) {
    const yearNum = Number(year);
    const match = allResults.find(
      (r) => r.studentId === student.id && r.year === yearNum && Boolean(r.class)
    );
    if (match) {
      return {
        class: match.class,
        stream: match.stream || student.stream || '',
        examId: student.examId || '',
      };
    }
  }

  return null;
}

/**
 * Checks whether a student belongs to a (year, class, stream) context either currently or historically.
 */
export function isStudentInYearContext(
  student: Student,
  year: string | number,
  className: string,
  stream: string = 'all',
  isALevel: boolean = false,
  allResults?: StudentResult[] | null
): { matches: boolean; effectiveStream: string; effectiveClass: string } {
  const yearStr = String(year);

  if (yearStr === 'all') {
    const classMatches = className === 'all' || student.class === className;
    const streamMatches =
      stream === 'all' ||
      (isALevel
        ? student.stream === stream
        : stream === 'none'
        ? !student.stream
        : student.stream === stream);
    return {
      matches: classMatches && streamMatches,
      effectiveStream: student.stream || '',
      effectiveClass: student.class,
    };
  }

  const enrollment = getStudentHistoricalEnrollment(student, yearStr, allResults);
  if (!enrollment) {
    return { matches: false, effectiveStream: '', effectiveClass: '' };
  }

  const classMatches = className === 'all' || enrollment.class === className;
  const streamMatches =
    stream === 'all' ||
    (isALevel
      ? enrollment.stream === stream
      : stream === 'none'
      ? !enrollment.stream
      : enrollment.stream === stream);

  return {
    matches: classMatches && streamMatches,
    effectiveStream: enrollment.stream,
    effectiveClass: enrollment.class,
  };
}

function normalizeSubjectKey(name: string): string {
  return name.replace(/[.#$\[\]/]/g, '_').trim().toLowerCase();
}

/**
 * Determines accurately if a student is enrolled/registered to take a specific subject.
 * - Honors explicit `assignedSubjects[key] === false` or `=== true` (checking sanitized and normalized variants)
 * - For A-LEVEL students without explicit override, checks their Combination's core & non-core subjects
 */
export function isStudentRegisteredForSubject(
  student: Student,
  subjectName: string,
  settings?: SchoolSettings | null
): boolean {
  const sanitizedDots = subjectName.replace(/[.#$\[\]]/g, '_');
  const sanitizedSlash = subjectName.replace(/[.#$\[\]/]/g, '_');
  const targetNorm = normalizeSubjectKey(subjectName);

  if (student.assignedSubjects) {
    if (typeof student.assignedSubjects[subjectName] === 'boolean') {
      return student.assignedSubjects[subjectName];
    }
    if (typeof student.assignedSubjects[sanitizedDots] === 'boolean') {
      return student.assignedSubjects[sanitizedDots];
    }
    if (typeof student.assignedSubjects[sanitizedSlash] === 'boolean') {
      return student.assignedSubjects[sanitizedSlash];
    }

    for (const [key, val] of Object.entries(student.assignedSubjects)) {
      if (normalizeSubjectKey(key) === targetNorm && typeof val === 'boolean') {
        return val;
      }
    }
  }

  // A-LEVEL Combination subject check when no explicit false/true override exists
  if (settings?.educationLevel === 'A-LEVEL' && student.stream) {
    const classSpecific = settings.classSettings?.[student.class];
    const comboData =
      classSpecific?.combinationSubjects?.[student.stream] ||
      settings.combinationSubjects?.[student.stream];
    if (comboData) {
      const allowed = new Set(
        [...(comboData.core || []), ...(comboData.nonCore || [])].map(normalizeSubjectKey)
      );
      return allowed.has(targetNorm);
    }
  }

  return true;
}
