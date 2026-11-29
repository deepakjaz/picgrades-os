# Setting up a client's own PicGrades (couple or photographer) — about 5 minutes

Step 116. For PicGrades staff and for any agent helping. Plain steps; follow them in order.

## The idea (Deepak's decisions, 29 Nov 2026)
- **The client's data lives in the client's own Google account from day one**, including during the trial. That covers their Sheet, their Apps Script, their Drive photos and the emails they send.
- **The website is one PicGrades website for everyone.** Each client's domain points to it, and `app/config.js` sends that domain to the client's own backend. Every update reaches everyone, and the screens stay PicGrades'.
- **PicGrades stays an editor of the client's Sheet** as a backup, and so we can update their Code.gs.
- **Both couples and photographers.** A photographer's one copy holds all their weddings; a couple's copy holds their wedding.

## What PicGrades prepares once (the master copy)
1. In PicGrades' Google Drive, make an empty Google Sheet named **PicGrades OS (copy me)**.
2. Extensions → Apps Script. Delete what is there, paste the whole `apps-script/Code.gs`, and Save. Name the project **PicGrades OS**.
   Then Project Settings (gear) → tick **Show "appsscript.json" manifest file in editor** → open `appsscript.json` → replace it with `apps-script/appsscript.json` from the repo → Save. This gives the copy its permissions and lets it publish itself.
3. Share the Sheet: General access → **Anyone with the link → Viewer**. This only lets people copy it; nobody can change ours.
4. Copy the Sheet's link and change the ending `/edit…` to **`/copy`**. That is the **copy link** we send to clients, for example:
   `https://docs.google.com/spreadsheets/d/<SHEET_ID>/copy`
5. Whenever Code.gs changes, paste the new version into this master too, so new clients get the latest.

## Setup — about 5 minutes (the client can do it alone, with the video)

### 1. Make your own copy (1 min)
- Sign in to **your own Gmail** in Chrome. Use the Gmail you will use for the wedding, not a work or school account.
- Open the **copy link** PicGrades sent → **Make a copy**. The copy is yours.

### 2. Switch on one Google setting (30 s, only once per Gmail)
- Open **script.google.com/home/usersettings** → **Google Apps Script API → On**.
- This lets Install publish your PicGrades for you. If you skip it, Install tells you and you do it then.

### 3. Install (3 min)
- In your copy: **PicGrades → Install (first time)**. If the menu doesn't show, reload the page.
- Google asks for permission the first time: Continue → choose your Gmail → *Google hasn't verified this app* → **Advanced → Go to PicGrades OS (unsafe)** → Allow. This is your own copy, so the warning is normal. Then run **Install** again.
- Answer three questions:
  1. Your name (or your studio name).
  2. **C** (couple) or **P** (photographer).
  3. **Your web address**, the ____ in ____.picgrades.in. Letters, numbers and dashes; for example `riya-arjun`.
     - Leave it empty and we use your names.
     - If it's taken, you get the next free one (`riya-arjun-2`, …) or a short form.
- Done. The box shows **Your PicGrades: https://riya-arjun.picgrades.in**. PicGrades gets an email about the new site.

### 4. Share your wedding photo folder (30 s)
- In Google Drive, right-click your wedding photo folder → **Share** → General access → **Anyone with the link → Viewer** → Done.
- Why: the gallery shows your photos straight from your Drive, so guests' phones need permission to see them.
- What it means: only someone who has the **folder link** can open the folder. The gallery never shows that link to guests, and nobody can change or delete your photos. You can switch it back any time (but then the gallery shows no photos).
- If you skip this, step 5 stops with: *"The folder is not shared publicly yet. In Drive: Share → General access → Anyone with the link → Viewer."*

### 5. Open it and make the wedding
- Open your address → Sign in with your Gmail (the code comes from your own Gmail) → make your wedding: paste your Drive folder link. It starts as a trial.
- Photos without event folders are grouped by photo time. In the Control Panel → **Events from photo time** you can name the groups, tap **Join with the one above** to put two together (same name = one event), or tick **All in one** for a small wedding.
- PicGrades can sign in on the same address with `adcmediaa@gmail.com` to help.

### What happens behind the scenes
- Install publishes the script as a web app by itself (Apps Script API).
- It tells PicGrades' backend the new site. PicGrades' **Sites** tab keeps address → web app link.
- The website, on `riya-arjun.picgrades.in`, asks PicGrades' backend once which backend that address uses, then remembers it.
- `*.picgrades.in` must point to the PicGrades Vercel project (a wildcard domain, set once, on Vercel Pro).

### If something goes wrong (or for nervous clients: do it on a call / AnyDesk)
- "One more switch" → step 2 wasn't done. Do it, then run Install again.
- "Could not publish" → Extensions → Apps Script → Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone) → copy the link → send it to PicGrades; we add it in the Sites tab.
- "Could not reach PicGrades" → the box shows the web app link; send it to PicGrades.

## Updating a client later
- **Code.gs:** open their Sheet (we are an editor) → Extensions → Apps Script → paste the new Code.gs → Save → back in the Sheet: **PicGrades → Install**. It republishes on the same link and keeps their address and data. (By hand: Deploy → Manage deployments → Edit → New version → Deploy.)
- **Screens:** nothing to do. They come from the PicGrades website.

## Good to know
- **Email limit:** a free Gmail can send only a limited number of emails a day (about 100). For a big wedding, login codes could reach it. If that happens, the codes stop until the next day.
- **They own it.** The Sheet is theirs, so they could change it, delete it or remove PicGrades as editor. That is the promise ("your data, never on our cloud"). PicGrades' control is the website and updates.
- **Trial end, plan and feature switches:** still in their Sheet for now. A check against PicGrades' own backend is planned (not built yet).
- **Never** ask for a client's password, and never copy their photos anywhere. If they can't do a step, use AnyDesk with them watching.

## Screenshots
Added after the first real setup. Please take screenshots of each step on that first client and send them; Claude will put them here.
