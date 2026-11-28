<prd version="7.4" name="عاداتي (Adaty)">

<progress_tracker>
The builder keeps this list and every ❌ inside the phases up to date IN THIS FILE: flip ❌ to ✅ only after testing the item on the phone. Never delete items. If something is blocked, mark it ⚠️ with a one-line reason in simple words.
- ✅ Phase 1: الأساس والتصميم (Foundation and design system)
- ✅ Phase 2: العادات والشاشة الرئيسية (Habits and Home screen)
- ✅ Phase 3: الأهداف والملاحظات (Goals, steps and Notes)
- ✅ Phase 4: الشهر والأسبوع واليوم (Month, Week, Day screens and notes)
- ✅ Phase 5: محرك المنبهات + تبويب المنبه (Alarm engine and Alarm tab)
- ✅ Phase 6: الصوت والصور والمؤقت والستوب واتش والساعة العالمية (Sounds, images, ringing screen, Timer, Stopwatch, World clock)
- ✅ Phase 7: الودجتس (Widgets)
- ✅ Phase 8: الصوت والكاميرا وشريط اليوم (Voice, quick camera and day timeline)
- ✅ Phase 9: الشعلة والشخصيات والحركة (Streak flame, characters, animation polish)
- ✅ Phase 10: التحليل والتصدير واللمسات الأخيرة (Stats, export, final polish)
</progress_tracker>

<phase_routine>
The user controls the order with short commands, for example: "ابدأ بالمرحلة 3", "كمّل المرحلة 4", "اشتغل من 5 لحد 7". Rules:
- Work ONLY on the phases he names. Never start a phase he did not name. If he says "continue", go to the next phase in order.
- If he names several phases (like 5 to 7), do them one after another: for each phase do the routine below, give a SHORT report, and continue to the next phase without waiting, unless something failed (then stop and tell him).
- If he names one phase, wait for his OK after it.
- Routine for EVERY phase:
  Before: (1) quickly test the main things from earlier phases and fix anything broken first; (2) write a short plan in simple words: what you will build, technology per need and why (one line each), and the branches you found, including ones he did not mention.
  After: (1) run the weak-animation review if the phase has animations and improve anything weak; (2) update the ❌/✅ markers in this file, PROJECT_MAP.md and DECISIONS.md; save a checkpoint; (3) report in plain words with ✅/❌ for every item and every done_when; (4) give numbered steps to install and test on his phone using the real AI Studio route that works without a computer (see ai_studio_constraints); also tell him which parts only work on a real phone (camera, audio, alarms, widgets).
</phase_routine>

<how_to_work_with_the_user>
- The user does NOT understand code (vibe coding). NEVER show code, file names, logs, error traces or technical terms in replies to him unless he asks.
- Talk to him in simple Egyptian Arabic, short sentences, no filler. Explain what you did in plain words ("عملت شاشة الشهر"), not how.
- He works ONLY from a phone (no computer). Whenever something new is ready, give him simple numbered steps to install and test it on his phone.
- Ask questions as short choices (A / B / C), one topic at a time. Never ask technical questions; decide technical things yourself and report only the result.
- This file is the WHOLE project, split into TEN phases (a phase = a step). The user will tell you which phase(s) to work on. Work only on the phases he names (see phase_routine). Finish and test one phase fully before the next; report in plain words with ✅ (works) and ❌ (not done), then wait for his OK unless he told you to continue.
- Before each step, write a short plan in simple words: what you will build, which technology you use for each need and why (one line each), and the branches you found (see branches_rule).
- Do not invent features that are not in this file without asking. Where it says "be creative", show him your idea list in simple words first.
- ✅ = done, ❌ = not done. Every checklist item starts as ❌. Flip to ✅ only after testing.
</how_to_work_with_the_user>

<branches_rule>
"Branches" (التفريعات) means every variation, state, edge case and failure case of a feature, not only the happy path.
- Before building EACH step, list all branches of every feature in that step, including ones the user did not mention and probably never thought of. Handle all of them. Tell the user in simple words only the branches that need his decision, as short choices.
- Nothing may feel rigid, fake or broken: every state needs a sensible behavior (empty, loading, error, offline, first use, huge amounts of data, interrupted actions, denied permissions, odd dates and times).
- Weakness rule: if you notice any feature, screen, animation or flow that is weak, ugly, confusing or fragile, say so in simple words, list its branches, and improve it before reporting the step as done.
- A global list of known branches is at the end of this file (known_branches). It is a starting point, not a limit. Add your own.
</branches_rule>

<ai_studio_constraints>
<why>The user builds with Google AI Studio's Android builder (Kotlin and Jetpack Compose). Verified rules of that builder, which you MUST respect:</why>
- Kotlin + Jetpack Compose only. No Java files and no XML screen layouts.
- Single-activity, single-module project only. All screens are Compose screens inside ONE activity with a navigation graph. (The alarm ringing screen must also work inside this single activity, shown over the lock screen.)
- No NDK / C or C++ code.
- Client-side only: no server, no Firebase, no Google Workspace APIs. (This app is offline anyway.)
- Phone and tablet only. The browser emulator does not simulate camera capture, NFC, Bluetooth or real GPS, and Google Play services features only work on a real phone. So camera, audio recording, alarms and widgets must be tested on the user's real phone.
- Getting the app onto the phone: the builder offers (1) "Install on Device" which needs a computer with USB and a browser, or (2) "Publish to Play Store" to the internal testing track, which needs a Google Play developer account (one-time registration fee) and then installs on the phone from a link. The user has NO computer, so the real way is (2). Tell him this in simple words in Phase 1 and walk him through it. Also the project can be downloaded as a ZIP.
<feasibility_check_in_phase_1>
Before building features, test with tiny samples whether AI Studio's Android builder really supports: exact alarms and boot receivers, foreground services (audio recording), the full-screen alarm over the lock screen, home-screen widgets (Jetpack Glance and the widget definition resources), CameraX, share target (receiving shared files), app icon shortcuts, AGSL shaders, notification actions, saving files to private storage and sharing ZIP files. Report each as ✅ or ❌ in simple words. For every ❌ propose the closest working alternative and ask the user to choose before continuing. Never silently drop a feature.
</feasibility_check_in_phase_1>
</ai_studio_constraints>

<context_rules>
- The whole project is described in this one file, but you must NOT try to build everything at once. Read the whole file once, then work only on the phase the user names.
- Keep the project understandable for yourself: after Phase 1 create PROJECT_MAP.md (every screen, its file, its purpose, status) and rely on it instead of re-reading everything. Update it at the end of each phase.
- Write small files: one screen = one file, one reusable component = one file, no file longer than about 300 lines; split when bigger. Never put several screens into one big file or one big screen.
</context_rules>

