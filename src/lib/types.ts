export type SystemConfig = {
  price?: number;
};

export type StudentResult = {
  id?: string;
  studentId: string;
  studentName: string;
  gender?: 'Male' | 'Female';
  class: string;
  stream?: string;
  examType: string;
  subject: string;
  paper?: string;
  score: string;
  grade: string;
  year: number;
  notes?: string;
  createdAt?: number;
  updatedAt?: number;
};

export type StudentReport = {
  position: number;
  studentId: string;
  studentName: string;
  examId?: string;
  gender: string;
  results: { [subject: string]: { score: string; grade: string } };
  total: number;
  average: number;
  points: number;
  division: string;
  grade?: string;
  stream?: string;
  assignedSubjects?: Record<string, boolean>;
};

export type ResultsCabinetFile = {
  id: string;
  fileName: string;
  year: number;
  className: string;
  stream: string;
  examType: string;
  createdAt: number;
  subjects: string[];
  resultsSnapshot: StudentReport[];
  gradingSchemeSnapshot?: Grade[]; // Added to ensure independence
};

export type SchoolStats = {
  totalStudents: number;
  averageScore: number;
  passingRate: number;
  subjects: number;
};

export type PerformanceData = {
  id?: string;
  name: string;
  '2023': number;
  '2022': number;
};

export type UserProfile = {
    id?: string;
    name: string;
    schoolName: string;
    schoolId: string;
    phone: string;
    educationLevel: string;
    source: string;
    email: string;
    photoUrl?: string;
    isImpersonating?: boolean;
    linkedSchoolId?: string;
    linkedSchoolName?: string;
    role?: 'admin' | 'director' | 'teacher';
}

export type TeacherProfile = {
  id?: string;
  name: string;
  schoolId: string;
  schoolName: string;
  phone: string;
  educationLevel: 'Primary' | 'O-LEVEL' | 'A-LEVEL';
  email: string;
  role: 'teacher' | 'admin';
  assignments: {
    [className: string]: {
      [streamName: string]: string[];
    }
  };
  status?: 'pending' | 'active' | 'blocked';
  createdAt?: number;
  portalData?: {
    settings: {
      isActivated: boolean;
      subjects: string[];
      examTypes: string[];
    }
  };
  isPreRegistered?: boolean;
}

export type School = {
    id?: string;
    name: string;
}

export type Student = {
  id: string;
  name: string;
  class: string;
  stream?: string;
  year: number;
  serialNumber?: string;
  gender?: 'Male' | 'Female' | '';
  phone?: string;
  examId?: string;
  passportPhotoUrl?: string;
  assignedSubjects?: Record<string, boolean>; // Map of subject names to boolean (taking or not)
};

export type Grade = {
  grade: string;
  minScore: number;
  maxScore: number;
  points?: number;
  description: string;
};

export type Division = {
    division: string;
    minPoints: number;
    maxPoints: number;
    description?: string;
}

export type Paper = {
  name: string;
  totalMarks: number;
  isPractical?: boolean;
};

export type Subject = string | {
  name: string;
  papers: Paper[];
};

export type ClassSpecificSettings = {
  subjects?: Subject[];
  streams?: string[];
  examTypes?: string[];
  hiddenExams?: string[];
  gradingScheme?: Grade[];
  divisionScheme?: Division[];
  combinations?: string[];
  combinationSubjects?: {
    [combinationName: string]: {
      core?: string[];
      nonCore?: string[];
    };
  };
  examGradingSchemes?: {
    [examType: string]: Grade[];
  };
  examDivisionSchemes?: {
    [examType: string]: Division[];
  };
};

export type SchoolLeader = {
  id: string;
  name: string;
  title: string;
  phone: string;
  photoUrl?: string;
};

export type AutomatedComment = {
  teacher: string;
  headteacher: string;
};

export type SchoolSettings = {
  id: string;
  educationLevel: 'Primary' | 'O-LEVEL' | 'A-LEVEL';
  classes: string[];
  streams: string[];
  subjects: Subject[];
  examTypes: string[];
  hiddenExams?: string[];
  years: number[];
  gradingScheme: Grade[];
  divisionScheme?: Division[];
  classSettings?: Record<string, ClassSpecificSettings>;
  activeYears?: number[];
  hideEditResultsButton?: boolean;
  hideSettingsMenuItem?: boolean;
  schoolClosingDate?: string;
  schoolOpeningDate?: string;
  headteacherSignature?: string;
  classTeacherSignature?: string;
  schoolLogoUrl?: string;
  schoolStampUrl?: string;
  schoolStampSize?: number;
  academicOfficePassword?: string;
  settingsPassword?: string;
  resultsCabinetPassword?: string;
  examIdPrefix?: string;
  startingNumber?: string;
  combinations?: string[];
  subjectAbbreviations?: { [key: string]: string };
  subjectCodes?: { [key: string]: string };
  isSystemLocked?: boolean;
  systemLockdownMessage?: string;
  areResultsLocked?: boolean;
  isAnnualReportLocked?: boolean;
  hideClassPerformanceStats?: boolean;
  studentLandingOnDashboard?: boolean;
  visibleExams?: { [className: string]: string[] };
  noticeBoard?: {
    mode?: 'poster' | 'breaking_news' | 'image_only' | 'image';
    posterTemplate?: 'university_navy' | 'academic_emerald' | 'crimson_chancellor' | 'scholar_burgundy' | 'modern_slate';
    breakingNewsLabel?: string;
    badgeText?: string;
    subtitle?: string;
    title?: string;
    description?: string;
    points?: string[];
    eventDate?: string;
    venueOrContact?: string;
    footerNote?: string;
    posterImageUrl?: string;
    posterImageScale?: number;
    posterImageX?: number;
    posterImageY?: number;
    featuredPhotoUrl?: string;
    featuredPhotoScale?: number;
    featuredPhotoX?: number;
    featuredPhotoY?: number;
    featuredPhotoShape?: 'rounded' | 'circle';
    bgOpacity?: number;
    createdAt?: number;
    isPublished?: boolean;
    audience?: 'parent_student' | 'teacher' | 'teacher_head' | 'all';
    visibility?: 'internal' | 'public';
    noticeBgUrl?: string;
    breakingLayout?: 'classic_circle' | 'split_circle' | 'full_frame' | 'lower_third';
    breakingTheme?: 'crimson_broadcast' | 'royal_navy' | 'emerald_flash' | 'amber_alert' | 'violet_prime' | 'custom';
    breakingBoxColor?: string;
    breakingRibbonColor?: string;
    breakingBgColor?: string;
    breakingPhotoFit?: 'auto' | 'cover';
    breakingCircleScale?: number;
    showCirclePhoto?: boolean;
    circleX?: number;
    circleY?: number;
    circleScale?: number;
    showCommentCard?: boolean;
    commentCardText?: string;
    commentCardX?: number;
    commentCardY?: number;
  };
  language?: 'sw' | 'en';
  combinationSubjects?: {
    [combinationName: string]: {
      core?: string[];
      nonCore?: string[];
    };
  };
  leadership?: SchoolLeader[];
  showModificationMessage?: boolean;
  customModificationMessage?: string;
  hideDirectorAnnouncements?: boolean;
  hideMotivation?: boolean;
  hideSchoolNotice?: boolean;
  priorityNotice?: number;
  priorityDirector?: number;
  priorityMotivation?: number;
  automatedComments?: { [grade: string]: AutomatedComment };
};

