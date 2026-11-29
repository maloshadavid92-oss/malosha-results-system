'use client';
import type { Student, SchoolSettings, StudentResult, Subject } from '@/lib/types';
import Image from 'next/image';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { EditedReportData } from '../page';
import { Printer, Download, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import React, { useMemo, useState } from 'react';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';

interface ReportData {
  student: Student;
  position: number;
  results: { [subject: string]: { score: string; grade: string } };
  total: number;
  average: number;
  points: number;
  division: string;
  grade?: string;
  gpa: number;
  rawResults: StudentResult[];
  subjectsForStudent: Subject[];
}

interface StudentReportCardProps {
  reportData: ReportData;
  subjects: string[];
  schoolName?: string;
  reportTitle?: string;
  examType: string;
  year: string;
  settings?: SchoolSettings | null;
  classSize: number;
  isEditMode: boolean;
  showNames: boolean;
  editedData: EditedReportData;
  onUpdateData: (field: keyof EditedReportData, value: any) => void;
  onPrintSingle: (studentId: string) => void;
  showPosition: boolean;
  hideEmptySubjects: boolean;
  showPhoto: boolean;
  showCharacterTraits: boolean;
  forceAllTraitsA?: boolean;
  showDates: boolean;
  showWhatsAppIcon: boolean;
  reportLanguage: 'sw' | 'en';
}

const WhatsAppIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="mr-1">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.353-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.87 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
);

