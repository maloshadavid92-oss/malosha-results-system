'use client';

import { useState, useMemo } from 'react';
import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, update, push } from 'firebase/database';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Search, User, Save, XCircle, ListChecks, Calculator } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from '@/hooks/use-toast';
import type { Student, StudentResult, SchoolSettings, Grade, Division, AuditLog } from '@/lib/types';
import { calculateGrade } from '@/lib/grading';
import { Badge } from '@/components/ui/badge';
import { getDefaultDivisionScheme } from '@/lib/divisions';

type FullStudentProfile = Student & {
    schoolId: string;
    schoolName: string;
};

type EditableResult = StudentResult & {
    originalScore: string;
    originalGrade: string;
};

type ExamGroup = {
    key: string;
    year: number;
    examType: string;
    results: EditableResult[];
};

function ExamEditor({ examGroup, selectedStudent, schoolsData, t, profile }: { examGroup: ExamGroup; selectedStudent: FullStudentProfile; schoolsData: any[]; t: (key: string) => string; profile: any }) {
    const database = useDatabase();
    const [editedScores, setEditedScores] = useState<Record<string, { score: string, grade: string }>>({});
    const [isSaving, setIsSaving] = useState(false);

    const school = useMemo(() => schoolsData.find(s => s.id === selectedStudent.schoolId), [schoolsData, selectedStudent.schoolId]);
    const settings: SchoolSettings | undefined = school?.settings;

    const gradingScheme = useMemo((): Grade[] => {
      if (!settings) return [];
      const classSettings = settings.classSettings?.[examGroup.results[0]?.class];
      return (classSettings?.examGradingSchemes?.[examGroup.examType] || classSettings?.gradingScheme || settings.gradingScheme) || [];
    }, [settings, examGroup.results, examGroup.examType]);

    const divisionScheme = useMemo((): Division[] => {
      if (!settings) return [];
      const classSettings = settings.classSettings?.[examGroup.results[0]?.class];
      return (classSettings?.examDivisionSchemes?.[examGroup.examType] || classSettings?.divisionScheme || settings.divisionScheme) || [];
    }, [settings, examGroup.results, examGroup.examType]);

    const handleScoreChange = (resultId: string, newScore: string) => {
        const newGrade = calculateGrade(newScore, gradingScheme);
        setEditedScores(prev => ({
            ...prev,
            [resultId]: { score: newScore, grade: newGrade }
        }));
    };

    const currentResults = useMemo(() => {
        return examGroup.results.map(res => {
            const edit = editedScores[res.id!];
            return edit ? { ...res, score: edit.score, grade: edit.grade } : res;
        });
    }, [examGroup.results, editedScores]);

    const summary = useMemo(() => {
        if (!settings) return { total: 0, average: 0, points: 0, division: '-' };
        
        const validScores = currentResults.map(r => Number(r.score)).filter(s => !isNaN(s) && s >= 0);
        const total = validScores.reduce((sum, score) => sum + score, 0);
        const average = validScores.length > 0 ? total / validScores.length : 0;
        
        let points = 0, division = '-';
        if (settings.educationLevel === 'A-LEVEL' && gradingScheme.length > 0) {
            const combo = selectedStudent.stream;
            const comboData = settings.classSettings?.[examGroup.results[0]?.class]?.combinationSubjects?.[combo || ''] || settings.combinationSubjects?.[combo || ''];
            const core = comboData?.core || [];
            const principalResults = currentResults.filter(r => core.includes(r.subject) && r.grade && r.grade !== '-');
            
            const subjectsToConsider = 3;
            if (principalResults.length < subjectsToConsider) {
                division = 'INC';
                points = principalResults.map(r => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).reduce((s,p)=>s+p, 0);
            } else {
                const ptsList = principalResults.map(r => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).sort((a,b) => a-b);
                points = ptsList.slice(0, subjectsToConsider).reduce((s,p)=>s+p, 0);
                const divInfo = (divisionScheme || []).find(d => points >= d.minPoints && points <= d.maxPoints);
                division = divInfo ? String(divInfo.division) : '0';
            }
        } else if (settings.educationLevel === 'O-LEVEL' && gradingScheme.length > 0) {
            const ptsList = currentResults.map(r => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).sort((a, b) => a - b);
            const subjectsToConsider = 7;
            if (ptsList.length < subjectsToConsider) {
                division = 'INC';
                points = ptsList.reduce((s,p)=>s+p,0);
            } else {
                points = ptsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0);
                const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints);
                division = divInfo ? String(divInfo.division) : '0';
            }
        }
        
        return { total, average: parseFloat(average.toFixed(2)), points, division };
    }, [currentResults, settings, gradingScheme, divisionScheme, selectedStudent, examGroup]);

    const logActivity = async (action: string, details: string) => {
        if (!database || !profile) return;
        const auditRef = ref(database, 'auditLogs');
        const log: Omit<AuditLog, 'id'> = {
            userName: profile.name,
            userEmail: profile.email,
            userPhone: profile.phone || 'N/A',
            userRole: profile.role || 'director',
            schoolName: profile.schoolName,
            schoolId: profile.schoolId,
            action,
            details,
            timestamp: Date.now()
        };
        await push(auditRef, log);
    };

    const handleSaveChanges = async () => {
        if (!database) return;
        
        const updates: Record<string, any> = {};
        
        Object.keys(editedScores).forEach(resultId => {
            const path = `/schools/${selectedStudent.schoolId}/results/${resultId}/`;
            updates[path + 'score'] = editedScores[resultId].score;
            updates[path + 'grade'] = editedScores[resultId].grade;
        });

        if (Object.keys(editedScores).length === 0) {
            toast({ title: "Hakuna Mabadiliko", description: "Hakuna mabadiliko mapya ya kuhifadhi.", variant: "default" });
            return;
        }

        setIsSaving(true);
        try {
            await update(ref(database), updates);
            await logActivity("EDIT_STUDENT_RESULTS", `Mkurugenzi alirekebisha matokeo ya ${selectedStudent.name} (${selectedStudent.schoolName}) kwa mtihani wa ${examGroup.examType}.`);
            toast({ title: "Imefanikiwa!", description: `Matokeo ya ${examGroup.examType} - ${examGroup.year} yamehifadhiwa.`, variant: "success"});
            setEditedScores({});
        } catch (error) {
            console.error(error);
            toast({ title: "Hitilafu", description: "Imeshindikana kuhifadhi mabadiliko.", variant: "destructive"});
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AccordionContent className="space-y-6">
            <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ListChecks /> Matokeo ya Masomo</CardTitle></CardHeader>
                <CardContent>
                    <Table className="necta-table necta-table-compact">
                        <TableHeader><TableRow><TableHead>Somo</TableHead><TableHead>Alama Asilia</TableHead><TableHead>Alama Mpya</TableHead><TableHead>Gredi</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {examGroup.results.map(result => (
                                <TableRow key={result.id}>
                                    <TableCell className="font-medium">{result.subject}</TableCell>
                                    <TableCell><Badge variant={'secondary'}>{result.originalScore} ({result.originalGrade})</Badge></TableCell>
                                    <TableCell><Input value={editedScores[result.id!]?.score ?? result.score} onChange={(e) => handleScoreChange(result.id!, e.target.value)} className="necta-input h-8 w-24" /></TableCell>
                                    <TableCell><Badge variant={(editedScores[result.id!]?.grade ?? result.grade) === 'F' ? 'destructive' : 'default'}>{editedScores[result.id!]?.grade ?? result.grade}</Badge></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Calculator /> Muhtasari (Ukikokotolewa Papo Hapo)</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="p-2 border rounded-lg"><p className="text-sm font-bold text-muted-foreground">JUMLA</p><p className="text-2xl font-bold">{summary.total}</p></div>
                    <div className="p-2 border rounded-lg"><p className="text-sm font-bold text-muted-foreground">WASTANI</p><p className="text-2xl font-bold">{summary.average}</p></div>
                    {settings?.educationLevel !== 'Primary' && <>
                        <div className="p-2 border rounded-lg"><p className="text-sm font-bold text-muted-foreground">POINTI</p><p className="text-2xl font-bold">{summary.points}</p></div>
                        <div className="p-2 border rounded-lg"><p className="text-sm font-bold text-muted-foreground">DARAJA</p><p className="text-2xl font-bold">{summary.division}</p></div>
                    </>}
                </CardContent>
            </Card>
            
            <div className="flex justify-end mt-4">
                <Button onClick={handleSaveChanges} disabled={isSaving} className="necta-button bg-green-700 hover:bg-green-800">
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />} Hifadhi Mabadiliko ya Mtihani Huu
                </Button>
            </div>
        </AccordionContent>
    );
}


// Main Component
export default function DataManagementPage() {
    const { profile, loading: profileLoading } = useUserProfile();
    const database = useDatabase();

    const schoolsQuery = useMemo(() => (database ? ref(database, 'schools') : null), [database]);
    const { data: schoolsData, loading: schoolsLoading } = useList<any>(schoolsQuery);

    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<FullStudentProfile[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<FullStudentProfile | null>(null);
    const [groupedResults, setGroupedResults] = useState<ExamGroup[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const handleSearch = () => {
        if (!searchTerm.trim() || !schoolsData) return;
        setIsSearching(true);
        const results: FullStudentProfile[] = [];
        schoolsData.forEach(school => {
            if (school.students) {
                Object.keys(school.students).forEach(studentId => {
                    const student: Student = { id: studentId, ...school.students[studentId] };
                    if (student.name.toLowerCase().includes(searchTerm.toLowerCase())) {
                        results.push({ ...student, schoolId: school.id, schoolName: school.details.name });
                    }
                });
            }
        });
        setSearchResults(results);
        setSelectedStudent(null);
        setGroupedResults([]);
        setIsSearching(false);
    };

    const handleSelectStudent = (student: FullStudentProfile) => {
        setSelectedStudent(student);
        setSearchResults([]);
        const school = schoolsData?.find(s => s.id === student.schoolId);
        if (school && school.results) {
            const resultsForStudent: EditableResult[] = Object.keys(school.results)
                .map(resultId => ({ id: resultId, ...school.results[resultId] }))
                .filter(result => result.studentId === student.id)
                .map(r => ({ ...r, originalScore: r.score, originalGrade: r.grade }));
            
            const grouped = resultsForStudent.reduce((acc, result) => {
                const key = `${result.year}_${result.examType.replace(/\s+/g, '_').replace(/[.#$\[\]]/g, '_')}`;
                if (!acc[key]) acc[key] = { key, year: result.year, examType: result.examType, results: [] };
                acc[key].results.push(result);
                return acc;
            }, {} as Record<string, ExamGroup>);
            setGroupedResults(Object.values(grouped).sort((a,b) => b.year - a.year || a.examType.localeCompare(b.examType)));
        } else {
            setGroupedResults([]);
        }
    };

    const clearSelection = () => {
        setSelectedStudent(null);
        setGroupedResults([]);
    }
    
    if (profile?.role !== 'director') return <main className="flex flex-1 items-center justify-center"><p>Access Denied.</p></main>;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-w-7xl mx-auto">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">Usimamizi wa Data</h1>
                 <p className="text-muted-foreground mt-2">Tafuta, tazama, na rekebisha taarifa za mwanafunzi yeyote kwenye mfumo.</p>

                <Card className="mt-6 necta-results-container">
                    <CardHeader>
                        <CardTitle className="necta-header">Tafuta Mwanafunzi</CardTitle>
                        <div className="flex gap-2 pt-4">
                            <Input placeholder="Andika jina la mwanafunzi..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} className="necta-input" />
                            <Button onClick={handleSearch} disabled={isSearching || schoolsLoading} className="necta-button">
                                {isSearching || schoolsLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />} Tafuta
                            </Button>
                        </div>
                    </CardHeader>
                    {searchResults.length > 0 && (
                        <CardContent>
                            <h3 className="font-bold mb-2">Matokeo ya Utafutaji:</h3>
                            <div className="space-y-2">
                                {searchResults.map(student => (
                                    <button key={student.id} onClick={() => handleSelectStudent(student)} className="w-full text-left p-3 border rounded-lg hover:bg-sidebar-accent flex items-center justify-between">
                                        <div><p className="font-bold">{student.name}</p><p className="text-sm text-muted-foreground">{student.schoolName} - {student.class}</p></div>
                                        <User className="h-5 w-5 text-muted-foreground"/>
                                    </button>
                                ))}
                            </div>
                        </CardContent>
                    )}
                </Card>

                {selectedStudent && (
                     <Card className="mt-6 necta-results-container animate-fade-in">
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                     <Avatar className="h-16 w-16"><AvatarFallback className="text-2xl">{selectedStudent.name.charAt(0)}</AvatarFallback></Avatar>
                                    <div>
                                        <CardTitle className="text-2xl necta-header !text-left">{selectedStudent.name}</CardTitle>
                                        <CardDescription>{selectedStudent.schoolName} - {selectedStudent.class} ({selectedStudent.year})</CardDescription>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" onClick={clearSelection}><XCircle className="h-6 w-6"/></Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Accordion type="multiple" className="w-full">
                                {groupedResults.map(examGroup => (
                                    <AccordionItem value={examGroup.key} key={examGroup.key}>
                                        <AccordionTrigger className="font-bold text-lg">{examGroup.examType} - {examGroup.year}</AccordionTrigger>
                                        <ExamEditor examGroup={examGroup} selectedStudent={selectedStudent} schoolsData={schoolsData || []} t={(key) => key} profile={profile} />
                                    </AccordionItem>
                                ))}
                            </Accordion>
                             {groupedResults.length === 0 && (<p className="text-center text-muted-foreground p-8">Hakuna matokeo kwa mwanafunzi huyu.</p>)}
                        </CardContent>
                     </Card>
                )}
            </div>
        </main>
    )
}
