import type { LanguageCode, NavPage, SoundTrackId } from '../types/space';

export interface TranslationDict {
  brand: string;
  nav: Record<NavPage, string>;
  greetings: { morning: string; afternoon: string; evening: string };
  studiedToday: string;
  progress: string;
  readyToFocus: string;
  focusing: string;
  paused: string;
  onBreak: string;
  ambientSounds: string;
  soundMixer: string;
  off: string;
  sounds: Record<SoundTrackId, string>;
  masterVolume: string;
  takeABreath: string;
  breathingGuide: string;
  inhale: string;
  hold: string;
  exhale: string;
  sessionGoals: string;
  noSessionGoals: string;
  addMiniGoal: string;
  distractionPad: string;
  distractionPlaceholder: string;
  convertToTask: string;
  clearPad: string;
  pomodoro: string;
  stopwatch: string;
  focusSessionLabel: string;
  shortBreakLabel: string;
  longBreakLabel: string;
  pomodoroOf: string;
  focusContext: string;
  noSubjectSelected: string;
  selectSubject: string;
  spent: string;
  today: string;
  focusTime: string;
  streak: string;
  day: string;
  days: string;
  dailyStudyGoal: string;
  dailyQuestionGoal: string;
  questionGoalAchieved: string;
  studyGoalAchieved: string;
  subjectWiseProgress: string;
  noSubjectsYet: string;
  addSubject: string;
  recentSessions: string;
  noSessionsYet: string;
  logSession: string;
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  add: string;
  close: string;
  confirm: string;
  searchPlaceholder: string;
  searchEmpty: string;
  notifications: string;
  markAllRead: string;
  noNotifications: string;
  tasks: string;
  subjects: string;
  schedule: string;
  sessions: string;
  goals: string;
  notes: string;
  stats: string;
  settings: string;
  emptyTasks: string;
  emptySchedules: string;
  emptyGoals: string;
  emptyNotes: string;
  emptyStats: string;
  daily: string;
  weekly: string;
  monthly: string;
  offlineReady: string;
  installApp: string;
  lightMode: string;
  darkMode: string;
  language: string;
  reset: string;
  skip: string;
  start: string;
  pause: string;
  resume: string;
  customDuration: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: {
    brand: 'SPACE',
    nav: {
      dashboard: 'Focus',
      subjects: 'Subjects',
      tasks: 'Tasks',
      schedule: 'Schedule',
      sessions: 'Sessions',
      goals: 'Goals',
      notes: 'Notes',
      stats: 'Statistics',
      settings: 'Settings',
    },
    greetings: {
      morning: 'Good Morning',
      afternoon: 'Good Afternoon',
      evening: 'Good Evening',
    },
    studiedToday: 'studied today',
    progress: 'PROGRESS',
    readyToFocus: 'Ready to Focus',
    focusing: 'Deep Focus Active',
    paused: 'Session Paused',
    onBreak: 'Break Time',
    ambientSounds: 'AMBIENT SOUNDS',
    soundMixer: 'Sound Mixer',
    off: 'Off',
    sounds: {
      rain: 'Rain',
      wind: 'Wind',
      thunderstorm: 'Storm',
      forest: 'Forest',
      ocean: 'Ocean',
      'white-noise': 'Noise',
    },
    masterVolume: 'Master Volume',
    takeABreath: 'Take a Breath',
    breathingGuide: 'Guided Breathing',
    inhale: 'Inhale slowly',
    hold: 'Hold gently',
    exhale: 'Exhale completely',
    sessionGoals: 'SESSION GOALS',
    noSessionGoals: 'No goals set. Add tasks to your session or create custom goals below.',
    addMiniGoal: 'Add a mini-goal...',
    distractionPad: 'DISTRACTION PAD',
    distractionPlaceholder: 'Dump distracting thoughts here...',
    convertToTask: 'Send to Tasks',
    clearPad: 'Clear',
    pomodoro: 'Pomodoro',
    stopwatch: 'Stopwatch',
    focusSessionLabel: 'FOCUS SESSION',
    shortBreakLabel: 'SHORT BREAK',
    longBreakLabel: 'LONG BREAK',
    pomodoroOf: 'POMODORO',
    focusContext: 'FOCUS CONTEXT',
    noSubjectSelected: 'Select a subject or topic',
    selectSubject: 'Select Subject',
    spent: 'spent',
    today: 'TODAY',
    focusTime: 'FOCUS TIME',
    streak: 'STREAK',
    day: 'Day',
    days: 'Days',
    dailyStudyGoal: 'DAILY STUDY GOAL',
    dailyQuestionGoal: 'DAILY QUESTION GOAL',
    questionGoalAchieved: 'Question goal achieved!',
    studyGoalAchieved: 'Daily study goal achieved!',
    subjectWiseProgress: 'SUBJECT-WISE PROGRESS',
    noSubjectsYet: 'No subjects added yet. Create your first subject to track progress.',
    addSubject: 'Add Subject',
    recentSessions: 'RECENT SESSIONS',
    noSessionsYet: 'No study sessions recorded yet. Start the timer or log a session manually.',
    logSession: 'Log Session',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    close: 'Close',
    confirm: 'Confirm',
    searchPlaceholder: 'Search tasks, subjects, notes, sessions...',
    searchEmpty: 'No matching items found.',
    notifications: 'Notifications',
    markAllRead: 'Mark all read',
    noNotifications: 'No notifications yet.',
    tasks: 'Tasks',
    subjects: 'Subjects',
    schedule: 'Study Schedule',
    sessions: 'Study Sessions',
    goals: 'Goals',
    notes: 'Notes',
    stats: 'Study Statistics',
    settings: 'Settings',
    emptyTasks: 'No tasks yet. Create your first task to organize your study plan.',
    emptySchedules: 'No schedule blocks yet. Plan your recurring weekly study blocks.',
    emptyGoals: 'No custom goals yet. Set daily, weekly, or milestone targets.',
    emptyNotes: 'No notes yet. Capture formulas, summaries, or review notes.',
    emptyStats: 'No activity recorded yet. Complete or log a study session to see real charts.',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    offlineReady: 'Offline-first local storage',
    installApp: 'Install App',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    language: 'Language',
    reset: 'Reset',
    skip: 'Skip / Finish',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    customDuration: 'Custom Duration',
  },
  ar: {
    brand: 'سبيس',
    nav: {
      dashboard: 'التركيز',
      subjects: 'المواد',
      tasks: 'المهام',
      schedule: 'الجدول',
      sessions: 'الجلسات',
      goals: 'الأهداف',
      notes: 'الملاحظات',
      stats: 'الإحصائيات',
      settings: 'الإعدادات',
    },
    greetings: {
      morning: 'صباح الخير',
      afternoon: 'مساء الخير',
      evening: 'مساء النور',
    },
    studiedToday: 'دراسة اليوم',
    progress: 'التقدم',
    readyToFocus: 'جاهز للتركيز',
    focusing: 'جلسة تركيز نشطة',
    paused: 'الجلسة متوقفة مؤقتاً',
    onBreak: 'وقت الاستراحة',
    ambientSounds: 'الأصوات المحيطة',
    soundMixer: 'مازج الأصوات',
    off: 'إيقاف',
    sounds: {
      rain: 'مطر',
      wind: 'رياح',
      thunderstorm: 'عاصفة',
      forest: 'غابة',
      ocean: 'محيط',
      'white-noise': 'ضوضاء',
    },
    masterVolume: 'مستوى الصوت العام',
    takeABreath: 'خذ نفساً',
    breathingGuide: 'تمرين التنفس',
    inhale: 'شهيق ببطء',
    hold: 'احبس النفس',
    exhale: 'زفير كامل',
    sessionGoals: 'أهداف الجلسة',
    noSessionGoals: 'لا توجد أهداف. أضف أهدافاً مصغّرة لجلسة التركيز أدناه.',
    addMiniGoal: 'أضف هدفاً مصغّراً...',
    distractionPad: 'مفكرة التشتيت',
    distractionPlaceholder: 'اكتب الأفكار المشتتة هنا...',
    convertToTask: 'تحويل إلى مهمة',
    clearPad: 'مسح',
    pomodoro: 'بومودورو',
    stopwatch: 'ساعة إيقاف',
    focusSessionLabel: 'جلسة تركيز',
    shortBreakLabel: 'استراحة قصيرة',
    longBreakLabel: 'استراحة طويلة',
    pomodoroOf: 'بومودورو',
    focusContext: 'سياق التركيز',
    noSubjectSelected: 'اختر مادة أو موضوعاً',
    selectSubject: 'اختر مادة',
    spent: 'مستغرق',
    today: 'اليوم',
    focusTime: 'وقت التركيز',
    streak: 'السلسلة',
    day: 'يوم',
    days: 'أيام',
    dailyStudyGoal: 'هدف الدراسة اليومي',
    dailyQuestionGoal: 'هدف الأسئلة اليومي',
    questionGoalAchieved: 'تم تحقيق هدف الأسئلة!',
    studyGoalAchieved: 'تم تحقيق هدف الدراسة اليومي!',
    subjectWiseProgress: 'تقدم المواد',
    noSubjectsYet: 'لا توجد مواد بعد. أضف أول مادة لتتبع تقدمك.',
    addSubject: 'إضافة مادة',
    recentSessions: 'الجلسات الأخيرة',
    noSessionsYet: 'لا توجد جلسات مسجلة بعد. ابدأ المؤقت أو أضف جلسة يدوياً.',
    logSession: 'تسجيل جلسة',
    save: 'حفظ',
    cancel: 'إلغاء',
    delete: 'حذف',
    edit: 'تعديل',
    add: 'إضافة',
    close: 'إغلاق',
    confirm: 'تأكيد',
    searchPlaceholder: 'ابحث في المهام، المواد، الملاحظات، الجلسات...',
    searchEmpty: 'لا توجد نتائج مطابقة.',
    notifications: 'الإشعارات',
    markAllRead: 'تعليم الكل كمقروء',
    noNotifications: 'لا توجد إشعارات بعد.',
    tasks: 'المهام',
    subjects: 'المواد',
    schedule: 'جدول الدراسة',
    sessions: 'جلسات الدراسة',
    goals: 'الأهداف',
    notes: 'الملاحظات',
    stats: 'إحصائيات الدراسة',
    settings: 'الإعدادات',
    emptyTasks: 'لا توجد مهام بعد. أنشئ مهمتك الأولى لتنظيم خطتك.',
    emptySchedules: 'لا توجد حصص مجدولة بعد. خطط جدولك الأسبوعي.',
    emptyGoals: 'لا توجد أهداف مخصصة بعد. حدد أهدافاً يومية أو أسبوعية.',
    emptyNotes: 'لا توجد ملاحظات بعد. دوّن الملخصات والقوانين.',
    emptyStats: 'لا يوجد نشاط مسجل بعد. أكمل أو سجّل جلسة لعرض الرسوم البيانية الحقيقية.',
    daily: 'يومي',
    weekly: 'أسبوعي',
    monthly: 'شهري',
    offlineReady: 'تخزين محلي يعمل دون إنترنت',
    installApp: 'تثبيت التطبيق',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    language: 'اللغة',
    reset: 'إعادة ضبط',
    skip: 'تخطي / إنهاء',
    start: 'بدء',
    pause: 'إيقاف مؤقت',
    resume: 'استئناف',
    customDuration: 'مدة مخصصة',
  },
};

export function getGreetingKey(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}