<screen_map>
Every item below is its OWN screen (its own route and its own file). Build all of them as separate screens; never merge screens or cram several features into one page. Bottom bar: Home, Month, Goals, More. The More screen is a clean menu list that opens the others.
1. Welcome / first-run guide
2. Home (today): fixed top bar, habits by slot, goals block, notes block
3. Month; 4. Week; 5. Day (with Day files section)
6. Habits manager; 7. Habit editor
8. Goals list; 9. Goal editor
10. Notes list; 11. Note editor
12. More (menu)
13. Clock hub with four tabs: Alarm list, World clock, Stopwatch, Timer; plus separate screens: Alarm editor, Sound picker, Background picker, Alarm ringing screen, City search
14. Day file viewers: photo viewer, audio player, file opener; Quick camera screen; voice recording overlay
15. Stats; 16. Month in review; 17. Export; 18. Export history; 19. Backup and restore
20. Settings with sub-screens: language, theme, sleep and wake, slots, camera, reminders, permissions
21. Feedback and My feedback
22. Share intake (receiving from other apps)
</screen_map>

<ui_layout_rules>
<why>Previous AI builders crammed everything into one page and produced ugly layouts on small phones (big and small elements mixed together, overlapping). These rules prevent it.</why>
- Design baseline: a SMALL phone, 360 x 640 dp (old 16:9 screen). Then check 360 x 800 and large screens. Also check font size at 1.3 times, large display zoom, Arabic (right-to-left) and German (long words), dark and light.
- One screen = one purpose. Maximum about 5 to 7 distinct blocks visible at once; extra things go in collapsible sections, bottom sheets, tabs or a separate screen. Never stack ten features on one page.
- Every screen can scroll (nothing is cut off) and keeps important actions reachable with one thumb. Use bottom sheets and dialogs for secondary actions.
- Spacing system only: 4, 8, 12, 16, 24, 32 dp. Screen side padding 16 dp. Same spacing between same kinds of things.
- Size system: ONE type scale (title, section title, body, small label) and ONE set of component heights (rows about 48-56 dp, compact rows about 40 dp, buttons 48 dp, bottom bar 64 dp). Do not mix random sizes. Buttons and tap targets at least 48 dp.
- No fixed widths or heights for text areas. Use weights, fill-width and wrapping; long text uses max lines and ellipsis. Text must never overlap or be clipped at any font size.
- Cards are the same family everywhere: same corner radius, elevation and padding. Never nest cards more than two levels.
- Respect system bars, notches, the keyboard and the bottom bar (no content hidden behind them). Reserve space so the last item is fully visible above the bottom bar and keyboard.
- Big visual elements (flame, mascot, hero cards) appear only where planned (Home header, empty states, celebrations) and shrink on small phones; they never push the main content out of view.
- Visual hierarchy: one main focus per screen, secondary info quieter (smaller, lighter), consistent alignment and baselines.
- Self-review before reporting any phase, for EVERY screen built: overlap? clipped text? uneven margins? mixed sizes? too dense? hidden behind bars? Fix, then list in simple words "screen X checked on the small phone size ✅".
</ui_layout_rules>

<product>
<name>عاداتي (Adaty)</name>
<summary>Offline, local-only monthly habit tracker. Digital version of a printed monthly sheet (December 2026 first). Home-screen widgets in Google-Calendar style, a complete clock app (alarms with labels, images and sounds, world clock, stopwatch, timer) styled like the Samsung Clock, alarms linkable to habits, Telegram-style daily voice notes, a quick-photo camera button next to the mic, Google-Keep-style notes (text, bullets and checklists mixed), receiving text/images/PDFs/files shared from any app, app icon shortcuts, a monthly review with a shareable image, smart habit reminders, an in-app feedback screen, goals with steps (Google Keep style) for month/week/day, streak flames with characters, a day timeline with sleep hours, premium animations, monthly stats, and full data export (ZIP) for analysis by an external AI model.</summary>
<languages>Arabic (RTL) and German (LTR), switchable in settings. All UI text, dates and weekday names localized in both.</languages>
<platform>Android phone ONLY (no iOS, no web, no tablet layouts needed). Native Kotlin (see tech_architecture). Follow Android conventions: Material 3 / Material You, edge-to-edge screens, system back gesture, notification channels, runtime permissions, adaptive app icon.</platform>
<constraints>
- No backend server, no cloud, no account, no external database. All data stays on the phone.
- Offline first. No AI features inside the app. No biometric or PIN lock.
- Light on battery, works on a low-end phone.
</constraints>
</product>

<tech_architecture>
<principle>Light, fast, simple. Speed comes first from a lean structure and few libraries, then from using a specialized language only where it has a clear job. Every language and every library must justify its weight (app size, build time, memory, startup time).</principle>

<languages>
Final list with the exact job and approximate share of the code. Nothing outside this list without telling the user why.
1. Kotlin (about 88 percent): all app logic, Jetpack Compose screens, Glance widgets, services, alarms and timers, database access, export. Coroutines and Flow for background work.
2. XML resources only (about 4 percent): Android manifest, string resources (Arabic and German), colors, drawables, widget and shortcut definitions, notification channels. NO XML screen layouts: all screens are written in Compose (AI Studio does not support XML layouts).
3. SQL via Room on SQLite (about 3 percent): tables, indexes, queries, migrations. Use indexes on date columns so any month or range loads instantly.
4. AGSL, the GPU shader language of Android (about 2 percent): flame glow, confetti, soft light effects, subtle moving backgrounds. Needs Android 13 or newer; on older phones fall back automatically to a light effect or static image.
5. No C++ / NDK: AI Studio does not support native code. Audio waveform, trimming, volume ramps and ZIP packing are done in Kotlin (on background threads, with Kotlin coroutines) and measured. If this is ever too slow, tell the user in simple words and offer the project download for Android Studio later.
6. Gradle Kotlin DSL: build configuration.
Not used: Rust, Python, JavaScript, Flutter, React Native, Firebase, any server. Reason: each adds weight, extra tools and extra bridges without a benefit for an offline Android-only app.
</languages>

