import type { Division } from './types';

// Based on the old points system for CSEE (7 best subjects)
export const oLevelDivisionScheme: Division[] = [
    { division: 'I', minPoints: 7, maxPoints: 17, description: 'Distinction' },
    { division: 'II', minPoints: 18, maxPoints: 24, description: 'Merit' },
    { division: 'III', minPoints: 25, maxPoints: 31, description: 'Credit' },
    { division: 'IV', minPoints: 32, maxPoints: 34, description: 'Pass' },
    { division: '0', minPoints: 35, maxPoints: 100, description: 'Fail' },
];

// Based on points system for ACSEE (3 best principal subjects)
export const aLevelDivisionScheme: Division[] = [
    { division: 'I', minPoints: 3, maxPoints: 9, description: 'Distinction' },
    { division: 'II', minPoints: 10, maxPoints: 12, description: 'Merit' },
    { division: 'III', minPoints: 13, maxPoints: 17, description: 'Credit' },
    { division: 'IV', minPoints: 18, maxPoints: 19, description: 'Pass' },
    { division: '0', minPoints: 20, maxPoints: 21, description: 'Fail' },
];

export const getDefaultDivisionScheme = (level: 'Primary' | 'O-LEVEL' | 'A-LEVEL'): Division[] => {
    switch(level) {
        case 'O-LEVEL': return JSON.parse(JSON.stringify(oLevelDivisionScheme));
        case 'A-LEVEL': return JSON.parse(JSON.stringify(aLevelDivisionScheme));
        case 'Primary':
        default:
            return [];
    }
}
