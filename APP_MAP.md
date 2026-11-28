# خريطة التطبيق (APP_MAP.md)

## وصف التطبيق
**عاداتي (Adaty)**: تطبيق متكامل لتتبع العادات الشهرية (مقياس الورقة 2–18)، الأهداف والملاحظات بأسلوب Google Keep، تطبيق ساعة ومنبهات كامل بأسلوب Samsung Clock، تسجيلات صوتية بأسلوب تيليجرام، كاميرا سريعة، شريط يوم وساعات نوم، نظام الشعلة وشخصية "شعلول"، إحصائيات وملخص شهر كقصة، وتصدير ZIP ونسخ احتياطي كامل بدون إنترنت.

## الشاشات والملفات الأساسية (33 شاشة)
- `WelcomeScreen`: `/src/feature/welcome/WelcomeScreen.tsx`
- `HomeScreen` و `DayScoreCard`: `/src/feature/home/HomeScreen.tsx`
- `MonthScreen`, `WeekScreen`, `DayScreen`, `DayTimelineCard`: `/src/feature/calendar/*`
- `HabitsManagerScreen`, `HabitEditorScreen`: `/src/feature/habits/*`
- `GoalsListScreen`, `GoalEditorScreen`: `/src/feature/goals/*`
- `NotesListScreen`, `NoteEditorScreen`: `/src/feature/notes/*`
- `ClockHubScreen`, `AlarmEditorScreen`, `SoundPickerScreen`, `BackgroundPickerScreen`, `AlarmRingingScreen`, `CitySearchScreen`: `/src/feature/clock/*`
- `QuickCameraScreen`, `VoiceRecordingScreen`, `PhotoViewerScreen`, `AudioPlayerScreen`, `FileOpenerScreen`: `/src/feature/media/*`
- `WidgetsGalleryScreen`: `/src/feature/widgets/*`
- `StreakSystem` و `FlameMascotComponents`: `/src/feature/streak/*`
- `StatsScreen`, `MonthInReviewScreen`: `/src/feature/stats/*`
- `ExportScreen`, `ExportHistoryScreen`, `BackupRestoreScreen`: `/src/feature/export/*`
- `SettingsScreen` + 7 شاشات فرعية (تتضمن `SettingsRemindersScreen`): `/src/feature/settings/*`
- `FeedbackScreen`, `MyFeedbackScreen`: `/src/feature/feedback/*`
- `ShareIntakeScreen`: `/src/feature/share/ShareIntakeScreen.tsx`

## الحالة وقاعدة البيانات والبيلد
- إدارة الحالة والتنقل: `/src/core/AppContext.tsx` (18 جدول محلي في `/src/data/db.ts`).
- إعدادات البيلد والـ APK على جيت هاب: `/capacitor.config.json` و `/.github/workflows/build-apk.yml`.
