# New Sewadar Registration

Digital version of the RSSB Bengaluru Centre **Application for Sewa** form. It tracks every application through the
approval workflow, captures signatures and photos, and prints a filled copy of the paper form.

## Run it

```powershell
npm install
npm run dev          # http://localhost:5173 (also shown on your LAN IP for phones on the same Wi-Fi)
npm run build        # production build in dist/
npm run deploy       # build and publish to GitHub Pages (gh-pages branch)
```

Test site: https://manishranjan007.github.io/NewSewadarRegistration/ (data is stored in each tester's own browser during the demo).

Open the project folder in VS Code. Recommended extensions: ESLint/Oxc, Prettier.

## Workflow

Every application gets an auto-incremented **Form No.** (set the starting number in **Settings**). It then moves through:

| # | Step | Filled by | Captured |
|---|------|-----------|----------|
| 1 | Applicant details | Sewadar | All personal details from the form + signature. Addresses are split into Line 1, Line 2 (optional), City, State/UT (dropdown) and Pincode; languages are captured as *To read/write*, *To speak*, *To understand* (all required). Previous sewa (Dept., Centre, Year) is required; enter `NA` (or click *No previous sewa*) if none |
| 2 | Sponsor | Sponsor | Name, department, badge no. (`M`/`F` + 4 digits), relationship, initiated, known since (number + months/years, minimum 6 months) + signature. Tick **Relocated** (sewadar moved from another centre, NOC requested) to make sponsor details optional — all or nothing: if any sponsor field or the signature is entered, every sponsor field becomes required (a **Clear sponsor details** button empties them); a **Details** box (required) then records the previous centre, old badge, NOC status etc. |
| 3 | Documents & photo | Sewa Samiti desk | Passport photo, photo ID (Aadhaar), address proof, Current Photo (camera or upload), optional additional documents (multiple, e.g. NOC). Each has a comments box. Max 2 MB per file (photos are compressed automatically) |
| 4 | Sewa Samiti review | HOD Sewa Samiti | Form No. (editable, must be unique), documents received, remarks, department allotted, HOD (from the centre's list) + signature (can reject) |
| 5 | Badge number | Office | Badge no. (`M`/`F` + 4 digits, must match the applicant's gender, unique), area, centre (after entry in the main sewadar system) |
| 6 | Final approval | Authorized Signatory | Name, remarks + signature (can reject) |

- Each step is validated before it can be completed. Drafts can be saved at any time.
- Completed steps can still be edited (changes are re-validated and logged in the history with the user's name).
- **Sewa Samiti review** and **Final approval** show the application in the print-form layout (same shape as the paper
  form: logo, centre address, current photo, all fields and signatures) followed by a **Documents** section of clickable
  thumbnails. Sewa Samiti review shows it above the review form; Final approval opens it from **Review application**, and the
  signatory must click **Mark as reviewed** before approving.
- Documents open in a built-in viewer (images and PDFs) with *Open in new tab* / *Download*.
- Completed/rejected applications are read-only until **Reopen**.
- **Reject** (Sewa Samiti review or Final approval) asks for a reason, which is added as `Rejected: <reason>` to that
  step's **Remarks** and to History. Reopening removes the line from Remarks (History keeps it).
- The **Applications** list has **Pending** (default), **Completed**, **Rejected** and **All** tabs with counts. Inside
  Pending, chips filter by the current step. The selected tab is remembered for the browser session.
- **Print / view form** renders the filled form in the original paper layout (RSSB logo under the form number) plus a page with the attached documents and their comments.
  Split addresses are printed on one line as before; the stored data (and backup JSON) keeps the separate fields.

## Logins and access

- There is no self-registration. A temporary admin account (**admin** / **admin**) is created automatically on a device
  that has no users. Sign in with it, create your own admin account, then delete `admin` (or remove `DEFAULT_ADMIN`
  in `src/auth.ts` before going live).
- **Admin**: full access, including **Users** (user management), **Settings** (template, form number, backup) and deleting applications.
- **User**: can create, fill, review, approve, reject and reopen applications; cannot open Users, Settings or delete.
- Only admins manage users, in **Users** (add, assign access level, disable, reset password, delete).

## Settings > Template (admin only)

- **Centres**: each centre has a name, address, default **Area** (initially `B1`), a list of **HOD Sewa Samiti** and an
  **Authorized Signatory**. The name is printed as "RADHA SOAMI SATSANG BEAS, &lt;CENTRE&gt;" with the address underneath
  (one line per line in the address box). The first centre is the default; **Centre** in the Badge step is chosen from
  this list and decides the header/footer printed on the form.
- **HOD Sewa Samiti**: the first in the list is the default; the Sewa Samiti review step offers the list as a dropdown.
- **Saved signatures** (optional) for each HOD and the Authorized Signatory. On the review/approval steps a
  **Use saved signature** button applies it in one click (recorded as "Applied from saved signature").
  Fingerprint confirmation (WebAuthn / Windows Hello / Android biometrics) is planned with the server backend.
- Old data (single address text, Transfer, free-text "known since", global HOD/signatory/area) is migrated automatically.

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| UI | React + TypeScript + Vite | Fast, typed, huge ecosystem, works in VS Code out of the box |
| Mobile / Android | Responsive **PWA** (installable from Chrome via *Add to Home screen*) | One codebase for website and Android. If a Play Store / native APK is needed later, wrap the same build with **Capacitor** (`npx cap add android`) |
| Signatures | `signature_pad` | Smooth finger/stylus signing on phones and tablets |
| Camera | `getUserMedia` (live camera) with fallback to the phone's native camera picker | Works on Android and desktop webcams |
| Demo storage | IndexedDB (via Dexie) | `localStorage` is limited to ~5 MB, too small for photos and signatures. IndexedDB stores hundreds of MB |
| Production storage | ASP.NET Core Web API + SQL Server (see `docs/sqlserver-schema.sql`) | Fits your existing SQL Server; adds central storage, login and roles |

### Code layout

```
src/
  types.ts                  Data model (mirrors the paper form) and workflow steps
  workflow.ts               Validation rules per step
  data/repository.ts        Storage interface used by the UI
  data/indexedDbRepository.ts  Demo implementation (browser IndexedDB)
  data/index.ts             Selects the active repository (swap to the API here)
  auth.ts / AuthProvider.tsx  Demo login, session and roles (admin / user)
  components/               Form fields, signature pad, upload/camera, document viewer, application summary
  steps/                    One component per workflow step
  pages/                    Login, dashboard, application workflow, print view, settings (template, users)
```

## Demo limitations

- Data is stored **only in the browser/device in use**. Use **Settings > Export backup** to save or move data
  (backups include users and the template).
- Logins are checked **in the browser only** (passwords are salted + hashed). This is fine for a demo but is not real
  security: anyone with access to the device's browser storage could bypass it. Real enforcement comes with the server API.
- Live camera needs HTTPS or `localhost`. Over plain HTTP on a phone, the **Camera** button opens the phone's camera app instead.

## Next phase (after the demo)

1. **API**: ASP.NET Core Web API project with EF Core targeting SQL Server, using the schema in `docs/sqlserver-schema.sql`.
   Implement `ApplicationRepository` with `fetch` calls and switch to it in `src/data/index.ts`.
2. **Form number**: use the SQL Server `SEQUENCE` so numbers stay unique across devices.
3. **Login and roles**: move authentication to the API (ASP.NET Core Identity or Windows/AD login) with the same
   admin/user roles; optionally add per-step roles (HOD Sewa Samiti, Office, Authorized Signatory).
4. **Files**: store documents in SQL `VARBINARY(MAX)` or Azure Blob/file share with the path in SQL.
5. **Android**: install the PWA, or package with Capacitor for an APK.
6. **Hosting**: IIS or Azure App Service with HTTPS (required for the live camera on phones).