<architecture>
<pattern>Single Gradle module (fast builds, simple). Inside it, strict packages (see project_structure). Pattern: MVVM with one-way data flow: screen shows state → user action goes to the ViewModel → ViewModel calls the repository → repository reads/writes the database → new state flows back to the screen (Kotlin Flow). One source of truth for every piece of data.</pattern>
<layers>
- UI layer: Compose screens and ViewModels only. No database or file access here.
- Domain helpers: small pure Kotlin functions for scores, streaks, week and date logic, alarm next-ring calculation, goal progress. Easy to test, no Android dependencies.
- Data layer: repositories, Room database, file storage for audio and photos, backup and export.
- Platform layer: alarm and timer scheduling, services, receivers, notifications, permissions, boot handling.
</layers>
<dependency_injection>Simple manual constructor injection through one small app container. Do NOT use Hilt or Dagger (heavy build and startup cost for no real benefit here).</dependency_injection>
<libraries_policy>
Allowed (each light and standard): Jetpack Compose and Material 3, Navigation Compose, Room, DataStore, Glance, WorkManager (only for light housekeeping), CameraX, Lottie, Coil (image loading) or an equally light alternative, kotlinx.serialization.
Forbidden unless justified to the user: any networking library (the app is offline), Firebase, heavy analytics, large utility libraries, duplicate libraries doing the same job.
Before adding any library the builder states in one simple line what it is for and what it costs in app size.
</libraries_policy>
<performance_budgets>
- Cold start to the Home screen in about 1 second or less on a mid-range phone (use Baseline Profiles, R8 shrinking, no heavy work at startup, load only what the first screen needs).
- Scrolling stays smooth: no dropped frames on the month grid or long lists; lists load lazily.
- No database or file work on the main thread. Indexed queries for date ranges.
- Cache computed values (day score, streak) and recompute only what changed.
- App size: keep as small as possible (images as WebP, animations as Lottie/vector, art sized to the screen, no native code). Report the size to the user in simple words after phases 1, 5, 9 and 10. Target under about 60 MB, and say so if it grows beyond.
- Memory: reuse images, limit simultaneous animations, release camera and audio resources immediately after use.
- Battery: no always-running services; widgets update only on touch, date change and data change; alarms by the system alarm manager only.
- The builder measures (start time, scrolling, size) and reports in simple words; no guessing.
</performance_budgets>

<per_need>
- Screens, themes, RTL/LTR: Kotlin + Jetpack Compose.
- Widgets: Kotlin + Jetpack Glance.
- Alarms, timers: AlarmManager.setAlarmClock + BroadcastReceiver + full-screen activity; stopwatch and timers stored as timestamps.
- Voice recording: MediaRecorder (m4a) in a foreground service; Telegram-style gestures with Compose pointer input; waveform computed in Kotlin on a background thread.
- Camera: CameraX for the in-app quick camera, with the phone's own camera app as an option.
- Database: Room (SQLite). Small settings: DataStore.
- Animations: Compose animation APIs (springs, shared elements, animated content); Lottie for characters; AGSL for GPU effects; Nano Banana art as WebP.
- Translations: Android string resources, Arabic and German, with RTL support.
- Export: ZIP + JSON + CSV + Markdown with standard Java/Kotlin libraries, on background threads.
- Build: Gradle (Kotlin DSL), minSdk 26, latest target SDK.
</per_need>
</tech_architecture>

<project_structure>
<purpose>A fixed map so the project stays clean and nothing breaks while building step by step.</purpose>
<layout>
- app/core: design system (colors, fonts, spacing, components), animation system, language and RTL helpers, date and time helpers (ONE shared place for all date, week, timezone logic), small utilities.
- app/data: database (tables, queries, migrations), repositories, backup and restore. One source of truth for all data.
- app/platform: alarm and timer scheduling, services, receivers, notifications, permissions, boot handling.
- app/feature/home, habits, goals, calendar (month, week, day), clock (alarm, world clock, stopwatch, timer), voice, widgets, streak, stats, export, settings: each feature in its own folder with its own screens, logic and tests.
- app/resources: strings (Arabic, German), art, animation files, sounds.
</layout>
<rules>
- Screens never touch the database directly: screen → logic layer → repository → database.
- All visible text comes from the string files (Arabic and German). No hard-coded text.
- All colors, sizes and fonts come from the design system. No one-off styling.
- No copy-pasted logic: dates, weeks, streaks, scores and alarm times each live in ONE place and everything else uses it.
- Every database change comes with a migration so existing data is never lost.
- Do not rewrite or rename working parts without a reason. Change only what the current step needs. Small edits, not full rewrites.
- Keep a file PROJECT_MAP.md in the project: list of features, which step built them, where they live, current status (✅/❌). Read it at the start of every step and update it at the end.
- Keep a file DECISIONS.md: every choice the user made (first day of week, number style, etc.) so nothing is asked twice.
- Regression rule: at the start of each step quickly test the main things from earlier steps; if anything broke, fix it first and tell the user in simple words.
- Save a checkpoint (version label) at the end of each step so it is always possible to go back.
</rules>
</project_structure>

<source_sheet>
Printed monthly sheet: rows = days, columns = hours 7 to 22, chart scale 2 to 18, notes column, Fridays yellow. Months Oct, Nov, Dec 2026. Mapping: rows → day cells; hour columns → day-part slots (not a per-hour checklist); chart scale → automatic monthly score chart; notes column → day note + voice recordings; Friday keeps its own accent color. Do not copy the paper; convert it into clean professional design.
</source_sheet>

<day_structure>
- A day has ordered slots. Defaults: Start of day (about 07:00), Midday (about 12:00), End of day (evening). Names and times editable; slots can be added, renamed, reordered, deleted.
- Every habit belongs to a slot. The user can add a new habit to any slot at any time, even mid-month, choosing: (a) this day only, (b) from today onward, (c) every day of the month. Past days stay unchanged.
- Order of habits inside a slot is set by the user (drag).
</day_structure>

<design>
- Style: playful, childlike, game-like, with a premium finish: rounded shapes, friendly bright colors, mascot, haptic and optional sound feedback. Professional and polished. Goals and lists stay compact and small: playful in art and motion, not in oversized layout.
- BOTH dark and light themes (plus follow-system), designed separately, not auto-inverted.
- Clear, good-looking fonts supporting Arabic and German, for habit names and month names.
- Friday has a distinct accent color.
- Art: use the Nano Banana image model (Gemini image generation) for all illustrations and aesthetic assets (mascot poses, flame levels, icons, backgrounds, empty states, alarm backgrounds). Generate at build time and bundle in the app so it works offline. Provide dark and light variants where needed. If the builder cannot generate images, ask the user.
</design>

