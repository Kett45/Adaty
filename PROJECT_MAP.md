# خريطة مشروع عاداتي (PROJECT_MAP.md)

هذا الملف يوثق كل شاشات ومكونات المشروع وحالتها (✅ مكتملة ومفحوصة على مقاس 360×640 / ❌ في انتظار مرحلتها):

## 1. الأساس، قاعدة البيانات، ونظام التصميم والشعلة (Phases 1 & 9)
- ✅ قاعدة البيانات المحلية (18 جدول مع الفهارس الزمنية): `/src/data/models.ts` و `/src/data/db.ts`
- ✅ محرك التاريخ، الوقت، الأرقام، وترتيب الأسبوع (يبدأ بالسبت مع تمييز الجمعة): `/src/core/dateUtils.ts`
- ✅ ملفات اللغتين (العربية RTL والألمانية LTR): `/src/resources/strings.ts`
- ✅ نظام الحركة والفيزياء (Full / Lite / Off + احترام تقليل الحركة): `/src/core/animationSystem.ts`
- ✅ نظام الشعلة، المستويات الـ 5، الجمرة، دروع التجميد والذوبان، وشخصية "شعلول" برسومات Nano Banana: `/src/feature/streak/streakSystem.ts` و `/src/feature/streak/FlameMascotComponents.tsx` و `/public/assets/streak/*` (Phase 9 ✅)
- ✅ نظام التصميم الموحد على مقاس 360×640 (الأزرار 48dp، الكروت، المفاتيح، الهيدر): `/src/core/DesignSystem.tsx`
- ✅ الشريط العلوي الثابت (تاريخ اليوم، الساعة الحية، نسبة اليوم): `/src/core/FixedTopBar.tsx`
- ✅ الشريط السفلي الثابت (الرئيسية، الشهر، الأهداف، المزيد + المايك والكاميرا السريعة): `/src/core/BottomNavBar.tsx`
- ✅ نظام التثبيت المباشر على الموبايل بدون كمبيوتر (PWA): `/src/core/usePWAInstall.ts` و `/src/core/PWAInstallBanner.tsx`

