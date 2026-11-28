# Setting up a client's own PicGrades (couple or photographer) — about 30 minutes

Step 116. For PicGrades staff and for any agent helping. Plain steps; follow them in order.

## The idea (Deepak's decisions, 29 Nov 2026)
- **The client's data lives in the client's own Google account from day one**, including during the trial. That covers their Sheet, their Apps Script, their Drive photos and the emails they send.
- **The website is one PicGrades website for everyone.** Each client's domain points to it, and `app/config.js` sends that domain to the client's own backend. Every update reaches everyone, and the screens stay PicGrades'.
- **PicGrades stays an editor of the client's Sheet** as a backup, and so we can update their Code.gs.
- **Both couples and photographers.** A photographer's one copy holds all their weddings; a couple's copy holds their wedding.

## What PicGrades prepares once (the master copy)
1. In PicGrades' Google Drive, make an empty Google Sheet named **PicGrades OS (copy me)**.
2. Extensions → Apps Script. Delete what is there, paste the whole `apps-script/Code.gs`, and Save. Name the project **PicGrades OS**.
3. Share the Sheet: General access → **Anyone with the link → Viewer**. This only lets people copy it; nobody can change ours.
4. Copy the Sheet's link and change the ending `/edit…` to **`/copy`**. That is the **copy link** we send to clients, for example:
   `https://docs.google.com/spreadsheets/d/<SHEET_ID>/copy`
5. Whenever Code.gs changes, paste the new version into this master too, so new clients get the latest.

## Setup with the client (on a call, or by AnyDesk if needed)

### 1. The client makes their own copy (2 min)
- The client signs in to **their own Gmail** in Chrome. Best is the Gmail they will use for the wedding, not a work or school account.
- They open the **copy link** → **Make a copy**. Google gives them their own Sheet with the script inside, and they are the owner.

### 2. Install (5 min)
- In their copy, after a few seconds a **PicGrades** menu appears (next to Help). If it doesn't, reload the page.
- **PicGrades → Install (first time).**
- Google asks for permission the first time:
  1. *Authorization required* → Continue → choose their Gmail.
  2. *Google hasn't verified this app* → **Advanced** → **Go to PicGrades OS (unsafe)**. This is their own copy, so the warning is normal.
  3. Allow.
- Run **PicGrades → Install** again if it stopped at the permission step.
- Answer two questions: **their name** (or their studio name), and **C** (couple) or **P** (photographer).
- A box lists what was done:
  - ✓ Tabs ready
  - ✓ Settings ready
  - ✓ Your account … and PicGrades for support
  - ✓ PicGrades can edit this Sheet
  - ✓ Nightly clean-up on
  - ✓ Test email sent
- They check their Gmail for the **"PicGrades is installed"** email.

### 3. Publish the backend (5 min)
- Extensions → Apps Script → **Deploy → New deployment**.
- Click the gear icon → **Web app**.
  - Description: `PicGrades`
  - Execute as: **Me**
  - Who has access: **Anyone**
- **Deploy** → Authorize if asked (same steps as above) → copy the **Web app URL**, which ends in `/exec`.
- They send that link to PicGrades on WhatsApp.

### 4. PicGrades connects the website (10 min)
1. **Domain.** For now a free subdomain: `<names>.picgrades.in` (for example `riya-arjun.picgrades.in`). Their own domain comes only after they pay; it is bought in their name, at cost plus about ₹100.
2. In **Vercel** → the picgrades-os project → Settings → Domains → add the domain.
3. In the repo, `app/config.js` → add one line in `PG_SITES`:
   `'riya-arjun.picgrades.in': 'https://script.google.com/macros/s/…/exec',`
   Open a PR. When Deepak merges it, Vercel publishes it.
4. Open `https://riya-arjun.picgrades.in` → it should open without errors.

### 5. First sign-in and the wedding (10 min)
- The client opens their domain → Sign in with their Gmail. The 6-digit code comes from their own Gmail.
- They make their wedding from the app as usual: paste their Drive folder link. It starts as a **trial** (30 days, up to 500 photos for non-staff).
- PicGrades can sign in on the same domain with `adcmediaa@gmail.com` to help. Install added PicGrades as support staff.

## Updating a client later
- **Code.gs:** open their Sheet (we are an editor) → Extensions → Apps Script → paste the new Code.gs → **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.** The link stays the same.
- **Screens:** nothing to do. They come from the PicGrades website.

## Good to know
- **Email limit:** a free Gmail can send only a limited number of emails a day (about 100). For a big wedding, login codes could reach it. If that happens, the codes stop until the next day.
- **They own it.** The Sheet is theirs, so they could change it, delete it or remove PicGrades as editor. That is the promise ("your data, never on our cloud"). PicGrades' control is the website and updates.
- **Trial end, plan and feature switches:** still in their Sheet for now. A check against PicGrades' own backend is planned (not built yet).
- **Never** ask for a client's password, and never copy their photos anywhere. If they can't do a step, use AnyDesk with them watching.

## Screenshots
Added after the first real setup. Please take screenshots of each step on that first client and send them; Claude will put them here.