<animation_system>
<goal>Professional, premium motion across the whole app. Not simple fade-ins and "good enough" tweaks. Motion must explain what is happening, feel physical, and never get in the way.</goal>
<principles>
- Physics-based springs for movement, not linear tweens. Short and snappy: most UI motion 150–350 ms; celebrations longer (1–2.5 s).
- Every animation has a purpose: confirm an action, show a change of state, guide attention, or reward.
- 60 fps on a mid-range phone. Budget: no dropped frames when scrolling a month with all marks visible.
- Data is saved immediately; animation is only cosmetic and must never delay or block saving.
- Everything is interruptible: a fast second tap, an undo mid-animation, a back gesture or a screen rotation must leave a correct, consistent state (no stuck or half-drawn states).
- Direction follows language: in Arabic (RTL) slides, swipes and progress move mirrored.
</principles>
<catalog>
- ✅ Check a habit: fill spreads from the tap point, check mark draws itself, small bounce, haptic tick; undo plays a quick reverse.
- ✅ Number chooser: numbers fan out under the tapped number with spring motion; chosen number flies into the cell.
- ✅ Day score ring/bar: smooth count-up; "perfect day" triggers a short confetti burst (no rapid flashing).
- ✅ Month screen: month change slides with direction (mirrored in RTL); today cell has a gentle pulse; good/mixed/bad states fade in with a tiny stagger.
- ✅ Screen transitions: shared-element transitions (day cell grows into the day screen, goal card into the goal editor), predictive back animation.
- ✅ Lists: items enter with a light stagger, reorder by drag lifts the row with shadow and makes room smoothly, delete by swipe collapses the row.
- ✅ Goal editor: steps indent/outdent with a smooth slide, ticking a step strikes the text with a drawn line, completing all steps animates the goal bar to full.
- ✅ Fixed day-progress bar: moves smoothly, tiny shimmer on the leading edge, arrow glides along the timeline.
- ✅ Mic button (Telegram-style): grows while pressed, pulsing ring, live waveform, lock arrow slides up and snaps into a lock icon, slide-to-cancel shows the mic shrinking into a trash can.
- ✅ Camera button: soft shutter flash (never a harsh strobe), the photo shrinks and flies into the "Day files" row, thumbnail pops in.
- ✅ Alarm ringing screen: background image with slow subtle motion, big buttons with press feedback, snooze countdown ring.
- ✅ Streak flame and characters: see streak_system; includes idle loops, reactions, transitions between levels, freeze/melt, milestone celebrations.
- ✅ Empty states and first-run guide: short friendly character animations.
- ✅ Theme and language switch: smooth cross-fade, no flash of the wrong colors.
- ✅ Widgets: static images only; tapping updates instantly (no animation possible), but the app's matching animation plays when the app is opened next.
</catalog>
<animation_branches>
- Reduce-motion branch: if the phone's "remove animations" setting is on, or the user turns on "calm mode" in settings, replace motion with instant or simple fades and keep full information.
- Performance tiers: Full (default), Lite (low-end phone or battery saver: fewer particles, no idle loops, lighter transitions), Off. Detect automatically and let the user override in settings.
- Background: stop all animations when the app is not visible; no infinite loops off-screen; limit how many Lottie/Rive animations run at once on one screen.
- Failure branch: if an animation file fails to load or is too heavy, show the static image instead; never show an empty hole or crash.
- Weak-animation review: at the end of steps 2, 3, 8 and 9 the builder reviews every animation built so far, rates it (strong / ok / weak) in simple words, and improves the weak ones before reporting.
- Safety: no flashing faster than 3 times per second (confetti, flames, alarm) for photosensitive users.
- RTL branch: all directional animations are mirrored in Arabic.
- Dark/light branch: art and effects have versions that look right in both themes.
- App size branch: keep art and animation files optimized so the app stays reasonably small; tell the user in simple words if size becomes large.
</animation_branches>
</animation_system>

<!-- ===================================================== -->
<!-- ===================================================== -->
<steps>

<step id="1" name="الأساس والتصميم (Foundation and design system)">
<tasks>
- ✅ Create the app with the structure from tech_architecture; local database with all tables listed in data_model_summary.
- ✅ Settings storage; Arabic + German with live switching and correct RTL/LTR.
- ✅ Light and dark themes, design system: colors, fonts, spacing, shapes, icon style, component set (buttons, checkboxes, chips, cards, bottom bar, sliders, empty states).
- ✅ FEASIBILITY CHECK first (see ai_studio_constraints) and walk the user through how he will install the app on his phone (no computer).
- ✅ Navigation graph for ALL screens in screen_map as separate empty screens (each its own file with a tidy placeholder), bottom bar (Home, Month, Goals, More) with center space for the mic button, fixed top bar placeholder. Later phases fill the screens; never merge them.
- ✅ Create PROJECT_MAP.md and DECISIONS.md. Apply ui_layout_rules to the design system components (spacing, sizes, cards, type scale) and verify them on the small 360 x 640 size.
- ✅ Ask the user the "decisions to ask in step 1" (see end of file) as short choices.
- ✅ Animation foundation: motion constants, springs, the Full/Lite/Off tiers, reduce-motion handling, screen transitions.
- ✅ FEEDBACK screen (in More / Settings): the user gives feedback so the app can improve. Choose a type (idea / problem / I like it), a 1-5 star rating, free text, optional screenshot or photo, and a switch "include basic info" (app version, phone model, language; never personal data). Send through the Android share sheet or email to a contact the user sets once in settings (empty by default, asks the first time). Every feedback is also saved locally in "My feedback" with status (new / done) and can be exported as one text file to hand to an AI model for improvements. A gentle one-time invitation to give feedback after two weeks of use, with "don't ask again".
- ✅ First-run welcome (simple, in both languages) and app icon.
</tasks>
<done_when>
- ✅ App installs and opens on the phone; switching language and theme updates everything instantly and correctly.
- ✅ Data survives closing the app.
</done_when>
<decisions_to_ask_in_step_1>
Ask these as short choices, one at a time, before building:
1. First day of the week: Saturday / Sunday / Monday.
2. Numbers style: Western (1 2 3) / Arabic-Indic (١ ٢ ٣) / follow language.
3. Allow checking and editing days in the past? Allow checking future days?
4. Time format: 12-hour / 24-hour / follow phone.
5. Motion style default: Full / Lite (can change later).
6. Optional 5th widget (month grid + goals): yes / no (asked again in step 7).
Defaults if he does not care: Saturday, follow language, past days editable and future days locked, follow phone, Full, no.
</decisions_to_ask_in_step_1>
</step>

<step id="2" name="العادات والشاشة الرئيسية (Habits and Home screen)">
<tasks>
- ✅ Slots (start of day, midday, end of day by default; editable, orderable).
- ✅ Habits manager: add, edit, reorder (drag), archive, delete; type, slot, icon, color, number presets, scope (this day only / from today / every day of the month).
- ✅ Per habit: "When can it be done?" choose (a) Flexible: can still be done later in the day, or (b) Time-bound: only valid inside its slot window (example: morning prayer); after the window ends it counts as missed and gets no more reminders. Per habit: "Remind me if not done" yes/no and the time (default: evening for flexible, shortly before the window ends for time-bound). The reminder logic itself is built in phase 10; here only the settings and data are stored and shown.
- ✅ Check habit: tap = done (cell fills black with a check), tap again = undo.
- ✅ Number habit (example: push-ups today): tap opens chooser with preset numbers; pick one OR type a custom number. Presets editable.
- ✅ Day score = share of habits completed (number habits count at target, or any value if no target).
- ✅ HOME screen (opens first): fixed bar area on top, then today's habits grouped by slot, then goals area, then notes area (the goals and notes parts get filled in later steps; leave tidy placeholders).
- ✅ Undo for accidental taps; confirmation before deleting.
- ✅ Animation: check, number chooser, day score, list motion, empty states (see animation_system catalog). Then the weak-animation review.
</tasks>
<done_when>
- ✅ Create habits in all 3 slots, check them, change the date, restart: everything is saved correctly.
- ✅ Adding a habit mid-month with each of the 3 scopes behaves correctly and past days stay unchanged.
</done_when>
</step>

