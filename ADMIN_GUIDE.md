# Admin Guide — Managing Rooms & Analytics (multi-admin, cloud)

This is how a City Hall staff member (not the developer) updates the map and reads analytics on the **live site** — no git, no laptop, no code.

---

## 1. Enter admin mode

1. Open **`https://penaranda-dissertation.vercel.app/?staff=1`** (bookmark it), or tap **Map editor** at the top of the analytics page. Citizens never see a staff button; `?staff=1` shows it for that browser tab, even after a reload. `?staff=0` hides it again.
2. Tap the **🔧** button (bottom-left).
3. Enter the **staff PIN**. It is checked by the server (`api/adminauth.js`) and is no longer written into `app.js`, so it cannot be read from the page source.
4. The full editor appears. Tap **🔧** again to return to the citizen view. (The view is never remembered — every reload returns to the citizen chat, which is kiosk-safe.)

**One-time setup (developer):** add `ADMIN_PIN` to the Vercel environment variables and redeploy. Until you do, the previous PIN `2024` keeps working and a warning is logged to the browser console, so nobody is locked out mid-deployment.

> Two access secrets, two jobs:
> - **Staff PIN** — unlocks the *editor UI* on a device. A deterrent, not a wall: the editor is a CSS class, so someone with devtools can still reveal it. That alone changes nothing, because every write is checked server-side.
> - **Publish token** (`MAP_ADMIN_TOKEN`, set in Vercel) — authorizes *writing the shared map*. This is the real control. Without it, edits stay on that one device. It is held only for the browser tab and is cleared when you leave the editor.

---

## 2. Make / edit / update rooms

All editing happens in admin mode:

| Task | How |
|---|---|
| **Make a room / walls / doors / stairs** | **Walls** → pick Paint type (Wall / Door / Stair / Erase) → drag on the grid. |
| **Name / place an office** | **Offices** → pick the office, then tap its spot on the map (section 7). |
| **Move / rotate / delete a block** | **Select** → drag a region → use the toolbar (CW/CCW/Move/Delete). |
| **Copy a floor's shell to another floor** | More ▾ → **Duplicate floor**. **Undo** on the floor it copied onto puts that floor back. |
| **Rename a floor** | Hidden from the bar since Nov 2026 (the floor names are set). Ask the developer. |
| **Switch floors** | ▲ / ▼ in the floor selector. |
| **Undo / Redo** | Covers walls, doors, stairs, Select and stamps, **one floor at a time**: switching floors gives that floor its own history. Office spots, desks and services are not in Undo; each sheet has its own Save and Remove. |

Edits auto-save to **that device's** browser. To make them appear on **everyone's** device, publish (next step).

---

## 3. Publish to all devices (the important part)

Your edits are **saved on your device only** until you publish. Nothing a citizen sees changes before that.

1. Make your edits in admin mode. An amber **"Unpublished changes"** badge appears in the header the moment your map differs from the live one, and tells you which version citizens are still on.
2. *(Optional but recommended)* More ▾ → **Preview as citizen** to see exactly what a visitor gets, including your unpublished edits. Tap the chip at the bottom to return to the editor — no PIN needed.
3. Press **Publish** on the bar (on a phone: ⋯, then **Publish** at the top).
4. You are shown **what will change** in plain language before anything happens — for example *"14 wall/door/stair cells changed — Ground Floor (11), 2nd Floor (3); 2 rooms moved or renamed"*. If nothing differs, it tells you and stops.
5. Give your **name or office** the first time. It is recorded with every publish so the team can see who changed what.
6. Enter the **publish token** the first time in each browser tab.
7. Confirm. You'll see "Published as version N."
8. Other devices pick it up **on their next reload**.

What gets published: every floor's walls/doors/stairs, all stamp placements/labels, and floor names. Citizens are never teleported — a published update refreshes the map without moving anyone mid-route.

### If someone else published while you were editing

The system refuses to silently overwrite their work. You are told who published, when, and asked to choose:

- **keep** — publish yours over theirs
- **discard** — throw away your edits and take theirs
- **cancel** — do nothing for now

This also protects you in the other direction: if a colleague is editing while you publish, their next publish will warn them rather than wipe yours.

### Undoing a bad publish

More ▾ → **Version history** lists the last 10 published versions with who published each and when. **Restore** puts any of them back.