export type ReportCardMeta = {
  id?: string;
  characterGrades?: { [trait: string]: string };
  teacherComment?: string;
  headteacherComment?: string;
  requirements?: string;
}

export type DirectorMessage = {
  id: string;
  text: string;
  imageUrl?: string;
  timestamp: number;
  sender: 'school' | 'director';
  schoolId: string;
  schoolName: string;
  senderName: string;
  senderRole: string;
  read?: boolean;
};

export type ParentMessage = {
  id: string;
  text: string;
  imageUrl?: string;
  timestamp: number;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentStream: string;
  studentGender: string;
  read: boolean;
  parentRead?: boolean;
  sender?: 'parent' | 'admin';
  replyText?: string;
  replyTimestamp?: number;
};

export type LandingMessage = {
  id?: string;
  name: string;
  phone: string;
  message: string;
  timestamp: number;
  read?: boolean;
};

export type PublicSchoolInfo = {
    id: string;
    name: string;
    educationLevel: string;
    status: 'pending' | 'active' | 'blocked';
    createdAt: number;
    adminName: string;
    adminPhone: string;
    paymentAmount?: number;
    isSystemLocked?: boolean;
    showModificationMessage?: boolean;
    customModificationMessage?: string;
    hideDirectorAnnouncements?: boolean;
    schoolLogoUrl?: string;
    schoolStampUrl?: string;
    systemLockdownMessage?: string;
    lastActive?: number;
    settings: {
        classes?: string[];
        streams?: string[];
        subjects?: string[];
        classSettings?: Record<string, Pick<ClassSpecificSettings, 'streams' | 'subjects'>>;
        language?: 'sw' | 'en';
    };
}

export type AnnouncementViewLog = {
  name: string;
  schoolName: string;
  timestamp: number;
  role: string;
};

export type DirectorAnnouncement = {
  id: string;
  title: string; 
  subTitle?: string;
  message: string;
  imageUrl?: string;
  imageScale?: number;
  bgOpacity?: number;
  secondaryImageUrl?: string;
  secondaryImageScale?: number;
  secondaryImageX?: number;
  secondaryImageY?: number;
  messageFontSize?: number;
  timestamp: number;
  useTemplate?: boolean;
  hideTitle?: boolean;
  mode?: 'designer' | 'image' | 'text' | 'video';
  isPublished?: boolean;
  videoUrl?: string;
  linkUrl?: string;
  views?: number;
  viewLogs?: Record<string, AnnouncementViewLog>;
};

export type UserActivity = {
    id: string;
    name: string;
    role: 'admin' | 'teacher' | 'parent';
    schoolId: string;
    schoolName: string;
    lastSeen: number;
};

export type AuditLog = {
  id?: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userRole: string;
  schoolName: string;
  schoolId: string;
  action: string;
  details: string;
  timestamp: number;
};

export type TransferLetter = {
  id: string;
  teacherId: string;
  teacherName: string;
  schoolId: string;
  schoolName: string;
  assignments: TeacherProfile['assignments'];
  sentAt: number;
  status: 'pending' | 'processed';
  reason?: string;
  teachingPeriod: string;
};

export type TeacherPortalResult = {
    id?: string;
    studentId: string;
    studentName: string;
    class: string;
    stream?: string;
    year: number;
    examType: string;
    subject: string;
    score: string;
    grade: string;
    timestamp: number;
};

export type ResultVisibility = {
    isHidden: boolean;
    reason?: string;
};

export type NoticeViewLog = {
    id: string;
    name: string;
    role: 'student' | 'teacher' | 'admin' | string;
    className?: string;
    timestamp: number;
};

export type SystemQuote = {
  id?: string;
  quote: string;
  author: string;
  type: 'quote' | 'edu';
  timestamp: number;
};

export type AuditLogAction = 'DELETE_STUDENT' | 'DELETE_ALL_FILTERED_STUDENTS' | 'EDIT_STUDENT_RESULTS' | 'DELETE_CABINET_FILE';