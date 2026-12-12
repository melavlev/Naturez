# 07 · תוכנית בנייה לקלוד קוד

בונים באבני דרך, אחת אחרי השנייה. כל אבן דרך מסתיימת כשכל תנאי הקבלה שלה מתקיימים, ויש לה פריסה עובדת ב-Vercel. בכל אבן דרך יש פרומפט מוכן להדבקה בקלוד קוד.

## לפני שמתחילים (פעם אחת)

1. ליצור repo ריק ב-GitHub בשם `naturez`, ולהעתיק אליו את כל התיקייה הזו (CLAUDE.md, docs, config).
2. ב-Vercel: לחבר את הפרויקט `naturez` (צוות Melavlev) ל-repo. המשתנה `PLANTNET_API_KEY` כבר מוגדר שם.
3. ליצור פרויקט Supabase חינמי (אפשר דרך ה-Marketplace של Vercel, שמוסיף את משתני הסביבה אוטומטית).
4. להוסיף ב-Vercel את `LESHY_PROJECT_URL` (קישור הפרויקט של TreeGrow ב-Leshy).
5. לפתוח את קלוד קוד בתיקיית ה-repo.

## M0 · שלד הפרויקט (יום–יומיים)

**תנאי קבלה:** Next.js עם TypeScript ו-Tailwind; עברית מימין לשמאל ואנגלית; PWA שאפשר להתקין; טוקנים וגופנים מ-06; קומפוננטות `Panel`, `PoweredByTreeGrow`; Vitest רץ; פריסה ב-Vercel.

> Read CLAUDE.md and docs/06-ART-DIRECTION.md. Set up milestone M0 from docs/07-BUILD-PLAN.md: Next.js App Router with TypeScript, Tailwind with the tokens from 06, Hebrew RTL as default locale and English as second, PWA manifest and service worker, Google Fonts (Suez One, Assistant, Karantina), the Panel and PoweredByTreeGrow components, Vitest. Show me the plan before writing code.

## M1 · משתמשים ונתונים (2–3 ימים)

**תנאי קבלה:** הרשמה וכניסה ב-Supabase (Google, קישור קסם); migration עם הטבלאות של 03 שה-MVP צריך; RLS בכל טבלה; seed של `species`, `skills` ו-`action_types` מתוך `config/game-balance.json`; מסכי S1, S2.

> Implement milestone M1 from docs/07-BUILD-PLAN.md using docs/03-DATA-MODEL.md. Write the Supabase migration with RLS on every table, a seed script that reads config/game-balance.json, auth with Google and magic link, and screens S1–S2 from docs/02-SCREENS.md.

## M2 · לוגיקת המשחק (2–3 ימים)

**תנאי קבלה:** פונקציות טהורות ב-`lib/game/` עם בדיקות: חישוב חיות, שלבים וענפים, ירידת מדדי טיפוח ושינת חורף, נזק בקרב, בחירת מין למפגש. כיסוי בדיקות של 90% לפחות לתיקייה הזו.

> Implement milestone M2: pure functions in lib/game/ for every rule in docs/04-GAME-RULES.md, reading all numbers from config/game-balance.json. Write Vitest tests first, including the worked examples in 04 (36 and 47 damage, 3/10/25 actions per stage).

## M3 · פעולה ואימות (3–4 ימים)

**תנאי קבלה:** מסכים S4–S6; צילום בתוך האפליקציה; העלאה לדלי פרטי; שרשרת הבדיקות של 05 כ-server action (מקור, כפילויות, זמן ומיקום, Pl@ntNet, קוד ערכה, קוד אירוע); כל בדיקה נכתבת ל-`verifications`; חיות ומשאבים מוענקים בצד השרת בלבד; עבודה גם בלי רשת (תור מקומי).

> Implement milestone M3 following docs/05-VERIFICATION.md exactly. Pl@ntNet is called only from server code with process.env.PLANTNET_API_KEY. Show the Pl@ntNet credit on the result screen. Never trust XP or trust score sent from the client.

## M4 · מפגש, רוחות וטיפוח (3–4 ימים)

**תנאי קבלה:** מסכים S3, S7, S8, S9; מיני-משחק הזיהוי וניצנים; התפתחות וענפים; טיפוח עם משאבים ושלושה מדדים; שינת חורף; שעון רוח של עולשית; איורי placeholder מהקנבס.

> Implement milestone M4: screens S3, S7, S8, S9 from docs/02-SCREENS.md in the ink-and-manga style of docs/06-ART-DIRECTION.md, using lib/game/ for every rule.

## M5 · עצים, מפה ושיתוף (2–3 ימים)

**תנאי קבלה:** מסכים S10, S11, S15; עמוד עץ עם ציר זמן ורגעי שיא; קישור Leshy; כרטיס שיתוף בשני פורמטים; שיתוף דרך Web Share; קישורי הזמנה; מיקום מעוגל בכל תצוגה ציבורית.

> Implement milestone M5: trees, map, share cards and invites, per docs/02 and docs/05. Strip EXIF from every shared image and round public coordinates to about 1 km.

## M6 · חבורות ודו-קרב (3–4 ימים)

**תנאי קבלה:** מסכים S12, S13, S14, S16; יצירת חבורה והצטרפות; דו-קרב בסריקת QR בין שני טלפונים; מגבלה יומית; מדד הירוק הכפול; מחיקת חשבון ונתונים.

> Implement milestone M6: crews, QR duels, the double green index and settings, per docs/02 and docs/04. Duels never grant XP.

## M7 · ליטוש לפיילוט (2–3 ימים)

**תנאי קבלה:** בדיקת נגישות (AA); ביצועים (טעינת מסך הבית עד 2.5 שניות ב-4G); שאלון חיבור לטבע בכניסה ואחרי 8 שבועות; אנליטיקה בסיסית לפי מדדי ה-PRD; תוכן ליקוט ותכשירים שאושר על ידי מומחה.

## סדר הערכה

סך הכול כ-4 עד 5 שבועות עבודה עם קלוד קוד, בהנחה של כמה שעות ביום. זו הערכה גסה, שתתעדכן אחרי M0 ו-M1.