Restoring publishes the old map as a *new* version, so nothing is ever deleted and a restore can itself be undone.

### Discarding your own unpublished edits

Tap **Revert** inside the amber badge. Your device reloads the live map and your local changes are discarded. Anything already published is unaffected.

> If you have unpublished edits and a colleague publishes, your device will **keep your edits** rather than overwrite them on reload. Publish or Revert when you're ready.

**One-time setup (developer):** in the Vercel project → Settings → Environment Variables, add `MAP_ADMIN_TOKEN` (a strong password) and redeploy. Until it's set, Publish is refused (fail-closed) so nobody can overwrite the shared map anonymously. Storage reuses the existing `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.

---

## 4. Check analytics

**One-time setup (developer): set `ADMIN_PIN` in Vercel.** Go to Project, then Settings, then Environment Variables, add `ADMIN_PIN` with a PIN of 6 or more digits, then redeploy. Until you do, the dashboard stays locked and says so. The old default PIN was once in the public source, so it never opens the dashboard.

- Open **`https://penaranda-dissertation.vercel.app/admin.html`** on a phone or a computer, and enter the staff PIN. From the map editor: More ▾ → **Analytics** (opens in a new tab). Sign-in lasts 8 hours on that browser. **Sign out** is at the bottom of the menu.
- After 10 wrong PINs from one connection, it waits 15 minutes before accepting another try.
- All times are **Manila time**. Pick the range at the top: 7 days, 30 days, All time or Custom. On a phone, tap the range button. **Questions CSV** and **Routes CSV** download the rows in that range.
- **Pages:**
  - **Overview:** questions asked (typed vs chip taps), the median answer time, routes that arrived, the median time to arrive, the busiest time, a weekday-by-hour heatmap, the top offices, recent questions and answer times.
  - **Questions:** every question, newest first, searchable and filterable by office, language and kind of answer (service, where-is, out of scope, didn't understand). It also shows how often the assistant asked to clarify. **Remove** takes one question out of the log.
  - **Hot times:** the full heatmap, the 10 busiest slots and questions per day.
  - **Speed:** answer times (median, 95th percentile, histogram) and time to arrive.
  - **Routes:** how routes ended (arrived, closed early, no ending recorded), the top destinations, re-scans and "I'm already here".
  - **Data:**
    - **Download backup** saves both logs as a JSON file.
    - **Reset analytics** downloads a backup first, then asks you to type `RESET`. It moves the logs into an archive; nothing is deleted. The last 5 resets are kept, each with Download and Restore.
- Any figure from fewer than 30 events is tagged **Small sample**.
- The citizen chat's suggested chips come from a public view that holds service names and counts only. Everything else needs the PIN.

---

## 5. Generate QR anchors (for accurate positioning)

Admin → More ▾ → **Make a QR sign** → enter floor/row/col → **Save PNG** → print → post on the wall at that spot. Citizens scan it with their **normal camera** to set their location. See `QR_ANCHOR_PLAN.md` for which coordinates to use and why.

---

## 6. Roles & limits (current)

- **Single shared PIN + single publish token.** Fine for a small admin team. Each publish records the name you gave, the timestamp and the version, so you can see *who* changed the map — but because the token is shared, that name is self-declared, not authenticated. Per-admin accounts are a future enhancement.
- **Publish is explicit** (a button), not automatic — so half-finished edits never go live by accident.
- **Concurrent edits are detected, not prevented.** Two admins can edit at once; whoever publishes second is warned and must choose. There is no locking.
- **History keeps the last 10 versions.** Older ones are dropped. For a permanent archive, use Export Floors.
- **The staff PIN is a deterrent, not a security boundary.** It keeps the editor out of casual reach. Data safety rests on `MAP_ADMIN_TOKEN`, which is verified server-side and never sent to the browser.
- The old **Export / Deploy Floors** (git bake-and-push) still exists for the developer but is **not needed** by staff anymore; cloud Publish replaces it for day-to-day room changes.

---

## 7. Offices, desks and services

Offices, their services and their requirements are placed on the map as **office spots** and **desks**. Everything you pick comes from the Citizen's Charter, so the chat and the map always agree. Like every other map edit, nothing here reaches citizens until you publish (section 3).

### Move the old markers (one time)

When you open the editor on a map that still uses the old office markers, a banner says: *"This map still uses the old office markers. Move them to office spots now? Nothing changes for citizens until you publish."*

- Tap **Move them**. Each old marker becomes an office spot.
- Tap **Not now** to hide the banner for this session. It comes back next time.
- Offices mode opens only after the move. Tapping **Offices** before then shows this banner again instead.
- Open the **Offices** panel afterwards. **Check these** lists markers that could not be matched to one office. Tap one to see it on the map, then fix it with the spot sheet below.

### Open Offices mode

Tap **Offices** (in the bar along the bottom on a phone, or in the header on a computer). Tap it again to leave. The **Offices** panel shows three lists:

- **Check these**: markers that need a person to decide.
- **Not on the map yet**: Charter offices that have no spot or desk.
- **Still here?**: desks nobody has confirmed for 30 days.

### Assign an office to a spot

1. In Offices mode, tap a spot on the map. To make a new one, tap an empty square and choose **Add a spot here**.
2. Choose **Assign an office** and start typing in **Office**. Tap the office in the list that appears.
3. Under **Services**, tap **Add a service** and pick from the list. Tap a service chip to see its requirements.
4. Tap **Save**.

If that office already has other spots, Save asks *"... is also at ... Keep it there too?"*: tap **OK** to keep it there too (an office with several windows), or **Cancel** to move it, which returns those other spots to **No office yet**.

If you type something and nothing appears, the message says *"Not in the Charter. Only items in the Citizen's Charter can be added. If the office now asks for this, the Charter has to be updated first."* Offices, services and requirements cannot be invented here.

To change the position, tap **Move**, then tap the new place. **Remove** deletes the spot after you confirm.

### Other place

For somewhere that is not a Charter office (for example a session hall), choose **Other place** and type its name. An other place has no services. Choose **No office yet** if you want the spot to show that wording until it is decided.

### Services and requirements

- Pick a service chip to open its **Requirements**. Tap the **x** on a requirement to remove it. It moves to **Removed**, where **Put back** restores it. Use **Add a requirement** to add one from the Charter.
- A note on the sheet says: *"These requirements apply to this service everywhere this office offers it."* So a change made at one spot or desk applies to that service at the office's other spots and desks too.
- **From the Citizen's Charter:** links to the page the requirements come from.
- Requirements you remove are hidden from citizens in the chat too, once you publish.

### Desks

A desk is a table in a corridor that serves one office, such as OSCA in front of CSWD.

1. In Offices mode, tap an empty corridor square and choose **Add desk here**.
2. Under **Whose desk is this?** choose **The office behind it** (the office the desk stands in front of) or **Another office** (then type and pick the office).
3. Tick the **Services at this desk**.
4. Use **Smaller** or **Larger** to set the desk size.
5. Tap **Save**.

If the desk would block the way to an office, a warning says *"This desk blocks the way to ... Save anyway?"* Tap **Go back** to change the size or position, or **Save anyway** if the walkway is still fine. **Remove desk** takes it off the map after you confirm.

### Still here?

Desks are not permanent, so a desk that has not been confirmed for 30 days appears under **Still here?** in the Offices panel. For each one:

- **Confirm**: the desk is still there. The 30 days start again.
- **Remove**: the desk is gone. It is taken off the map.

Tap the desk's name to see it on the map first.

### Publishing

All of the above are map edits, so the amber **Unpublished changes** badge appears. Use **Publish** on the bar, as in section 3. To try it safely first, use **Preview as citizen**.

---

## 8. For the developer

Regression tests for the publishing logic (conflict detection, rollback, auth) run against a fake Redis, so they never touch live data:

```bash
node tools/test_admin_publishing.js .
```

### Testing on a preview deployment

A Vercel preview shares the project's Redis database with the live site. Two environment variables keep the two apart (set them for the **Preview** environment only):

- `WF_KEY_PREFIX`: for example `pv1:`. Every key the preview reads or writes (map, history, query and navigation logs, archives) is stored under this prefix, so the live map and logs are never touched.
- `VERCEL_ENV`: set by Vercel itself (`preview` or `production`). Do not set it by hand.

If a preview runs without `WF_KEY_PREFIX`, it refuses to publish the map (HTTP 503 naming `WF_KEY_PREFIX`) and skips writing query and navigation logs, rather than risk the live data. A prefixed preview starts empty: publish a map there first to try the editor.
