import { toArabicIndicDigits } from "../lib/digits";
import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { appConfig, applyVenueBranding } from "../config/appConfig";

export type Language = "en" | "ar";

export function getSavedLanguage(): Language | null {
  const saved = localStorage.getItem("language");
  return saved === "en" || saved === "ar" ? saved : null;
}

export function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

export const translations = {
  en: {
    // Navbar & Sidebar
    appName: "",
    appSub: appConfig.appSubtitle,
    jobs: "Dashboard",
    archiveTable: "Sessions History",
    profits: "Financials",
    adminMode: "Admin & Staff",
    profile: "Profile Settings",
    addPhoneType: "Add Device Type",
    maintenanceNav: "Equipment Maintenance",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    logout: "Logout",
    toggleSidebar: "Toggle Sidebar",
    switchLanguage: "العربية",

    // Login Page
    welcomeBack: "Welcome Back",
    createAccountTitle: "Create Account",
    signInDesc: "Sign in to your account to continue",
    createAccountDesc: "Create a new account to get started",
    fullNameLabel: "Full Name",
    fullNamePlaceholder: "Enter your full name",
    loginLabel: "Username or email",
    emailLabel: "Email Address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "••••••••",
    signInBtn: "Sign In",
    createAccountBtn: "Create Account",
    dontHaveAccount: "Don't have an account?",
    alreadyHaveAccount: "Already have an account?",
    signUpLink: "Sign up",
    signInLink: "Sign in",
    loginSuccess: "Login successful! Redirecting...",
    accountCreatedSuccess: "Account created! Redirecting to login...",
    footerCopyright: "",

    // Search & Filter
    searchPlaceholder: "Search customer, station, employee...",
    searchAnyField: "Search in all fields",
    advancedSearch: "Advanced Search (Dates)",
    dateInFrom: "From Start Time",
    dateInTo: "To Start Time",
    dateOutFrom: "From End Time",
    dateOutTo: "To End Time",
    resetAllFilters: "Reset Filters",
    todayIn: "Started Today",
    todayOut: "Ended Today",
    thisMonthIn: "This Month",
    underMaintenance: "Active Sessions",
    addJob: "Start New Session",
    printReport: "Print Receipt / Report",
    showingRecords: "Showing",
    records: "sessions",

    // Table Columns
    colId: "ID",
    colDateIn: "Start Time",
    colCustomerName: "Customer Name",
    colCustomerPhone: "Customer Phone",
    colDeviceType: "Station / Room",
    colVendor: "Device Model (PS5/PS4/PC)",
    colModel: "Booked Hours",
    colIssue: "Snacks & Drinks / Notes",
    colCost: "Total Price",
    colTechnician: "Staff Employee (Shift)",
    colDateOut: "End Time",
    colNotes: "Status & Extra Delay",
    colActions: "Actions",

    // Actions & Buttons
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    checkout: "End Session & Checkout",
    copy: "Copy",
    copied: "Copied!",

    // Home & General Headers
    homeTitle: "Active Stations Overview",
    homeSub: "Real-time lounge management, active timers, and live capacity tracking",
    todaysRevenue: "Today's Revenue",
    activeSessionsCard: "Active Sessions",
    completedTodayCard: "Completed Today",
    currentCapacityCard: "Current Capacity",
    live: "Live",
    inProgress: "In-Progress",
    checkedOut: "Checked Out",
    occupancy: "Occupancy",
    activeCount: "active",
    sessionsCount: "sessions",
    activeGamingSessions: "Active Gaming Sessions",
    activeSessionsSub: "Live countdown timers with 5-minute alerts & delay fee tracking",
    activeBadgeText: "Active",
    allStationsTab: "All Stations",
    activeSessionBadge: "Active Session",
    warning5MinsBadge: " 5 MINS REMAINING!",
    overtimeBadge: " OVERTIME / DELAYED",
    cardCustomerLabel: "Customer:",
    cardShiftStaffLabel: "Shift Staff:",
    timeRemainingLabel: "Time Remaining",
    overdueDelayLabel: "Overdue Delay Time",
    addSnacksBtn: "Add Drinks / Snacks",
    noActiveStations: "No active stations in this category.",
    startNewSessionPrompt: "Click '+ Start New Session' to register a session.",

    // Search Page Header
    searchTitle: "Sessions History",
    searchSub: "Search, filter by date or column, view session details, and generate printable reports",

    // Maintenance Page
    maintTitle: "Equipment Maintenance & Repairs",
    maintSub: "Track broken controllers, console hardware repairs & device maintenance costs",
    logMaint: "Log Device Maintenance",
    editMaintLog: "Edit Maintenance Log",
    maintModalDesc: "Devices marked 'Under Maintenance' will be blocked from starting new sessions.",
    devicesDown: "Devices Currently Down",
    outOfService: "Out of Service",
    totalExpenses: "Total Repair Expenses",
    profitDeducted: "Profit Deducted",
    fixedRestored: "Fixed / Restored",
    ready: "Ready",
    searchMaintPlaceholder: "Search station or repair details...",
    filterAll: "All",
    filterDown: "Down",
    filterFixed: "Fixed",
    colStationDevice: "Station / Device",
    colStatus: "Status",
    colRepairIssue: "Repair Issue / Notes",
    currencyUnit: "EGP",
    colCostEgp: "Cost (EGP)",
    colLoggedDate: "Logged Date",
    downForMaint: "Down for Maintenance",
    fixedReady: "Fixed / Ready",
    loadingMaintLogs: "Loading maintenance logs...",
    noMaintLogs: "No maintenance records found.",

    // Dialogs
    deviceCheckIn: " Start Gaming Session",
    deviceCheckInDesc: "Enter customer details, select station and booked hours.",
    checkOutDetails: " End Session & Detailed Receipt",
    checkOutDetailsDesc: "Review total gaming hours, snacks ordered, delay penalties, and total bill.",
    editRecord: " Edit Session Details",
    editRecordDesc: "Update hours, assigned station, snacks or notes",
    addVendor: " Add Device / Station Model",
    addVendorDesc: "Manage Playstation, PC, and Gaming Room models",
    deleteConfirmTitle: "Confirm Delete Session",
    deleteConfirmDesc: "Are you sure you want to delete this gaming session record?",

    // Profits Page
    profitsTitle: "Profits & Coffee Net Financials",
    profitsSub: "Track 24-hour cycle revenue, employee sales contributions, and archived snapshots",
    byDateOut: "By Date Out",
    byDateIn: "By Date In",
    monthLabel: "Month",
    todaysNetProfit: "Today's Net Profit",
    monthNetProfit: "Total Month Net Profit",
    allTimeNetProfit: "All-Time Net Profit",
    overall: "Overall",
    grossRevenue: "Gross Revenue",
    equipmentRepairs: "Equipment Repairs",
    completedSessionsCount: "Completed Sessions",
    totalLoggedSessions: "Total Logged Sessions",
    dailyProfitHistory: "Daily Profit History",
    preservedProfitRecords: "Preserved profit records for each day of the selected month",
    activeDays: "active days",
    loadingProfitHistory: "Loading profit history...",
    noProfitRecordsMonth: "No profit records found for this month.",
    todayTag: "Today",
    staffSalesContributions: "Staff Sales Contributions",
    employeeRevenueBreakdown: "Revenue breakdown generated per employee shift",
    techProfitTitle: "Technician Profit",
    revenueContribPerTech: "Revenue contribution per technician",
    noTechDataMonth: "No technician data for this month.",
    ofMonthTotal: "of month total",
    viewReceipt: "Receipt",
    todayProfit: "24h Current Cycle Profit",
    monthlyProfit: "Monthly Total Profit",
    allTimeProfit: "All-Time Historical Revenue",
    resetDailyProfit: "24h Shift Reset & Archive",
    profitHistory: "24-Hour Archived Cycle Summaries",
    resetConfirmTitle: "Confirm 24-Hour Cycle Reset",
    resetConfirmDesc: "This will archive current 24h revenue into historical records and reset the active daily counter.",

    // Admin Page
    adminTitle: "Admin & Employee Performance",
    adminSub: "Track employee shift performance, active staff sales leaderboard, and control permissions",
    addNewUser: "Add Employee Account",
    registeredUsers: "System Staff & Employees",
    userName: "Employee Name",
    emailAddress: "Email Address",
    role: "Role",
    createdAt: "Joined Date",
    adminRole: "Admin",
    userRole: "Staff / Employee",
    editUser: "Edit Employee",
    makeAdmin: "Make Admin",
    makeUser: "Remove Admin",
    confirmDeleteUser: "Confirm Delete Employee Account",
    resetDatabaseTitle: "Database Factory Reset & Wipe",
    resetDatabaseSub: "Purge all session logs, beverage orders, financial daily resets, and maintenance records while preserving admin accounts.",
    wipeDatabaseBtn: "Wipe & Reset Entire Database",
    confirmResetDbTitle: " Danger Zone: Confirm Database Reset",
    confirmResetDbDesc: "This action will permanently delete all session history, snacks orders, repair logs, and non-admin staff accounts. This action CANNOT be undone.",
    enterTechPassword: "Enter Admin / Tech Password to authorize wipe:",
    wipeAllDataBtn: "Wipe All Data Permanently",

    // Profile Page
    profileTitle: "Profile Configuration",
    profileSub: "Manage your personal details, profile avatar color, and account password",
    accountSettings: "Account Settings & App Preferences",
    fullName: "Full Name",
    saveChanges: "Save Changes",
    appPreferences: "App Preferences",
    currency: "Currency",
    language: "Language",
    english: "English",
    arabic: "العربية (Arabic)",
    avatarColor: "Profile Avatar Color",
    avatarColorSub: "Select a theme color for your profile icon in the sidebar and top navbar",
    changePassword: "Change Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    passwordLeaveBlank: "Leave blank if you don't wish to change your password",
    administrator: "Administrator",
  },
  ar: {
    // Navbar & Sidebar
    appName: "",
    appSub: appConfig.appSubtitleAr || appConfig.appSubtitle,
    jobs: "لوحة التحكم",
    archiveTable: "سجل الجلسات",
    profits: "الحسابات والأرباح",
    adminMode: "الموظفين والإدارة",
    profile: "إعدادات الحساب",
    addPhoneType: "إضافة فئة جهاز",
    maintenanceNav: "صيانة الأعطال",
    lightMode: "الوضع الفاتح",
    darkMode: "الوضع الداكن",
    logout: "تسجيل الخروج",
    toggleSidebar: "تبديل القائمة",
    switchLanguage: "English",

    // Login Page
    welcomeBack: "مرحباً بعودتك",
    createAccountTitle: "إنشاء حساب جديد",
    signInDesc: "قم بتسجيل الدخول لمتابعة إدارة الصالة",
    createAccountDesc: "أدخل بياناتك لإنشاء حساب جديد في النظام",
    fullNameLabel: "الاسم بالكامل",
    fullNamePlaceholder: "أدخل اسمك بالكامل",
    loginLabel: "اسم المستخدم أو البريد الإلكتروني",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "name@example.com",
    passwordLabel: "كلمة المرور",
    passwordPlaceholder: "••••••••",
    signInBtn: "تسجيل الدخول",
    createAccountBtn: "إنشاء الحساب",
    dontHaveAccount: "ليس لديك حساب؟",
    alreadyHaveAccount: "لديك حساب بالفعل؟",
    signUpLink: "إنشاء حساب",
    signInLink: "تسجيل الدخول",
    loginSuccess: "تم تسجيل الدخول بنجاح! جاري التوجيه...",
    accountCreatedSuccess: "تم إنشاء الحساب بنجاح! جاري التوجيه لتسجيل الدخول...",
    footerCopyright: "",

    // Search & Filter
    searchPlaceholder: "بحث باسم العميل، الجهاز، الموظف...",
    searchAnyField: "البحث في جميع البيانات",
    advancedSearch: "البحث المتقدم والتواريخ",
    dateInFrom: "من تاريخ البدء",
    dateInTo: "إلى تاريخ البدء",
    dateOutFrom: "من تاريخ الانتهاء",
    dateOutTo: "إلى تاريخ الانتهاء",
    resetAllFilters: "إعادة ضبط التصفية",
    todayIn: "بدأت اليوم",
    todayOut: "انتهت اليوم",
    thisMonthIn: "جلسات الشهر",
    underMaintenance: "الجلسات النشطة حالياً",
    addJob: "بدء جلسة جديدة",
    printReport: "طباعة التقرير / الفاتورة",
    showingRecords: "عرض",
    records: "جلسات",

    // Table Columns
    colId: "#",
    colDateIn: "وقت البدء",
    colCustomerName: "اسم العميل / اللاعب",
    colCustomerPhone: "رقم الهاتف",
    colDeviceType: "فئة الجهاز / الغرفة",
    colVendor: "اسم الجهاز / الغرفة",
    colModel: "عدد الساعات",
    colIssue: "الملاحظات والمشروبات",
    colCost: "المبلغ الإجمالي",
    colTechnician: "الموظف المسؤول",
    colDateOut: "وقت الانتهاء",
    colNotes: "ملاحظات المغادرة والطلبات المتبقية",
    colActions: "الإجراءات",

    // Actions & Buttons
    save: "حفظ البيانات",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    checkout: "إنهاء الجلسة والحساب",
    copy: "نسخ",
    copied: "تم النسخ!",

    // Home & General Headers
    homeTitle: "الأجهزة والجلسات النشطة",
    homeSub: "متابعة الأجهزة النشطة في الصالة، المؤقت المباشر، ونسبة الإشغال",
    todaysRevenue: "أرباح اليوم",
    activeSessionsCard: "الجلسات النشطة",
    completedTodayCard: "جلسات مكتملة اليوم",
    currentCapacityCard: "نسبة الإشغال الحالية",
    live: "مباشر",
    inProgress: "قيد اللعب",
    checkedOut: "منتهية",
    occupancy: "الإشغال",
    activeCount: "نشط",
    sessionsCount: "جلسة",
    activeGamingSessions: "جلسات اللعب النشطة حالياً",
    activeSessionsSub: "عداد تنازلي مباشر مع تنبيه ٥ دقائق وتتبع رسوم التأخير الإضافية",
    activeBadgeText: "نشط",
    allStationsTab: "جميع الأجهزة",
    activeSessionBadge: "جلسة نشطة",
    warning5MinsBadge: " متبقي ٥ دقائق فقط!",
    overtimeBadge: " تجاوز الوقت المحدد",
    cardCustomerLabel: "العميل / اللاعب:",
    cardShiftStaffLabel: "الموظف المسؤول:",
    timeRemainingLabel: "الوقت المتبقي للجلسة",
    overdueDelayLabel: "وقت التأخير الإضافي",
    addSnacksBtn: "إضافة مشروبات ومأكولات",
    noActiveStations: "لا توجد أجهزة نشطة حالياً في هذه الفئة.",
    startNewSessionPrompt: "اضغط على '+ بدء جلسة جديدة' لتسجيل جهاز.",

    // Search Page Header
    searchTitle: "سجل الجلسات والأرشيف",
    searchSub: "البحث، التصفية بالتواريخ، عرض تفاصيل الجلسات وطباعة التقارير",

    // Maintenance Page
    maintTitle: "صيانة الأجهزة والأعطال",
    maintSub: "متابعة صيانة الذراعات، الأجهزة المعطلة وتكاليف الإصلاح (تُخصم من صافي الأرباح)",
    logMaint: "تسجيل صيانة جديدة",
    editMaintLog: "تعديل سجل الصيانة",
    maintModalDesc: "الأجهزة المسجلة 'تحت الصيانة' سيتم حظر بدء جلسات جديدة عليها تلقائياً.",
    devicesDown: "أجهزة معطلة حالياً",
    outOfService: "خارج الخدمة",
    totalExpenses: "إجمالي مصاريف الصيانة",
    profitDeducted: "مخصوم من الأرباح",
    fixedRestored: "تم الإصلاح / جاهز",
    ready: "جاهز",
    searchMaintPlaceholder: "بحث عن جهاز أو تفاصيل الصيانة...",
    filterAll: "الكل",
    filterDown: "معطل",
    filterFixed: "تم الإصلاح",
    colStationDevice: "الجهاز / الغرفة",
    colStatus: "الحالة",
    colRepairIssue: "سبب العطل / الملاحظات",
    currencyUnit: "ج.م",
    colCostEgp: "التكلفة (ج.م)",
    colLoggedDate: "تاريخ التسجيل",
    downForMaint: "تحت الصيانة والمعاينة",
    fixedReady: "تم الإصلاح وجاهز للعب",
    loadingMaintLogs: "جاري تحميل سجلات الصيانة...",
    noMaintLogs: "لا توجد سجلات صيانة حالياً.",

    // Dialogs
    deviceCheckIn: " بدء جلسة ألعاب جديدة",
    deviceCheckInDesc: "اختر الجهاز والموظف وساعات اللعب المحجوزة.",
    checkOutDetails: " إنهاء الجلسة والحساب النهائي",
    checkOutDetailsDesc: "مراجعة ساعات اللعب والطلب، تسجيل الملاحظات وتحديد وقت الانتهاء.",
    editRecord: " تعديل تفاصيل الجلسة",
    editRecordDesc: "تعديل وقت البدء والانتهاء، اسم العميل، والملاحظات",
    addVendor: " إضافة جهاز / غرفة جديدة",
    addVendorDesc: "إدارة غرف الفي أي بي وأجهزة البلايستيشن والكمبيوتر",
    deleteConfirmTitle: "تأكيد حذف الجلسة",
    deleteConfirmDesc: "هل أنت متأكد من حذف هذه الجلسة من السجل؟",

    // Profits Page
    profitsTitle: "الحسابات والأرباح",
    profitsSub: "متابعة أرباح الـ 24 ساعة، مبيعات الموظفين والشفتات، والسجلات المؤرشفة",
    byDateOut: "بحسب تاريخ الانتهاء",
    byDateIn: "بحسب تاريخ البدء",
    monthLabel: "الشهر",
    todaysNetProfit: "صافي أرباح اليوم",
    monthNetProfit: "صافي أرباح الشهر الحالي",
    allTimeNetProfit: "صافي الأرباح الإجمالي",
    overall: "إجمالي",
    grossRevenue: "الإيرادات الكلية:",
    equipmentRepairs: "صيانة وتصليح أجهزة:",
    completedSessionsCount: "الجلسات المكتملة:",
    totalLoggedSessions: "إجمالي الجلسات المسجلة:",
    dailyProfitHistory: "سجل الأرباح اليومي",
    preservedProfitRecords: "سجل أرباح كل يوم تفصيلياً خلال الشهر المSelected",
    activeDays: "أيام عمل نشطة",
    loadingProfitHistory: "جاري تحميل سجل الأرباح...",
    noProfitRecordsMonth: "لا توجد سجلات أرباح لهذا الشهر.",
    todayTag: "اليوم",
    staffSalesContributions: "مبيعات الموظفين والشفتات",
    employeeRevenueBreakdown: "إحصائيات الإيرادات والمبيعات المحققة لكل موظف",
    techProfitTitle: "أرباح ومبيعات الموظفين",
    revenueContribPerTech: "إيراد مبيعات كل موظف مسجل",
    noTechDataMonth: "لا توجد بيانات موظفين لهذا الشهر.",
    ofMonthTotal: "من إجمالي أرباح الشهر",
    viewReceipt: "الفاتورة",
    todayProfit: "أرباح الشفت الحالي (24 ساعة)",
    monthlyProfit: "إجمالي أرباح الشهر",
    allTimeProfit: "إجمالي الأرباح الكلي",
    resetDailyProfit: "تصفير وأرشفة أرباح 24 ساعة",
    profitHistory: "سجل الدورات المؤرشفة",
    resetConfirmTitle: "تأكيد تصفير الدورة المالية",
    resetConfirmDesc: "سيتم نقل الأرباح الحالية إلى الأرشيف وتصفير العداد للـ 24 ساعة القادمة.",

    // Admin Page
    adminTitle: "الموظفين وتقييم الأداء",
    adminSub: "متابعة أداء الموظفين في الشفت ومبيعات كل موظف وصلاحيات النظام",
    addNewUser: "إضافة حساب موظف جديد",
    registeredUsers: "قائمة الموظفين والكاشير",
    userName: "اسم الموظف",
    emailAddress: "البريد الإلكتروني",
    role: "الصلاحية",
    createdAt: "تاريخ الإنشاء",
    adminRole: "مسؤول نظام",
    userRole: "موظف / كاشير",
    editUser: "تعديل الموظف",
    makeAdmin: "منح صلاحية أدمن",
    makeUser: "إلغاء صلاحية أدمن",
    confirmDeleteUser: "تأكيد حذف حساب الموظف",
    resetDatabaseTitle: "تصفير وإعادة ضبط قاعدة البيانات",
    resetDatabaseSub: "مسح كافة الجلسات والطلبات وسجلات الصيانة والحسابات اليومية مع الإبقاء على حسابات الآدمن فقط.",
    wipeDatabaseBtn: "تصفير ومسح قاعدة البيانات بالكامل",
    confirmResetDbTitle: " منطقة الخطر: تأكيد تصفير قاعدة البيانات",
    confirmResetDbDesc: "هذا الإجراء سيقوم بمسح كافة سجلات الجلسات والمشروبات والمصاريف والموظفين غير الأدمن نهائياً ولا يمكن التراجع عنه.",
    enterTechPassword: "أدخل كلمة مرور الأدمن / الفني للتأكيد:",
    wipeAllDataBtn: "تصفير ومسح كافة البيانات نهائياً",

    // Profile Page
    profileTitle: "إعدادات الحساب",
    profileSub: "تخصيص بياناتك الشخصية، لغة النظام، ولون الحساب",
    accountSettings: "إعدادات الحساب والتطبيقات",
    fullName: "الاسم بالكامل",
    saveChanges: "حفظ التغييرات",
    appPreferences: "تفضيلات النظام",
    currency: "العملة",
    language: "اللغة",
    english: "English",
    arabic: "العربية",
    avatarColor: "لون أيقونة الحساب",
    avatarColorSub: "اختر اللون المفضل لأيقونة حسابك في الشريط الجانبي والعلوي",
    changePassword: "تغيير كلمة المرور",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور",
    passwordLeaveBlank: "اتركه فارغاً إذا كنت لا تريد تغيير كلمة المرور",
    administrator: "مسؤول النظام",
  },
};

