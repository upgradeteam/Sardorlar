# Sardor network: Firebase setup (free Spark plan, no card)

## Where you are now (project `sardorlar-aa0cf`, checked Dec 17)
- Done: project created (A), web app registered and its keys put in `config.js` (D).
- Looks done: the Firestore database exists, and Google sign-in seems to be on.
- Still to do, from zero:
  1. Open https://console.firebase.google.com and click the **sardorlar** project.
  2. Left menu **Build → Authentication → Sign-in method**. Check that **Email/Password** says *Enabled*. If not, click it, turn on the first switch, **Save**. Check that **Google** says *Enabled* too.
  3. Left menu **Build → Firestore Database → Rules** tab. (The rules file changed again on Dec 17 for the chat. If you pasted it before then, paste it again.) Select everything in the box and delete it. Open `firestore.rules`, copy all of it, paste it in, click **Publish**. (If you created the database in *test mode*, this step also stops it from closing itself after 30 days.)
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
- Open `admin.html`, click **Google orqali kirish** with your Gmail. You are super admin.
- To make someone admin: they register on the main page first. Then in **Adminlar** type their phone number → **Admin qilish**. **Olib tashlash** removes it.
- Phone numbers are typed by sardors and not checked by SMS, so give admin only to people you know.

## Test (demo) accounts
- In **Adminlar**, the super admin sees **Demo hisoblar: N** with two buttons: **Demo ma'lumotlarni yuklash** adds 1,563 test sardors, and **Hamma demo hisoblarni o'chirish** removes them all. Real sardors are never touched.
- When a real sardor registers with a number that a test account holds, that test account is removed automatically.
- Test accounts can't sign in, answer tasks or be made admin. The rules enforce this.

## Chat
- **Chat** tab on the sardor page and in the admin panel. Any registered sardor finds another by region, district, mahalla, direction, name or phone and writes one to one. The directory also has a **Yozish** button on each person.
- Only admins and the super admin can create a group, name it, and add or remove members. Members read and write in their groups.
- The rules enforce this: only members read or write a chat, nobody can write as someone else, messages can't be edited, test accounts can't send.
- Messages are up to 1,000 characters. A chat opens with its last 40 messages; older ones load with **Oldingi xabarlar**. Each person's list shows up to 100 chats, and a group holds up to 300 members.
- Chats need no extra setup in the console beyond pasting the rules.

## Limits on the free plan
- 50,000 reads and 20,000 writes per day, 1 GB data. Directory searches show up to 300 people at a time to stay inside this.
- Notifications show only while the site is open in the browser (true push needs the paid plan or a Telegram bot).
