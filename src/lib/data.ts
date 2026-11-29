import type { Paper } from './types';

// Level-specific classes
export const primaryClasses = ['Standard 1', 'Standard 2', 'Standard 3', 'Standard 4', 'Standard 5', 'Standard 6', 'Standard 7'];
export const oLevelClasses = ['Form 1', 'Form 2', 'Form 3', 'Form 4'];
export const aLevelClasses = ['Form 5', 'Form 6'];

// Level-specific subjects
export const primarySubjects = ['Hisabati', 'English', 'Sayansi na Teknolojia', 'Uraia na Maadili', 'Jiografia', 'Historia', 'Stadi za Kazi', 'Kiswahili'];
export const oLevelSubjects = ['Civics', 'History', 'Geography', 'Kiswahili', 'English Language', 'Basic Mathematics', 'Physics', 'Chemistry', 'Biology', 'Book-Keeping', 'Commerce', 'Additional Mathematics'];
export const aLevelSubjects: (string | { name: string; papers: Paper[] })[] = [];


// Generic data for streams, etc. can be used as a base
export const streams = ['A', 'B', 'C', 'D', 'E', 'F'];
export const aLevelCombinations = ['PCB', 'PCM', 'HKL', 'HGE', 'HGL', 'EGM', 'CBG', 'HGK', 'HGA'];
export const examTypes = ['Weekly Test', 'Monthly Test', 'Mid-Term', 'End-Term', 'Annual Exam', 'Pre-National', 'National Exam'];
export const defaultYears = [2026, 2027, 2028, 2029, 2030];


/**
 * Returns the default list of classes for a given education level.
 * @param level - The education level.
 * @returns An array of class names.
 */
export const getDefaultClassesForLevel = (level: 'Primary' | 'O-LEVEL' | 'A-LEVEL'): string[] => {
    switch(level) {
        case 'Primary': return primaryClasses;
        case 'O-LEVEL': return oLevelClasses;
        case 'A-LEVEL': return aLevelClasses;
        default: return [];
    }
}

/**
 * Returns the default list of subjects for a given education level.
 * @param level - The education level.
 * @returns An array of subject names.
 */
export const getDefaultSubjectsForLevel = (level: 'Primary' | 'O-LEVEL' | 'A-LEVEL'): (string | { name: string; papers: Paper[] })[] => {
    switch(level) {
        case 'Primary': return primarySubjects;
        case 'O-LEVEL': return oLevelSubjects;
        case 'A-LEVEL': return aLevelSubjects;
        default: return [];
    }
}


// General data used across the app
export const educationLevels = ['Primary', 'O-LEVEL', 'A-LEVEL'];

export const sources = ['Facebook', 'X (Twitter)', 'Google', 'Friend', 'Other'];

export const genders = ['Male', 'Female'];