export type TranslationKey = keyof typeof translations.en;

const wholeNumbers = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

interface LanguageContextType {
  formatWholeNumber: (value: number) => string;
  language: Language;
  updateAppNames: (names: { nameEn: string; nameAr: string }) => void;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  isRtl: boolean;
  useHindiDigits: boolean;
  setUseHindiDigits: (enabled: boolean) => void;
  formatDigits: (value: string | number) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [names, setNames] = useState(() => ({
    nameEn: appConfig.appName, nameAr: appConfig.appNameAr || appConfig.appName,
  }));
  const updateAppNames: LanguageContextType["updateAppNames"] = (next) => {
    applyVenueBranding({ ...next, logoUrl: appConfig.logoUrl });
    setNames(next);
  };
  const [language, setLanguageState] = useState<Language>(() => getSavedLanguage() ?? "en");

  const [useHindiDigits, setUseHindiDigits] = useState(
    () => localStorage.getItem("useHindiDigits") === "true"
  );
  const formatDigits = useCallback((value: string | number) => {
    const text = String(value);
    return language === "ar" && useHindiDigits ? toArabicIndicDigits(text) : text;
  }, [language, useHindiDigits]);

  const formatWholeNumber = useCallback(
    (value: number) => formatDigits(wholeNumbers.format(value)),
    [formatDigits]
  );

  useEffect(() => {
    localStorage.setItem("useHindiDigits", String(useHindiDigits));
  }, [useHindiDigits]);

  useEffect(() => {
    localStorage.setItem("language", language);
    applyDocumentLanguage(language);
    document.title = language === "ar" ? names.nameAr : names.nameEn;
  }, [language, names]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === "en" ? "ar" : "en"));
  };

  const t = (key: TranslationKey): string => {
    if (key === "appName") return language === "ar" ? names.nameAr : names.nameEn;
    if (key === "footerCopyright") return language === "ar" ? appConfig.copyrightTextAr || appConfig.copyrightText : appConfig.copyrightText;
    return formatDigits(translations[language][key] || translations.en[key] || key);
  };

  const isRtl = language === "ar";

  return (
    <LanguageContext.Provider value={{ language, updateAppNames, setLanguage, toggleLanguage, t, isRtl, useHindiDigits, setUseHindiDigits, formatDigits, formatWholeNumber }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