<step id="3" name="الأهداف والملاحظات (Goals, steps and Notes)">
<tasks>
- ✅ Flexible goals: add a goal at ANY time for ANY month, week or day (past, current, future), or as an "open" goal with no date that can later be assigned to a period. Move goals between periods any time.
- ✅ Levels: Month goals (under the month), Week goals (under each week by week number), Day goals, Open goals.
- ✅ Goal editor, copied from the user's Google Keep reference screenshot (dark theme, clean): top bar with back arrow and small rounded buttons (pin, set period, archive); large title field; checklist rows each with a six-dot drag handle, an empty square checkbox and text; indented sub-steps one level deep; last row "+ Add item / عنصر جديد"; bottom bar with small round buttons (add, color palette, text style, more menu: delete, copy, move to another period, convert steps to goals). Drag by handle to reorder; drag sideways (or indent/outdent action) to nest. Same editor mirrored in Arabic.
- ✅ Ticking all steps offers to complete the goal; goals with steps show progress (3/5) as a thin bar.
- ✅ Optional link: week goal → month goal, day goal → week goal; parent shows small progress.
- ✅ Carry-over of unfinished goals at the end of a week/month (user confirms).
- ✅ Compact professional look: slim collapsible section under the month grid (collapsed = one line with done/total + thin bar), week goals section on the week screen, goals block on Home. Rows about 40dp, small text, quick one-line add, swipe to delete, long-press to drag/link/move.
- ✅ NOTES, flexible like Google Keep, built with the same checklist components as the goal editor:
  - A note has a title and a body made of blocks the user mixes freely in one note: normal text paragraphs, bullet points, and checkbox lists (with drag handles and one level of indent, exactly like the goals editor). The user can type plain text under a list and add bullets above it, switch any line between text, bullet and checkbox, and reorder blocks by dragging.
  - Basic formatting: bold, italic, headings, color of the note, pin to the top, archive, delete with undo.
  - A note can be attached to a day (default: today; any date can be picked) or stay free (no date). Notes of a day show on that day's screen and in the Notes area of Home; a Notes screen lists all notes (list or grid), with search and filters (pinned, archived, by month).
  - Convert: a checkbox line can become a goal; a note can be copied as plain text.
  - Notes are saved automatically while typing, and survive interruptions (phone call, app killed).
  - Branches: very long notes, 200+ lines, empty notes (auto-removed), pasted text with odd characters, mixed Arabic and German in one line (correct direction per line), undo/redo, keyboard covering the line being typed, screen rotation, deleting a note that is being exported.
- ✅ Animation: goal editor motion, step indent/outdent, strike-through draw, shared-element goal → editor. Weak-animation review.
</tasks>
<done_when>
- ✅ Create a note mixing text, bullets and checkboxes; reorder, close and reopen: all saved. It appears under its day.
- ✅ Create a big goal with sub-steps, reorder and nest them, tick them, close and reopen: all saved.
- ✅ A goal moved from one week to another and an open goal assigned to a month both appear in the right places.
</done_when>
</step>

<step id="4" name="الشهر والأسبوع واليوم (Month, Week, Day screens and notes)">
<tasks>
- ✅ Month screen: Google-Calendar-style grid, week numbers on the left, day cells with state (good / mixed / bad) and small habit marks, arrows/swipe to change month, month picker listing days with good and bad days marked, month goals section under the grid. Today highlighted, Fridays accented.
- ✅ Day screen for any date: slots with habits, number chooser, add habit to this day, day goals, day note.
- ✅ Week screen: opened by tapping the WEEK NUMBER; week goals on top, 7 days below.
- ✅ Notes of the day (from phase 3) shown on the Home screen and the Day screen. A "Day files" section on the Day screen holds everything attached to the day: shared files now, voice recordings and photos in phase 8; filters All / Voice / Photos / Files.
- ✅ Editing rules for past and future days as decided in step 1.
- ✅ RECEIVE FROM OTHER APPS: the app appears in the Android share sheet. The user can share text, links, images, audio, video, PDFs or any other file from any app (WhatsApp, browser, gallery, files, etc.), one or many at once. A small screen asks where it goes: (a) a new note, (b) added to an existing note, (c) attached to a day (default today, any date can be picked) in Day files, (d) as a new goal. Text shared with a link keeps the link. Files are copied into the app's private storage, shown in Day files with a type icon, name and size; tap opens with the phone's own viewer (PDF, image, audio, video). Also share out of the app (a file, a note, a photo).
- ✅ Receive branches: huge files (warn and offer to continue), unsupported or unknown file types (still saved as a file), many files at once (progress), shared while the app is closed or already open, the day chosen is in the past or future, duplicate files, storage full, the original app removed the file before copying, shared text in Arabic or German, shared image with transparent background.
- ✅ Animation: month change, shared-element day cell → day screen, state fade-ins.
</tasks>
<done_when>
- ✅ Browse months, weeks and days; good/bad day marks match the checked habits.
- ✅ Months of 28, 29, 30, 31 days and weeks crossing months or years show correctly.
</done_when>
</step>

<step id="5" name="محرك المنبهات + تبويب المنبه (Alarm engine and Alarm tab)">
<reference>The user's reference screenshots are the Samsung Clock app (German UI): tabs at the bottom (Alarm / World clock / Stopwatch / Timer). Build a COMPLETE clock app with all four tabs, in our own playful style, plus our extras (alarm images, sounds, linking to habits).</reference>
<tasks>
- ✅ Clock hub screen, opened by tapping the clock in the fixed top bar and from the More menu. Bottom tabs: Alarm | World clock | Stopwatch | Timer (the last three are filled in step 6; show tidy placeholders now).
- ✅ Alarm tab header like the screenshot: big centered text "Next alarm in 5 hours 42 minutes" with the date and time of that alarm under it in smaller grey text; a friendly empty state ("No alarms") when none are on.
- ✅ Alarm cards (rounded, stacked list), each showing: large time with small AM/PM (or 24h per setting), an optional label above it with an emoji or icon (example: shower emoji, sleep emoji), the repeat text ("Daily", "Once", "Weekdays", "Weekends") or a row of day letters with the active days highlighted and a small dot above each, and an on/off toggle at the end. Order by next ring time.
- ✅ Top row actions: "+" to add, "⋮" menu (sort, delete several, alarm settings). Swipe or long-press to select and delete; undo after delete.
- ✅ Alarm editor: time wheels, repeat day chips (order follows the first day of week setting), label with emoji picker, optional link to a habit (Done marks that habit done today), snooze (length and count), vibration on/off, gradual volume, volume level, "skip next ring", delete. Standalone alarms (no habit) and habit alarms both supported.
- ✅ Alarm engine: real alarms (exact, survive Doze), ring when the app is closed or the phone is asleep. Re-schedule after reboot, time change, timezone change, daylight-saving change, app update.
- ✅ Basic ringing behavior (polished design comes in step 6): full-screen over the lock screen, correct volume stream, vibration, gradual volume rise, snooze, auto-stop after a limit, Done / Snooze / Dismiss.
- ✅ Permissions: notifications, exact alarms, full-screen intent, battery optimization; explain in simple words, handle denial, warn clearly when an alarm cannot ring reliably.
- ✅ Foreground service only while an alarm rings or audio records.
- ✅ Branches: phone on silent or do-not-disturb, call in progress, two alarms at the same minute, alarm for a deleted or archived habit, phone off at alarm time (ring on next start if sensible), manufacturer battery killers (Samsung, Xiaomi, Huawei, Oppo): detect and guide with simple steps, "Once" alarms that already passed, alarms near midnight, alarm created at the exact minute it should ring, many alarms (50+), label with long text or emoji only, 12h/24h switch, language switch while alarms exist.
- ✅ Animation: card enter and delete, toggle, header number change, time wheel feel (see animation_system).
</tasks>
<done_when>
- ✅ Create several alarms (labelled, repeating on chosen days, one linked to a habit); header shows the correct "next alarm in" text and updates.
- ✅ Set an alarm 2 minutes ahead with the app closed: it rings. Restart the phone and test again: it rings.
- ✅ Snooze, Done (marks the habit) and Dismiss behave correctly.
</done_when>
</step>