## 2. خريطة الشاشات المنفصلة (33 شاشة في ملفات مستقلة - Screen Map)
1. ✅ شاشة الترحيب والبداية (`welcome`): `/src/feature/welcome/WelcomeScreen.tsx` (Phase 1 ✅ + شخصية شعلول المتحركة Phase 9 ✅)
2. ✅ الشاشة الرئيسية (`home`): `/src/feature/home/HomeScreen.tsx` و `/src/feature/home/DayScoreCard.tsx` (Phase 1 الأساس ✅ + Phase 2 العادات ✅ + Phase 3 أهداف وملاحظات اليوم ✅ + Phase 9 الشعلة ودروع التجميد وشعلول وطابور الاحتفالات ✅)
3. ✅ شاشة الشهر (`month`): `/src/feature/calendar/MonthScreen.tsx` (Phase 4 ✅ + شريط شعلة الشهر ودروع التجميد Phase 9 ✅)
4. ✅ شاشة الأسبوع (`week`): `/src/feature/calendar/WeekScreen.tsx` (Phase 4 ✅)
5. ✅ شاشة اليوم وملفاته وشريط اليوم (`day`): `/src/feature/calendar/DayScreen.tsx` و `/src/feature/calendar/DayTimelineCard.tsx` (Phase 4 ✅ + شريط اليوم وساعات النوم ودمج الصوت والصور Phase 8 ✅ + الشعلة وشعلول Phase 9 ✅)
6. ✅ إدارة العادات (`habits-manager`): `/src/feature/habits/HabitsManagerScreen.tsx` (Phase 2 ✅)
7. ✅ محرر العادة (`habit-editor`): `/src/feature/habits/HabitEditorScreen.tsx` و `/src/feature/habits/NumberChooserModal.tsx` (Phase 2 ✅)
8. ✅ قائمة الأهداف (`goals-list`): `/src/feature/goals/GoalsListScreen.tsx` (Phase 3 ✅ + شخصية شعلول في الحالة الفارغة Phase 9 ✅)
9. ✅ محرر الهدف وخطواته (`goal-editor`): `/src/feature/goals/GoalEditorScreen.tsx` و `/src/feature/goals/KeepChecklistComponents.tsx` (Phase 3 ✅)
10. ✅ قائمة الملاحظات (`notes-list`): `/src/feature/notes/NotesListScreen.tsx` (Phase 3 ✅ + شخصية شعلول في الحالة الفارغة Phase 9 ✅)
11. ✅ محرر الملاحظة (`note-editor`): `/src/feature/notes/NoteEditorScreen.tsx` (Phase 3 ✅)
12. ✅ شاشة المزيد (`more`): `/src/feature/more/MoreScreen.tsx` (Phase 1 ✅)
13. ✅ مركز الساعة بالتبويبات الأربعة (`clock-hub`): `/src/feature/clock/ClockHubScreen.tsx` و `/src/feature/clock/ClockTabsViews.tsx` (تبويب المنبه Phase 5 ✅ + الساعة العالمية والستوب واتش والمؤقت Phase 6 ✅)
14. ✅ محرر المنبه (`alarm-editor`): `/src/feature/clock/AlarmEditorScreen.tsx` (Phase 5 ✅ + تخصيص الصوت والخلفية Phase 6 ✅)
15. ✅ اختيار وتسجيل النغمة (`sound-picker`): `/src/feature/clock/SoundPickerScreen.tsx` (Phase 6 ✅)
16. ✅ اختيار خلفية المنبه (`background-picker`): `/src/feature/clock/BackgroundPickerScreen.tsx` (Phase 6 ✅)
17. ✅ شاشة رنين المنبه والمؤقت (`alarm-ringing`): `/src/feature/clock/AlarmRingingScreen.tsx` (Phase 5 ✅ + تخصيص الصور والنغمات وحلقة الغفوة Phase 6 ✅)
18. ✅ البحث عن مدينة للساعة العالمية (`city-search`): `/src/feature/clock/CitySearchScreen.tsx` (Phase 6 ✅)
19. ✅ عارض الصور (`photo-viewer`): `/src/feature/media/PhotoViewerScreen.tsx` (Phase 8 ✅)
20. ✅ مشغل الصوت (`audio-player`): `/src/feature/media/AudioPlayerScreen.tsx` (Phase 8 ✅)
21. ✅ عارض الملفات (`file-opener`): `/src/feature/media/FileOpenerScreen.tsx` (Phase 4 ✅)
22. ✅ الكاميرا السريعة (`quick-camera`): `/src/feature/media/QuickCameraScreen.tsx` (Phase 8 ✅)
23. ✅ مسجل الصوت الفوري (`voice-recording`): `/src/feature/media/VoiceRecordingScreen.tsx` (Phase 8 ✅)
24. ✅ الإحصائيات الشهرية (`stats`): `/src/feature/stats/StatsScreen.tsx` و `/src/feature/stats/statsEngine.ts` (Phase 10 ✅)
25. ✅ ملخص الشهر ومشاركة الصورة (`month-in-review`): `/src/feature/stats/MonthInReviewScreen.tsx` (Phase 10 ✅)
26. ✅ تصدير البيانات المرن (`export`): `/src/feature/export/ExportScreen.tsx` و `/src/feature/export/exportEngine.ts` و `/src/feature/export/zipBuilder.ts` (Phase 10 ✅)
27. ✅ سجل التصديرات (`export-history`): `/src/feature/export/ExportHistoryScreen.tsx` (Phase 10 ✅)
28. ✅ النسخ الاحتياطي والاستعادة (`backup-restore`): `/src/feature/export/BackupRestoreScreen.tsx` (Phase 10 ✅)
29. ✅ الإعدادات العامة وفروعها الـ 7 (`settings` + 7 sub-screens): `/src/feature/settings/*` (Phase 1 ✅ + تخصيص ساعات النوم لكل يوم وإعدادات الكاميرا والاختصارات Phase 8 ✅ + محرك التذكيرات الذكية وملخص المساء Phase 10 ✅)
30. ✅ شاشة إرسال رأي أو اقتراح (`feedback`): `/src/feature/feedback/FeedbackScreen.tsx` (Phase 1 ✅)
31. ✅ شاشة آرائي السابقة وتصديرها للذكاء الاصطناعي (`my-feedback`): `/src/feature/feedback/MyFeedbackScreen.tsx` (Phase 1 ✅)
32. ✅ شاشة استقبال المشاركة (`share-intake`): `/src/feature/share/ShareIntakeScreen.tsx` (Phase 4 ✅)
33. ✅ شاشة معرض الويدجتس الـ 5 (`widgets-gallery`): `/src/feature/widgets/WidgetsGalleryScreen.tsx` و `/src/feature/widgets/WidgetCards.tsx` و `/src/feature/widgets/widgetStorage.ts` (Phase 7 ✅ + صورة الشعلة الساكنة من Nano Banana Phase 9 ✅)