export const StudentReportCard = React.memo(({
  reportData,
  subjects,
  schoolName,
  reportTitle,
  examType,
  year,
  settings,
  classSize,
  isEditMode,
  showNames,
  editedData,
  onUpdateData,
  onPrintSingle,
  showPosition,
  hideEmptySubjects,
  showPhoto,
  showCharacterTraits,
  forceAllTraitsA,
  showDates,
  showWhatsAppIcon,
  reportLanguage,
}: StudentReportCardProps) => {
    const { toast } = useToast();
    const [isSavingImage, setIsSavingImage] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    
    const forceEnglish = reportLanguage === 'en';
    const isPrimary = settings?.educationLevel === 'Primary';
    
    const { student, results, total, average, points, division, grade: reportGrade, gpa, subjectsForStudent, rawResults } = reportData;

    const getAutomatedComments = () => {
        const lookupKey = isPrimary ? (reportGrade || '-') : (division || '0');
        const automated = settings?.automatedComments?.[lookupKey];

        if (editedData.teacherComment || editedData.headteacherComment) {
            return {
                teacher: editedData.teacherComment || "",
                head: editedData.headteacherComment || ""
            };
        }

        if (automated && (automated.teacher || automated.headteacher)) {
            return {
                teacher: automated.teacher || "",
                head: automated.headteacher || ""
            };
        }

        if (isPrimary) {
            const mean = reportGrade || 'E';
            if (mean === 'A') return { 
                teacher: forceEnglish ? "An outstanding academic result. You have mastered all subjects exceptionally well." : "Ufaulu bora sana wa kitaaluma. Umemudu masomo yote kwa kiwango cha juu sana.",
                head: forceEnglish ? "Excellent work! Your discipline and hard work have yielded great results. Keep it up." : "Kazi nzuri sana! Nidhamu na jitihada zako zimeleta matunda bora. Endelea hivi hivi."
            };
            if (mean === 'B') return { 
                teacher: forceEnglish ? "Very good performance. Maintain this momentum to reach the top level." : "Ufaulu mzuri sana. Ongeza bidii kidogo ili uweze kufika kiwango cha juu zaidi.",
                head: forceEnglish ? "Good effort. You are a promising student with great potential." : "Jitihada nzuri. Wewe ni mwanafunzi unayeahidi na mwenye uwezo mkubwa."
            };
            if (mean === 'C') return { 
                teacher: forceEnglish ? "Average results. More focus is needed in specific subjects to improve." : "Matokeo ya wastani. Unahitaji kuzingatia zaidi masomo fulani ili kuboresha.",
                head: forceEnglish ? "You have the ability to do better. Increase your studies and discipline." : "Una uwezo wa kufanya vizuri zaidi. Ongeza muda wa kujisomea na nidhamu."
            };
            return { 
                teacher: forceEnglish ? "Poor performance. Remedial classes and consistent revision are necessary." : "Ufaulu hairidhishi. Masomo ya ziada na marudio ya mara kwa mara ni lazima.",
                head: forceEnglish ? "I am concerned about this result. Please see me with your parent." : "Nasikitishwa na matokeo haya. Tafadhali muone Mkuu wa Shule ukiwa na mzazi."
            };
        } else {
            const div = division || '0';
            if (div === 'I') return { 
                teacher: forceEnglish ? "Excellent mastery of the curriculum. You are on the right path to success." : "Umahiri mkubwa wa mtaala. Upo kwenye njia sahihi kuelekea mafanikio.",
                head: forceEnglish ? "A true academic champion! Your hard work is an inspiration to others." : "Bingwa wa kweli wa kitaaluma! Jitihada zako ni mfano wa kuigwa na wengine."
            };
            if (div === 'II') return { 
                teacher: forceEnglish ? "A very solid performance. Work harder on your weak subjects." : "Ufaulu mzuri na thabiti. Ongeza bidii kwenye masomo unayoyumba kidogo.",
                head: forceEnglish ? "Good result. You have what it takes to get Division One next time." : "Matokeo mazuri. Una kila kitu kinachohitajika kupata Division I wakati ujao."
            };
            if (div === 'III') return { 
                teacher: forceEnglish ? "Credit performance. You must double your effort in science/arts subjects." : "Ufaulu wa kuridhisha. Lazima uongeze bidii mara mbili zaidi katika masomo yako.",
                head: forceEnglish ? "You can achieve more. Avoid distractions and focus on your goals." : "Unaweza kufikia makubwa zaidi. Epuka mambo yanayokupotezea muda na zingatia masomo."
            };
            return { 
                teacher: forceEnglish ? "Inadequate performance. Intensive coaching and revision is recommended." : "Ufaulu hautoshelezi. Maandalizi ya kina na marudio yanashauriwa.",
                head: forceEnglish ? "Unsatisfactory. Serious change in attitude and effort is required immediately." : "Hairidhishi. Mabadiliko makubwa ya mtazamo na jitihada yanahitajika haraka."
            };
        }
    };

    const { teacher: teacherCommentText, head: headteacherCommentText } = getAutomatedComments();

    const characterTraits = settings?.characterTraits || ['Usafi', 'Uaminifu', 'Michezo', 'Nidhamu', 'Kazi', 'Utunzaji Mali', 'Uongozi'];
    const defaultCharacterGrades = Object.fromEntries(characterTraits.map(trait => [trait, 'B']));
    const characterGrades = editedData.characterGrades || defaultCharacterGrades;

    const classTeacherSignatureText = settings?.classTeacherSignature || '.........................';
    const headteacherSignatureText = settings?.headteacherSignature || '............................';
    const closingDateText = settings?.schoolClosingDate ? format(new Date(settings.schoolClosingDate), 'dd/MM/yyyy') : '.........................';
    const openingDateText = settings?.schoolOpeningDate ? format(new Date(settings.schoolOpeningDate), 'dd/MM/yyyy') : '.........................';
    const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

    const handleSaveAsImage = async () => {
        setIsSavingImage(true);
        const cardElement = document.getElementById(`report-card-${student.id}`);
        if (cardElement) {
            try {
                const canvas = await html2canvas(cardElement, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                });
                const link = document.createElement('a');
                link.download = `ripoti_${student.name.replace(/\s+/g, '_')}_${examType}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            } catch (err) {
                console.error('Error saving image:', err);
                toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kuhifadhi picha.' });
            } finally {
                setIsSavingImage(false);
            }
        }
    };

    const handleShareWhatsApp = async () => {
        if (!student.phone) {
            toast({ 
                variant: 'destructive', 
                title: 'Namba Haipo', 
                description: 'Tafadhali weka namba ya simu ya mzazi kwanza.' 
            });
            return;
        }

        setIsSharing(true);
        const cardElement = document.getElementById(`report-card-${student.id}`);
        
        let cleanPhone = student.phone.replace(/\D/g, '');
        if (cleanPhone.startsWith('0')) {
            cleanPhone = '255' + cleanPhone.substring(1);
        } else if (!cleanPhone.startsWith('255')) {
            cleanPhone = '255' + cleanPhone;
        }

        const message = `Habari mzazi wa ${student.name.toUpperCase()}, hii hapa ni ripoti ya matokeo ya ${examType.toUpperCase()} - ${year}.\n\nWastani: ${average.toFixed(2)}%\nGPA: ${gpa.toFixed(4)}\nNafasi: ${reportData.position}/${classSize}\n\nImeandaliwa na ${schoolName}.`;

        if (cardElement) {
            try {
                const canvas = await html2canvas(cardElement, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                });
                
                if (navigator.share && navigator.canShare) {
                    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
                    if (blob) {
                        const file = new File([blob], `ripoti_${student.name.replace(/\s+/g, '_')}.png`, { type: 'image/png' });
                        if (navigator.canShare({ files: [file] })) {
                            await navigator.share({
                                files: [file],
                                title: `Ripoti ya ${student.name}`,
                                text: message,
                            });
                            setIsSharing(false);
                            return;
                        }
                    }
                }
                
                const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
                window.open(waUrl, '_blank');
                
            } catch (err) {
                console.error('Error sharing to WhatsApp:', err);
                const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
                window.open(waUrl, '_blank');
            } finally {
                setIsSharing(false);
            }
        }
    };

    const handleGradeClick = (trait: string) => {
        if (forceAllTraitsA) return;
        const currentGrade = characterGrades[trait] || 'B';
        const possibleGradesList = ['A', 'B', 'C', 'D', 'F'];
        const currentIndex = possibleGradesList.indexOf(currentGrade);
        const nextIndex = (currentIndex + 1) % possibleGradesList.length;
        const nextGrade = possibleGradesList[nextIndex];
        
        const newGrades = { ...characterGrades, [trait]: nextGrade };
        onUpdateData('characterGrades', newGrades);
    };

    const displayedSubjects = useMemo(() => {
      let subjectsToShow: Subject[];
      if (settings?.educationLevel === 'A-LEVEL') {
          subjectsToShow = subjectsForStudent || [];
      } else {
          subjectsToShow = subjects.map(s => (typeof s === 'string' ? { name: s, papers: [] } : s));
      }
  
      return subjectsToShow.filter(subject => {
          const subjectName = typeof subject === 'string' ? subject : subject.name;
          const sanitizedSub = subjectName.replace(/[.#$\[\]/]/g, '_');
          const isAssigned = student.assignedSubjects?.[sanitizedSub] ?? true;
          if (!isAssigned) return false;

          const result = results[subjectName];
          const paperResults = (rawResults || []).filter(r => r.subject === subjectName && r.paper);
          
          if (hideEmptySubjects) {
              return (result && result.score && result.score.trim() !== '-') || paperResults.length > 0;
          }
          return true;
      });
  }, [subjects, subjectsForStudent, hideEmptySubjects, settings, results, rawResults, student.assignedSubjects]);

  return (
    <div id={`report-card-${reportData.student.id}`} className="student-report-card-new font-serif border-2 border-black p-4 md:p-10 bg-white text-black text-[10px] relative flex flex-col box-border mb-2 overflow-hidden h-full">
        <div className="absolute top-1 right-1 flex flex-wrap justify-end gap-1 z-20 no-print">
            {showWhatsAppIcon && (
                <Button
                    onClick={handleShareWhatsApp}
                    disabled={isSharing}
                    size="sm"
                    variant="outline"
                    className="bg-green-500 hover:bg-green-600 text-white border-none shadow-sm h-7 px-2"
                    title="WhatsApp"
                >
                    {isSharing ? <Loader2 className="h-3 w-3 animate-spin" /> : <WhatsAppIcon />}
                    WA
                </Button>
            )}
            <Button
              onClick={() => onPrintSingle(reportData.student.id)}
              size="sm"
              variant="outline"
              className="bg-white/90 shadow-sm h-7"
              title="Print"
            >
              <Printer className="h-3 w-3" />
            </Button>
            <Button
                onClick={handleSaveAsImage}
                disabled={isSavingImage}
                size="sm"
                variant="outline"
                className="bg-white/90 shadow-sm h-7"
                title="Download"
            >
                {isSavingImage ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3 mr-1" />}
                {forceEnglish ? "Img" : "Picha"}
            </Button>
        </div>

        <div className="absolute inset-0 flex items-center justify-center z-0 pointer-events-none">
            <Image
                src={logoUrl}
                alt="Watermark"
                width={250}
                height={250}
                className="opacity-5"
            />
        </div>
        
        <div className="relative z-10 flex flex-col flex-1">
            <header className="flex flex-col items-center justify-center text-center space-y-1 mb-2 border-b-2 border-black pb-2">
                <div className="flex flex-col items-center">
                    <Image
                        src={logoUrl}
                        alt="School Logo"
                        width={60}
                        height={60}
                        className="rounded-full object-cover border-2 border-black mb-1"
                    />
                    <p className="font-bold uppercase text-[8px] tracking-widest leading-tight">THE UNITED REPUBLIC OF TANZANIA</p>
                    <h1 className="text-lg font-bold uppercase leading-tight">{schoolName || 'SCHOOL NAME'}</h1>
                    {settings?.educationLevel && (
                        <p className="font-semibold uppercase text-[10px] text-gray-700 leading-tight">
                            {settings.educationLevel}
                        </p>
                    )}
                </div>
                
                <div className="border border-black px-6 py-1 mt-1 w-full max-w-[600px]">
                    <h2 className="text-[11px] font-bold uppercase tracking-tight leading-none">
                        {reportTitle || (forceEnglish 
                            ? `PROVISIONAL PROGRESS REPORT OF ${examType.toUpperCase()} - ${year}`
                            : `RIPOTI YA MAENDELEO YA ${examType.toUpperCase()} - ${year}`)}
                    </h2>
                </div>
            </header>

            <div className="flex gap-6 mb-2">
                <div className="flex-grow space-y-1">
                    <div className="grid grid-cols-3 border border-black text-[10px]">
                        <div className="col-span-2 border-r border-black p-2 bg-gray-50 uppercase truncate"><strong>{forceEnglish ? "NAME" : "JINA"}:</strong> {showNames ? student.name : (student.examId || 'N/A')}</div>
                        <div className="p-2 uppercase truncate"><strong>{isPrimary ? (forceEnglish ? 'CLASS' : 'DARASA') : (forceEnglish ? 'FORM' : 'KIDATO')}:</strong> {student.class} {student.stream}</div>
                        {showPosition && (
                            <div className="col-span-2 border-t border-r border-black p-2"><strong>{forceEnglish ? "POSITION" : "NAFASI"}:</strong> {reportData.position} / {classSize}</div>
                        )}
                        <div className={cn("border-t p-2", showPosition ? 'col-span-1' : 'col-span-3')}><strong>{forceEnglish ? "YEAR" : "MWAKA"}:</strong> {year}</div>
                    </div>
                </div>
                {showPhoto && (
                    <div className="w-16 h-20 relative border border-black flex-shrink-0 bg-white shadow-sm">
                        {student.passportPhotoUrl ? (
                            <Image src={student.passportPhotoUrl} alt="Passport" fill style={{ objectFit: 'cover' }} />
                        ) : (
                            <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 text-[8px] text-center p-1 uppercase">Photo</div>
                        )}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-3 gap-x-6 mb-2">
              <div className={cn(showCharacterTraits ? "col-span-2" : "col-span-3")}>
                  <h3 className="text-center font-bold bg-gray-100 border-x border-t border-black p-1 text-[9px] uppercase">
                    {forceEnglish ? "A. Academic Progress" : "A. Maendeleo ya Taaluma"}
                  </h3>
                  <table className="w-full border-collapse border border-black text-[10px]">
                      <thead className="bg-gray-100 text-[9px]">
                          <tr>
                              <th className="border border-black p-1.5 font-bold text-left uppercase">{forceEnglish ? "Subject" : "Somo"}</th>
                              <th className="border border-black p-1.5 font-bold w-14 uppercase">{forceEnglish ? "Score" : "Alama"}</th>
                              <th className="border border-black p-1.5 font-bold w-14 uppercase">{forceEnglish ? "Grade" : "Gredi"}</th>
                          </tr>
                      </thead>
                      <tbody>
                      {displayedSubjects.map(subject => {
                          const subjectName = typeof subject === 'string' ? subject : subject.name;
                          const finalResult = results[subjectName];
                          const paperResults = (rawResults || []).filter(r => r.subject === subjectName && r.paper).sort((a,b) => (a.paper || '').localeCompare(b.paper || ''));

                          if ((!finalResult || !finalResult.score || finalResult.score.trim() === '-') && paperResults.length === 0) {
                            return null;
                          }
                          
                          if (settings?.educationLevel === 'A-LEVEL' && paperResults.length > 0) {
                              return (
                                  <React.Fragment key={subjectName}>
                                      <tr className="font-bold bg-gray-50">
                                          <td className="border border-black p-1.5">{subjectName}</td>
                                          <td className="border border-black p-1.5 text-center">{String(finalResult?.score || '-').replace(/[a-zA-Z]/g, '')}</td>
                                          <td className="border border-black p-1.5 text-center">{finalResult?.grade || '-'}</td>
                                      </tr>
                                      {paperResults.map(pr => (
                                          <tr key={pr.id} className="text-[9px]">
                                              <td className="border border-black p-1.5 pl-4 italic">{pr.paper}</td>
                                              <td className="border border-black p-1.5 text-center">{String(pr.score).replace(/[a-zA-Z]/g, '')}</td>
                                              <td className="border border-black p-1.5 text-center">{pr.grade}</td>
                                          </tr>
                                      ))}
                                  </React.Fragment>
                              );
                          }

                          return (
                              <tr key={subjectName}>
                                  <td className="border border-black p-1.5">{subjectName}</td>
                                  <td className="border border-black p-1.5 text-center">{String(finalResult?.score || '-').replace(/[a-zA-Z]/g, '')}</td>
                                  <td className="border border-black p-1.5 text-center">{finalResult?.grade || '-'}</td>
                              </tr>
                          );
                      })}
                      </tbody>
                  </table>
              </div>
              {showCharacterTraits && (
                <div>
                    <h3 className="text-center font-bold bg-gray-100 border-x border-t border-black p-1 text-[9px] uppercase">
                        {forceEnglish ? "B. Character" : "B. Tabia"}
                    </h3>
                    <table className="w-full border-collapse border border-black text-[10px]">
                        <tbody>
                            {characterTraits.map((trait) => {
                                const currentTraitGrade = forceAllTraitsA ? 'A' : (characterGrades[trait] || 'B');
                                return (
                                    <tr key={trait}>
                                        <td className="border border-black p-1.5 font-medium">{trait}:</td>
                                        <td className="border border-black p-1.5 text-center w-10 font-bold">
                                            {isEditMode ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={forceAllTraitsA}
                                                    className="w-full h-full p-0 m-0 text-center font-bold text-[10px]"
                                                    onClick={() => handleGradeClick(trait)}
                                                >
                                                    {currentTraitGrade}
                                                </Button>
                                            ) : (
                                                currentTraitGrade
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
              )}
            </div>

            <table className="w-full border-collapse border border-black mb-2 text-[10px]">
              <thead className="bg-gray-100 text-[9px]">
                  <tr>
                      <th className="border border-black p-1.5 font-bold uppercase">{forceEnglish ? "Total Marks" : "Jumla ya Alama"}</th>
                      <th className="border border-black p-1.5 font-bold uppercase">{forceEnglish ? "Average Marks" : "Wastani wa Alama"}</th>
                      <th className="border border-black p-1.5 font-bold uppercase">{forceEnglish ? "GPA" : "GPA ya Mwaka"}</th>
                      {!isPrimary && (
                        <>
                          <th className="border border-black p-1.5 font-bold uppercase">{forceEnglish ? "Total Points" : "Jumla ya Pointi"}</th>
                          <th className="border border-black p-1.5 font-bold uppercase">{forceEnglish ? "Division" : "Daraja la Ufaulu"}</th>
                        </>
                      )}
                  </tr>
              </thead>
              <tbody>
                  <tr className="font-bold">
                      <td className="border border-black p-1.5 text-center text-base">{total}</td>
                      <td className="border border-black p-1.5 text-center text-base">{average.toFixed(2)}</td>
                      <td className="border border-black p-1.5 text-center text-base">{gpa.toFixed(4)}</td>
                      {!isPrimary && (
                        <>
                          <td className="border border-black p-1.5 text-center text-base">{points}</td>
                          <td className="border border-black p-1.5 text-center text-base">{division}</td>
                        </>
                      )}
                  </tr>
              </tbody>
            </table>

            <div className="space-y-1.5 mb-2">
              <div className="border border-black p-1.5 rounded-sm bg-white min-h-[30px]">
                  <p className="font-bold uppercase text-[8px] mb-1 leading-none text-gray-700">
                    {forceEnglish ? "ACADEMIC MASTER'S COMMENTS:" : 'MAONI YA MTAALUMA:'}
                  </p>
                  {isEditMode ? (
                      <Textarea
                          value={teacherCommentText}
                          onChange={(e) => onUpdateData('teacherComment', e.target.value)}
                          className="report-textarea h-8 p-1 text-[10px]"
                      />
                  ) : (
                      <p className="pl-1 text-[10px] italic leading-tight text-gray-900 font-medium">"{teacherCommentText}"</p>
                  )}
              </div>
              <div className="border border-black p-1.5 rounded-sm bg-white min-h-[30px]">
                  <p className="font-bold uppercase text-[8px] mb-1 leading-none text-gray-700">
                    {forceEnglish ? "HEADMASTER'S COMMENTS:" : "MAONI YA MKUU YA SHULE:"}
                  </p>
                  {isEditMode ? (
                      <Textarea
                          value={headteacherCommentText}
                          onChange={(e) => onUpdateData('headteacherComment', e.target.value)}
                          className="report-textarea h-8 p-1 text-[10px]"
                      />
                  ) : (
                      <p className="pl-1 text-[10px] italic leading-tight text-gray-900 font-medium">"{headteacherCommentText}"</p>
                  )}
              </div>
            </div>

            {(isEditMode || (editedData.requirements && editedData.requirements.trim() !== '')) && (
              <div className="mb-2 border border-black p-1.5 bg-gray-50 rounded-sm min-h-[30px]">
                  <p className="font-bold text-[8px] uppercase mb-1 leading-none text-gray-700">
                    {forceEnglish ? "SCHOOL REQUIREMENTS / EQUIPMENTS:" : "MAHITAJI / VIFAA VYA SHULE:"}
                  </p>
                  {isEditMode ? (
                      <Textarea
                          value={editedData.requirements || ''}
                          onChange={(e) => onUpdateData('requirements', e.target.value)}
                          className="report-textarea h-8 p-1 text-[10px]"
                          placeholder={forceEnglish ? "List requirements here..." : "Orodhesha mahitaji hapa..."}
                      />
                  ) : (
                      <p className="pl-1 text-[10px] leading-tight font-semibold">{editedData.requirements}</p>
                  )}
              </div>
            )}
            
            <div className="mt-auto pt-2 border-t-2 border-black">
                {showDates && (
                    <div className="grid grid-cols-2 gap-10 text-[9px] font-bold">
                        <p>{forceEnglish ? "School Closing Date:" : "Shule Imefungwa Tarehe:"} <span className="underline">{closingDateText}</span></p>
                        <p className="text-right">{forceEnglish ? "School Opening Date:" : "Shule Itafunguliwa Tarehe:"} <span className="underline">{openingDateText}</span></p>
                    </div>
                )}

                <div className="grid grid-cols-3 gap-8 mt-2 mb-2 text-[10px]">
                    <div className="col-span-2 space-y-2">
                        <div className="flex items-end gap-4">
                            <p className="font-bold uppercase text-[8px] whitespace-nowrap mb-1">
                                {forceEnglish ? "Academic Master's Signature:" : "Sahihi ya Mtaaluma:"}
                            </p>
                            <div className="flex-grow border-b border-dotted border-black min-h-[16px] flex items-center">
                                <span className="font-signature text-sm pl-6 text-primary">{classTeacherSignatureText}</span>
                            </div>
                        </div>
                        <div className="flex items-end gap-4">
                            <p className="font-bold uppercase text-[8px] whitespace-nowrap mb-1">
                                {forceEnglish ? "Headmaster's Signature:" : "Sahihi ya Mkuu wa Shule:"}
                            </p>
                            <div className="flex-grow border-b border-dotted border-black min-h-[16px] flex items-center">
                                <span className="font-signature text-sm pl-6 text-primary">{headteacherSignatureText}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col items-center justify-center">
                        {settings?.schoolStampUrl ? (
                            <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-black">
                                <Image src={settings.schoolStampUrl} alt="School Stamp" fill className="object-cover" />
                            </div>
                        ) : (
                            <div className="border-2 border-dashed border-gray-400 w-14 h-14 rounded-full flex items-center justify-center text-[8px] text-gray-400 uppercase text-center p-1 leading-tight font-bold">
                                {forceEnglish ? "STAMP" : "MHURI"}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
});
StudentReportCard.displayName = 'StudentReportCard';
