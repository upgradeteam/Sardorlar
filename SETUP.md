# Sardor network: Firebase setup (free Spark plan, no card)

## Where you are now (project `sardorlar-aa0cf`, checked Dec 17)
- Done: project created (A), web app registered and its keys put in `config.js` (D).
- Looks done: the Firestore database exists, and Google sign-in seems to be on.
- Still to do, from zero:
  1. Open https://console.firebase.google.com and click the **sardorlar** project.
  2. Left menu **Build → Authentication → Sign-in method**. Check that **Email/Password** says *Enabled*. If not, click it, turn on the first switch, **Save**. Check that **Google** says *Enabled* too.
  3. Left menu **Build → Firestore Database → Rules** tab. (The rules file changed again on Dec 17 at about 1:20 PM for news, gender, privacy, the rating and the daily statistics. If you pasted it before then, paste it again, at the same time as the new site files go up on GitHub: the new rules block sign-up, profile saving and task answers on the old site files.) Select everything in the box and delete it. Open `firestore.rules`, copy all of it, paste it in, click **Publish**. (If you created the database in *test mode*, this step also stops it from closing itself after 30 days.)
  4. After we choose where the site lives: **Authentication → Settings → Authorized domains → Add domain**, and add the site's address. Until then, sign-in only works on `localhost` and `sardorlar-aa0cf.firebaseapp.com`.

The full steps from the start are below for reference.

## A. Create the project
1. Open https://console.firebase.google.com and sign in with your Gmail (the super admin one).
2. Click **Create a project** (or **Add project**). Name it `sardorlar`. Click **Continue**.
3. Turn **off** Google Analytics. Click **Create project**, wait, then **Continue**.

## B. Turn on sign-in
4. Left menu: **Build → Authentication → Get started**.
5. Tab **Sign-in method** → click **Email/Password** → turn on the first switch → **Save**.
6. Click **Add new provider** → **Google** → turn on **Enable** → pick your Gmail as support email → **Save**.

## C. Create the database and paste the rules
7. Left menu: **Build → Firestore Database → Create database**.
8. Location: pick one in Europe (for example `eur3` or `europe-west`) → **Next** → **Start in production mode** → **Create**.
9. Open the **Rules** tab, delete everything there, paste the whole `firestore.rules` file, click **Publish**.
   The super admin email is on one line near the top (`superEmail`). Change only that line if it ever changes.

## D. Connect the site
10. Click the gear icon next to **Project Overview** → **Project settings** → scroll to **Your apps** → click the **</>** (Web) icon.
11. Nickname `sardor-web`, leave Hosting unticked, click **Register app**.
12. Copy the `firebaseConfig = { ... }` block and send it to Claude (or put it in `config.js` in place of `null`).

## E. Put it online (after you decide where)
- The site needs a real web address. Like AntiCrime, it can go on GitHub Pages (a public repository) or Firebase Hosting.
- After it has an address: **Authentication → Settings → Authorized domains → Add domain** and add that address (e.g. `upgradeteam.github.io`).

## F. First use
- Open `admin.html`, click **Google orqali kirish** with your Gmail. You are super admin. On the main site, admins and the super admin also see an **Admin panel** button at the top.
- If the admin panel says the rules aren't published, paste `firestore.rules` in **Firestore Database → Rules** and click **Publish**, then reload.
- To make someone admin: they register on the main page first. Then in **Adminlar** type their phone number → **Admin qilish**. **Olib tashlash** removes it.
- Phone numbers are typed by sardors and not checked by SMS, so give admin only to people you know.

## Test (demo) accounts
- In **Adminlar**, the super admin sees **Demo hisoblar: N** with two buttons: **Demo ma'lumotlarni yuklash** adds 915 test sardors (about 100 across the other regions, every region gets some, the rest in Fergana), and **Hamma demo hisoblarni o'chirish** removes them all. Real sardors are never touched.
- Test sardors' numbers are stored masked, like `+998 90 *** ** 56`. No full number is saved, so nobody's real number is shown and the site never makes them a call link. Their ids are `demo_0001` to `demo_0915`.
- Loading first deletes any older test sardors (including the earlier 1,563 with full numbers), then adds the 915, then recounts the statistics.
- Test accounts can't sign in, answer tasks or be made admin. The rules enforce this.

## Chat
- **Chat** tab on the sardor page and in the admin panel. Any registered sardor finds another by region, district, mahalla, direction, name or phone and writes one to one. The directory also has a **Yozish** button on each person.
- Only admins and the super admin can create a group, name it, and add or remove members. Members read and write in their groups.
- The rules enforce this: only members read or write a chat, nobody can write as someone else, messages can't be edited, test accounts can't send.
- Messages are up to 1,000 characters. A chat opens with its last 40 messages; older ones load with **Oldingi xabarlar**. Each person's list shows up to 100 chats, and a group holds up to 300 members.
- Chats need no extra setup in the console beyond pasting the rules.

## Settings (gear at the top right)
- Day/night mode (or follow the phone), font size, and for sardors: hide my phone and/or Telegram from the directory, change phone number, edit profile, sign out.
- Hidden numbers are hidden from other sardors only. Admins and the super admin still see them.
- A new number must be free; if a test account holds it, that test account is removed.
- Gender (O'g'il bola / Qiz bola) is now required. Sardors who registered before must choose it once in their profile before they can save changes.