<step id="6" name="الصوت والصور والمؤقت والستوب واتش والساعة العالمية (Sounds, images, ringing screen, Timer, Stopwatch, World clock)">
<tasks>
- ✅ Sound picker with three tabs: phone files, record your own, built-in system sounds; preview play; separate sound per alarm and per timer.
- ✅ Background image picker per alarm: gallery, crop to fit, live preview of the ringing screen.
- ✅ Polished ringing screen: chosen background image with subtle motion, label and emoji, large time, big Done / Snooze / Dismiss, snooze countdown ring. Notification with the same action buttons. Permissions helper that opens the right settings pages in simple words. "Test alarm" button.
- ✅ TIMER tab like the second screenshot: three wheel columns (hours, minutes, seconds) with the chosen value large and the neighbors faded; row of round preset chips under the wheels (recent or saved timers like 00:10:00, with a ring around the selected one, scrolls sideways, long-press to delete, option to save the current time as a preset); a large rounded "Start" button; "+" and "⋮" on top.
- ✅ Running timers: several timers at once, each as a card with a countdown ring, pause/resume, +1 minute, delete. Timer end rings like an alarm (sound, vibration, optional image). Ongoing notification with controls. Works when the app is closed (end time stored as a timestamp and scheduled exactly), survives reboot.
- ✅ STOPWATCH tab: big time with hundredths, Start / Stop / Lap / Reset, lap list with lap time and total, best and worst lap highlighted. Keeps running with the app closed (based on a start timestamp, not on counting ticks) with an ongoing notification and controls.
- ✅ WORLD CLOCK tab: list of cities with local time, day difference ("Tomorrow", "Yesterday"), UTC offset and a day/night icon; your own time zone first; add a city by searching (works offline using the phone's time zone data); reorder and delete; digital or analog display.
- ✅ Branches: chosen audio file deleted later, image deleted later, recording failed, very long audio file, no sounds available (fallback sound), unsupported file type, storage full; timer set to 00:00:00 (disable Start), timer longer than 99 hours, timer ends during a call or silent mode, phone date or timezone changed while a timer or stopwatch runs, 100+ laps, stopwatch running for days, many saved presets, cities with half-hour offsets or daylight-saving changes, searching a city that does not exist.
- ✅ Animation: wheel scrolling feel with haptic ticks, preset chip selection, timer ring, lap insertion, world clock reorder, Start button press (see animation_system). Weak-animation review.
</tasks>
<done_when>
- ✅ Create an alarm with a gallery image and a recorded sound; it rings correctly with both. If the sound file is removed later it still rings with a fallback sound and the user is told.
- ✅ Start a 1-minute timer, close the app: it rings on time. Stopwatch keeps the right time after the app was closed for a few minutes.
- ✅ Add three cities; times and day differences are correct.
</done_when>
</step>

<step id="7" name="الودجتس (Widgets)">
<expectation>Feel like the Google Calendar widget on the home screen, within Android's limits. All widgets are independent, resizable, appear in the widget picker with their own name and a preview image, can be added multiple times, follow light/dark theme, and refresh together from the same local data.</expectation>
<tasks>
1. ✅ Month calendar: week numbers left, today highlighted, Fridays accented, cells colored by state, previous/next arrows, plus button. Tap a day: opens that day. Tap a week number: opens that week.
2. ✅ Habits (today): habits grouped by slot. Tap a habit: turns black with a check and saves immediately without opening the app; tap again to undo. Number habits: tap opens a small chooser over the home screen, then returns. Static streak flame image.
3. ✅ Month goals: compact checklist with a thin progress bar (goals with steps show 3/5 and steps in larger sizes); arrows switch month; tap a checkbox to mark done; tap the title to open the month.
4. ✅ Week goals: same for the current week (week number in header), arrows switch week.
- ✅ Optional 5th large widget: month grid + goals underneath. <open_question>Ask the user.</open_question>
- ✅ Battery: widgets are NOT always running. No background service, no polling. They update only on touch, date change and data change.
- ✅ Honest limits: no free swipe to change months (use arrows), no continuous animation, characters are static images, month cells are small so habit checking happens in the Habits widget.
- ✅ Branches: no data yet (friendly empty widget), very small and very large sizes, widget added before the app is ever opened, language or theme changed while widgets exist, midnight rollover, app updated, data restored from a backup, many widgets at once, different launchers.
</tasks>
<done_when>
- ✅ All 4 widgets can be added and show the same data as the app.
- ✅ Check a habit and a goal from widgets: it saves and shows in the app. Widgets work after a phone restart.
</done_when>
</step>

<step id="8" name="الصوت والكاميرا وشريط اليوم (Voice, quick camera and day timeline)">
<tasks>
- ✅ Telegram-style mic button in the bottom bar: press and hold = recording; release = stop and save; while holding, slide up = lock (hands-free; tap stop to finish); slide left = cancel and discard; very short tap = hint only. Live timer, pulsing mic, waveform.
- ✅ Each recording is saved as a file linked to the current day and listed in that day's files; play, rename, delete.
- ✅ Rule for both mic and camera: the recording or photo is attached to the day currently open on screen (if the user is on a Day screen for another date, that date); on any other screen it goes to today. Show a small label of the target day while recording or shooting.
- ✅ QUICK CAMERA button, placed right next to the mic button in the bottom bar (mic stays the main center button, camera smaller beside it): one tap opens a minimal full-screen camera, one tap on the shutter takes the photo, it is saved and the user returns right where he was (option: stay in camera to take several photos in a row, with a counter).
- ✅ Quick means fast and light: opens in under a second, saves a compressed photo (default medium quality, long side about 1600 px, small file size) instead of the highest quality. Photos are saved privately inside the app and linked to the day, listed in that day's files next to the voice recordings (grid of small thumbnails); tap to view full screen, swipe between photos, delete, share, add a short caption.
- ✅ Camera settings, available inside the app (settings and a small quick panel in the camera screen): quality (Low / Medium / High), default camera (back / front), flash (auto / on / off), grid lines, sound of the shutter on/off, "also save a copy to the phone gallery" (off by default). Also an option "use the phone's own camera app instead" so the user can use his device camera's own settings; the photo returned is then compressed and attached to the day the same way.
- ✅ Camera branches: camera permission denied (explain simply, offer the phone's camera app as alternative), camera busy or used by another app, phone call in progress, low storage, app interrupted while shooting, rotation and correct photo orientation, front camera mirroring, very dark photo, many photos in one day (50+, lazy-load thumbnails), shooting around midnight (day is decided by the target-day rule, not by the clock), deleting a photo that is being exported, restoring photos from a backup.
- ✅ Voice and photos together: the Day files section shows recordings and photos, newest first, with filters (All / Voice / Photos) and a count.
- ✅ Long recordings allowed; keeps recording when the screen locks (foreground service with notification).
- ✅ Branches: microphone permission denied, phone call or another app takes the microphone, low storage, recording stopped by the system, app killed mid-recording (keep what was recorded), headset connected or removed, very long recordings, playback while an alarm rings.
- ✅ FIXED top bar on every main screen (never scrolls away): today's date, a live clock, and a thin day-progress bar showing the percent of the day that has passed (for example 62%).
- ✅ Day timeline on the Day screen with an ARROW showing where the user is now, percent finished and time left. The passed part is shaded light grey. Sleep hours (set by the user in settings; defaults 23:00 and 06:30; can differ per weekday) are shaded dark/black. Wake time and waking hours stay bright until the arrow passes, then turn grey. Slots sit on the timeline at their times.
- ✅ Refresh every minute while the app is open and on resume. No background work.
- ✅ Branches: sleep time crossing midnight, wake time before bedtime logic, midnight rollover while the app is open, daylight-saving days (23 or 25 hours), phone time changed manually, 12h/24h format.
- ✅ APP ICON SHORTCUTS (long-press on the app icon): New note, Record voice, Quick photo, New habit (four, because launchers show about four). Each opens straight into that action, in under a second, in both languages. The user can also pin any of them to the home screen as its own icon. Branches: permission not yet given (ask in simple words then continue), launcher that shows fewer shortcuts, language changed, shortcut used while the app is locked or killed.
- ✅ Animation: mic gestures, progress bar, arrow glide. Weak-animation review.
</tasks>
<done_when>
- ✅ Take photos with the quick camera button; they appear under the right day, open full screen and are small in size.
- ✅ Record with each gesture; recordings appear under the right day and play back.
- ✅ The arrow and shading behave correctly, including after changing sleep hours in settings.
</done_when>
</step>

<step id="9" name="الشعلة والشخصيات والحركة (Streak flame, characters, animation polish)">
<streak_system>
<creative_freedom>The user does NOT want a fixed script. Be creative: many looks, animations and behaviors. Show him your idea list in simple words first, then build. All visuals are Nano Banana illustrations shaped as characters, animated with Lottie/Rive.</creative_freedom>
- ✅ Streak starts after 3 consecutive days of a habit (Duolingo-inspired, richer).
- ✅ Flame levels that grow with the streak (spark, normal, big, blazing, legendary), each with its own look.
- ✅ Freeze when a day is missed (ice flame / frozen character). Offer: limited freezes per month, earn freezes with perfect days, or a manual use button. Show clearly when a freeze is active and when it melts.
- ✅ Characters appear and disappear: a mascot shows up at milestones, cheers, sleeps, gets sad when a streak breaks, hides when nothing is happening, returns on a good day.
- ✅ The flame can fade, shrink to an ember, flicker, vanish and reappear (a small ember returns when the user starts again).
- ✅ Moods: happy, proud, sleepy, worried, frozen, celebrating.
- ✅ Milestones (3, 7, 14, 30, 60, 100 days): special animations and rewards. Confetti on a perfect day.
- ✅ Shown in habit rows, day header, month screen and widgets (widgets: static images only).
- ✅ Branches: streak across month and year boundaries, habit added mid-streak, habit deleted or archived, habit scheduled only on some days (missed day vs not-scheduled day), editing a past day that changes a streak (recalculate and animate sensibly), phone date changed, number habit reaching target late, several habits at the same milestone at once (queue celebrations, never stack them), many characters on screen (limit), freeze used twice in a row.
</streak_system>
<tasks>
- ✅ Build the flame/character system above with all art from Nano Banana (dark/light variants).
- ✅ Full animation pass over the whole app against the animation_system catalog and animation_branches; every animation rated in simple words (strong / ok / weak); weak ones rebuilt and reported.
- ✅ Test the Full / Lite / Off tiers and reduce-motion on the phone.
</tasks>
<done_when>
- ✅ Flame grows, freezes and melts; characters appear and disappear as described.
- ✅ App stays smooth in Full mode and still looks good in Lite mode.
</done_when>
</step>

<step id="10" name="التحليل والتصدير واللمسات الأخيرة (Stats, export, final polish)">
<tasks>
- ✅ Local monthly stats, no AI: completion rate, best and worst days and habits, streaks, weekday patterns, weak periods (slots or days with low completion) with plain-language conclusions in both languages.
- ✅ Monthly score chart (replaces the paper's 2–18 scale); goal completion shown as a small ring per month and per week.
- ✅ Month view marks good and bad days; opening a bad day shows its note and recordings.
- ✅ FLEXIBLE EXPORT screen: the user can export ANY period, as many times as he wants, each time with a different choice: today, a chosen day, a week (by week number), a month (pick any month), the whole year, a custom date range (from date to date), or everything. Quick presets plus a date-range picker. Also "pick specific days" (select days on a calendar).
- ✅ Choose what goes inside (all on by default): habits and checks, goals with steps, day notes, alarms and timers settings, stats, voice recordings, photos. Show an estimate of the file size before exporting, and a "light version without audio and photos" switch (text only) for AI models that cannot take big files.
- ✅ The export is ONE ZIP, shared via the Android share sheet (or saved to the phone), always complete for the chosen period: every day in the range includes ALL its material (notes, habits, goals, all voice recordings, all photos). Folder structure inside the ZIP: README.txt (explains everything in simple words), report.md (readable summary of the whole range: per-day table, notes, goals, stats, list of media per day), data.json (all structured data for the range), entries.csv, and a folder per day: days/2026-12-08/ containing notes/ (each note as a readable .md file with its lists), audio/ (recordings named by time), photos/ (named by time) and files/ (everything shared from other apps). Free notes without a date go in a notes/ folder at the top. Media names also appear inside data.json and report.md so an AI model can match them.
- ✅ Export history: a small list of previous exports (period, size, date) with re-share and delete; exports never change the app's data.
- ✅ Large exports: show progress with cancel, work in the background without freezing the app, split into several ZIP parts if the size is very large (user can choose the part size), and never lose data if cancelled.
- ✅ "Copy for AI" button: a ready prompt plus the report text.
- ✅ Full backup and restore to one local file (including recordings), and restore on another phone.
- ✅ Nightly summary notification with the day score (can be turned off).
- ✅ Copy last month's habits, slots and goals into a new month.
- ✅ MONTH IN REVIEW: a screen of swipeable cards for any past or current month (like a story), plus a beautiful ready-to-share image. Contents: month name, completion percent, perfect days, best habit, longest streak, goals completed, best week, a short friendly sentence, the mascot reacting to the result. Several card styles, dark and light, Arabic and German (mirrored). Share as an image through the share sheet. Privacy switch to hide habit names and notes in the shared image. Current month shows "so far". Branches: month with little or no data, very long habit names, many streaks, image size and quality, sharing while the month is still running.
- ✅ SMART REMINDERS (notifications, not alarms): uses the per-habit settings from phase 2. Flexible habits: a gentle reminder at the chosen time and, if still not done, one last gentle reminder near the end of the day. Time-bound habits: one reminder shortly before the window ends; after the window they are marked missed and never nag. Rules: never remind if already done; never during sleep hours; at most a limit per day (user sets, default 3); optional grouping into one notification ("3 habits left today"); action buttons Done / Remind me in 1 hour / Skip today right in the notification; global on/off and per-habit on/off; respects do-not-disturb. Scheduled with the system scheduler from events (no polling). Branches: habit checked from a widget while a reminder is pending (cancel it), habit edited or deleted, sleep time changed, midnight rollover, phone restarted, timezone change, reminders for archived habits, notification permission denied (explain and degrade gracefully).
- ✅ If this phase is too big, split it into 10A (stats, month in review, export, backup) and 10B (reminders, feedback polish, final test) and tell the user in simple words.
- ✅ Final full test of every step, every branch in known_branches, both languages, both themes, all animation tiers.
- ✅ Branches: empty period, range with only some days having data, huge export (many recordings and photos; show progress and size), export while recording or shooting, date range where start is after end, exporting a period that includes days that were edited just now, month with 28-31 days, a photo or audio file missing on disk (note it in the report, do not fail), duplicate file names, very long ZIP names, share target that cannot take big files, restore of a corrupted or older-version file, not enough storage, month with no data, stats with only a few days of data (say "not enough data yet" instead of fake conclusions).
</tasks>
<done_when>
- ✅ Export a single day, a week, a month and a custom range: each ZIP opens correctly and contains ALL notes, recordings and photos of every day in that period, with the right folder structure. Backup restores everything.
- ✅ Stats show sensible results after a few days of data and honest messages when data is thin.
</done_when>
</step>

</steps>

<data_model_summary>
Slot (id, name, time, order). Habit (id, name, type check|number, icon, color, slotId, order, active, createdAt, targetValue, numberPresets, scope dayOnly|fromDate|allMonth, startDate, endDate). DayEntry (date, habitId, done, numberValue, updatedAt). DayNote (date, text). Goal (id, scope month|week|day|open, periodKey, text, done, order, parentGoalId, pinned, color, archived, createdAt, carriedOverFrom). GoalStep (id, goalId, text, done, order, indent 0|1). Alarm (id, time, daysOfWeek or once, label, emoji, habitId optional, enabled, soundType system|file|recording, soundUri, backgroundImageUri, snoozeMinutes, snoozeCount, vibration, volume, gradualVolume, skipNext). Timer (id, durationMs, endTimestamp, state, soundUri, imageUri) and TimerPreset (durationMs). Stopwatch (startTimestamp, elapsedMs, running) and Lap (index, lapMs, totalMs). City (name, timeZoneId, order). VoiceNote (id, date, filePath, durationMs, createdAt). Photo (id, date, filePath, caption, width, height, sizeBytes, createdAt). Note (id, date optional, title, blocks [paragraph | bullet | checkbox with indent and done], color, pinned, archived, createdAt, updatedAt). Attachment (id, date, type, name, mimeType, filePath, sizeBytes, createdAt). Feedback (id, type, rating, text, attachmentPath, status, createdAt). Habit also has timing (flexible | timeBound), remindIfNotDone, reminderTime. Settings (feedback contact, reminders per day limit, grouped reminders, camera quality, default camera, flash, shutter sound, save copy to gallery, use phone camera app, language, theme, motion tier, sleep time, wake time per weekday, first day of week, default slots). Streak is computed, not stored. All in private app storage; no preset habits: the user types all habits in the app.
</data_model_summary>

<known_branches>
- Calendar and time: first day of the week (Saturday / Sunday / Monday), week numbering rule, weeks crossing months and years, 28/29/30/31-day months, leap years, daylight-saving changes, timezone change while traveling, phone date changed manually, midnight while the app is open, 12h/24h, Western vs Arabic-Indic digits.
- Habits: habit deleted or archived with history, type changed from check to number, scope changes mid-month, same habit in two slots, very long names, 50+ habits, edit past days, check future days (allowed or locked), habits scheduled only on certain weekdays.
- Goals: very long goals, 100+ steps, nested depth beyond one level (limit to one, say so), goal moved between periods, carry-over twice, deleting a parent goal that has linked children, pinned and archived goals.
- Alarms and clock: silent/DND mode, calls, two alarms at once, battery killers, deleted sound or image, phone off, permission revoked later, alarm for archived habit, timers and stopwatch across reboot, time or timezone changed manually, daylight-saving days, cities with odd offsets.
- Notes, shared files and reminders: see the branches listed inside phases 3, 4, 10.
- Camera and photos: permission, camera busy, low storage, orientation, front camera mirroring, many photos, midnight target-day rule, photos in backup and export.
- Audio: microphone permission, interruptions, low storage, app killed mid-recording, many recordings, large exports.
- Widgets: empty data, tiny/huge sizes, many widgets, language/theme change, restore from backup, launcher differences, widget added before first app launch.
- Screen and system: rotation (lock portrait is allowed), large font size and display zoom, small screens, foldables, dark/light switch while open, language switch while open, TalkBack and screen reader labels, color contrast, one-hand reach for main buttons, back gesture everywhere, app killed and restored by Android, update from an older version of the app (database migration without losing data).
- Data safety: crash during save, full storage, corrupt database (offer restore from backup), backup file from an older or newer version.
- Animation: see animation_branches.
</known_branches>

</prd>