## News (Yangiliklar)
- Admins and the super admin post news in the admin panel: title, text up to 2,000 characters, optional https link. Each admin edits and deletes their own posts; the super admin can delete any.
- Every registered sardor reads the feed, newest first, 20 at a time. Test accounts can't post. No pictures (the free plan has no file storage).

## Rating and statistics (Reyting)
- Rating basis: the number of tasks answered "Bajarildi", with the completion rate beside it (done ÷ answered). Lists: best sardor, mahalla, district/city, region and direction.
- Ulush: boys/girls share, sardors per direction, per region, and per district/city (tap a region).
- The numbers update by themselves once a day: the first time any admin opens the admin panel after midnight (Tashkent time), it recounts in the background and saves that day's copy. If two admins open it at once, only one recounts. The free plan has no timers, so on a day when no admin opens the panel, the numbers stay at the last day's.
- The Ulush tab shows charts: boys/girls ring chart, today vs yesterday, and line charts for the last days. The comparison starts the day after the first count.
- Test sardors are counted like real ones, and loading or deleting them recounts at once.
- The super admin can still press **Statistikani yangilash** to recount now. With about 1,500 sardors one recount costs about 9,000 reads, well inside the free 50,000 a day.
- If the first recount on the live site shows an error that mentions an index, it includes a link: open it, click **Create index**, wait a few minutes and reload. This could not be tested from here.

## Replacing the test sardors on the live site (1,563 → 915)
1. Wait until the new site files are on GitHub Pages (open the site and pull down to refresh).
2. Open `admin.html`, sign in with Google as the super admin.
3. Go to **Adminlar** and press **Demo ma'lumotlarni yuklash**, then confirm.
4. It shows "Eskilari o'chirilmoqda" while it removes the old 1,563, then loads the 915. Keep the page open until **Demo hisoblar: 915** shows. Statistics recount by themselves.

## Menda muammo bor (problem reports)
- A sardor opens it from the tasks page tile, the **Yana** menu or Settings, picks the type, writes the street and the problem, and can add a Telegram post link as proof (no photos on the free plan).
- The sardor sees their own reports with the status and the admin's answer.
- Admins open **Muammolar** in the admin panel: filter by status, region and type, set the status (yangi / ko'rib chiqilmoqda / hal qilindi), write an answer the sardor sees, download a CSV, or open a printable "kundalik" log with dates.
- Only the sardor and admins can read a report. The rules enforce this.

## Eko aksiyalar (eco events with QR check-in)
- Any sardor can announce an event: name, place, optional phone location (shown as an OpenStreetMap link), date, time and how many volunteers are needed. Others press **Yozilaman** and see how many spots are left.
- On the day, the organizer opens the event and presses **QR kodni ko'rsatish**. Volunteers scan it with the phone camera, which opens the site and confirms they came. There is also an 8-letter code to type by hand.
- The code changes every minute and each one works for 2 minutes, so a photo sent to someone at home soon stops working. Each person can check in once per event, only if they signed up. The rules enforce all of this.
- Limits: an organizer could still read the code out to someone who isn't there, and the phone's clock must be roughly right. Treat the count as reliable, not as proof.
- Each confirmed check-in adds to the **Eko** ranking on the Reyting page and to 5 eco trophies (first event, 5 events, 20 events, organized one, organized five). 20 events puts a sardor on the recommendation letter candidate list.
- Admins see all events under **Eko aksiyalar** in the admin panel, with who signed up and who came, and can delete an event.
- The QR picture is drawn by a small free library loaded from cdnjs (with jsdelivr as backup).

## Achievements (Yutuqlarim)
- 24 trophies in four levels: bronze, silver, gold and legend. Earned ones shine in colour, the rest are grey. Tapping one shows how to earn it and how much is left (for example "Yana 4 kun ketma-ket kiring").
- They count: registration, login days and days in a row (Tashkent day, checked against the server clock, written at most once a day), tasks done and answered, never skipping a task, being among the first 10 to finish a task, and the republic rating.
- Hard trophies (50+ tasks done, 30+ days in a row, 5 times in the first 10, or 1st place in the rating) put the sardor on the **Tavsiyanoma** page of the admin panel. The site only lists them: leadership decides and signs the letters. Test (demo) sardors are never listed.
- Opened from **Yana** in the bottom bar, the tiles on the Topshiriqlar page, or settings.

## Districts (Tumanlar)
- Its own page under **Yana** and in the admin panel. Each district's team score is the tasks its sardors finished, with the average per sardor beside it (average sorting counts districts with at least 5 sardors). Whole country or one region. Built from the daily statistics, so it costs no extra reads.

## Lessons (Darslar)
- Nine fields, one page each. Until lessons are added each page says "Kurslar tez orada yuklanadi".
- To add lessons, open `lessons.js` and write them into `LESSONS`, for example:
  `'Mutolaa': [ { title: "1-dars. Kitob tanlash", text: "Dars matni...", video: "https://youtu.be/..." } ],`
  `video` and `link` are optional and must start with https://.

## Limits on the free plan
- 50,000 reads and 20,000 writes per day, 1 GB data. Directory searches show up to 300 people at a time to stay inside this.
- Notifications show only while the site is open in the browser (true push needs the paid plan or a Telegram bot).
