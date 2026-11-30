export const STEPS = [
  { key: 'Applicant', label: 'Applicant details', who: 'Sewadar (applicant)' },
  { key: 'Sponsor', label: 'Sponsor', who: 'Sponsor' },
  { key: 'Documents', label: 'Documents & photo', who: 'Sewa Samiti desk' },
  { key: 'Review', label: 'Sewa Samiti review', who: 'HOD Sewa Samiti' },
  { key: 'Badge', label: 'Badge number', who: 'Office (after entry in main system)' },
  { key: 'Approval', label: 'Final approval', who: 'Authorized Signatory' },
] as const;

export type StepKey = (typeof STEPS)[number]['key'];
export type Status = StepKey | 'Completed' | 'Rejected';

export interface Signature {
  dataUrl: string;
  signedAt: string;
  uploaded?: boolean;
  /** Applied from the saved signature in Settings → Template. */
  saved?: boolean;
}

export interface Address {
  /** Flat no., building (mandatory for residence). */
  line1: string;
  /** Street (optional). */
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export const emptyAddress = (): Address => ({ line1: '', line2: '', city: '', state: '', pincode: '' });

export const isAddressEmpty = (a?: Address) => !a || !Object.values(a).some((v) => v.trim());

/** Single line used on the printed form and summaries. */
export const formatAddress = (a?: Address) =>
  a ? [a.line1, a.line2, a.city, [a.state, a.pincode].filter((x) => x.trim()).join(' – ')].filter((x) => x.trim()).join(', ') : '';

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  // Union territories
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
] as const;

export interface Attachment {
  name: string;
  type: string;
  dataUrl: string;
  addedAt: string;
}

export interface Applicant {
  firstName: string;
  middleName: string;
  lastName: string;
  relationType: '' | 'S/O' | 'D/O' | 'W/O';
  relationName: string;
  aadhaarNo: string;
  dob: string;
  gender: '' | 'Male' | 'Female';
  married: '' | 'Yes' | 'No';
  bloodGroup: string;
  qualification: string;
  occupation: string;
  natureOfWork: string;
  residenceAddress: Address;
  officeAddress: Address;
  residenceLandline: string;
  officeLandline: string;
  mobile: string;
  email: string;
  emergencyContactPerson: string;
  emergencyContactNo: string;
  emergencyRelationship: string;
  initiated: '' | 'Yes' | 'No';
  initiatedOn: string;
  placeOfInitiation: string;
  familySatsangiDetails: string;
  languagesReadWrite: string;
  languagesSpeak: string;
  languagesUnderstand: string;
  prevSewaDept: string;
  prevSewaCentre: string;
  prevSewaYear: string;
  medical: {
    bp: boolean;
    diabetes: boolean;
    heartDisease: boolean;
    asthma: boolean;
    epilepsy: boolean;
    others: string;
  };
  applicationDate: string;
  signature?: Signature;
}

export interface Sponsor {
  /** Sewadar relocated from another centre (NOC requested): sponsor details become optional. */
  relocated?: boolean;
  /** Required when relocated: previous centre, old badge no., NOC status etc. */
  relocatedDetails: string;
  name: string;
  department: string;
  badgeNo: string;
  relationship: string;
  initiated: '' | 'Yes' | 'No';
  /** How long the sponsor has known the applicant, e.g. 2 + Years. Minimum 6 months. */
  knownSinceValue: string;
  knownSinceUnit: '' | 'Months' | 'Years';
  signature?: Signature;
}

export const MIN_KNOWN_MONTHS = 6;

export const knownSinceMonths = (s: Sponsor) => {
  const n = Number(s.knownSinceValue);
  return s.knownSinceUnit === 'Years' ? n * 12 : n;
};

/** True when any sponsor detail (other than the relocation fields) has been entered. */
export const hasSponsorDetails = (s: Sponsor) =>
  [s.name, s.department, s.badgeNo, s.relationship, s.initiated, s.knownSinceValue, s.knownSinceUnit].some((v) => !!v?.trim()) || !!s.signature;

export const formatKnownSince = (s: Sponsor) => {
  if (!s.knownSinceValue) return '';
  const unit = s.knownSinceUnit || 'Months';
  return `${s.knownSinceValue} ${Number(s.knownSinceValue) === 1 ? unit.slice(0, -1) : unit}`.toLowerCase();
};

export interface Documents {
  passportPhoto?: Attachment;
  idProof?: Attachment;
  addressProof?: Attachment;
  livePhoto?: Attachment;
  /** Optional extra documents (any number). */
  additional?: Attachment[];
  /** Optional comment per document field. */
  comments?: Partial<Record<DocKey, string>>;
}

export type DocKey = 'passportPhoto' | 'idProof' | 'addressProof' | 'livePhoto' | 'additional';

export const DOC_LABELS: [DocKey, string][] = [
  ['passportPhoto', 'Passport size photo (submitted)'],
  ['livePhoto', 'Current Photo'],
  ['idProof', 'Photo ID proof'],
  ['addressProof', 'Residential address proof'],
  ['additional', 'Additional documents'],
];

export interface Review {
  documentsReceived: string;
  remarks: string;
  departmentAllotted: string;
  hodName: string;
  signature?: Signature;
}

export interface Badge {
  badgeNo: string;
  area: string;
  centre: string;
  enteredBy: string;
  enteredAt: string;
}

export interface Approval {
  signatoryName: string;
  remarks: string;
  reviewed?: boolean;
  signature?: Signature;
}

export interface HistoryEntry {
  at: string;
  action: string;
  note?: string;
  by?: string;
}

export type Role = 'admin' | 'user';

export interface User {
  id?: number;
  username: string;
  displayName: string;
  role: Role;
  salt: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

/** A named signer with an optional saved signature. */
export interface Signer {
  name: string;
  signature?: Signature;
}

export interface CentreTemplate {
  /** Shown after "RADHA SOAMI SATSANG BEAS," e.g. "Bengaluru Centre". */
  name: string;
  address: string;
  /** HOD Sewa Samiti list; the first one is the default. */
  hods: Signer[];
  signatory: Signer;
  /** Default Area on the Badge step. */
  area: string;
}

export interface Template {
  /** The first centre is the default for new applications. */
  centres: CentreTemplate[];
}

export const DEFAULT_AREA = 'B1';

export const DEFAULT_TEMPLATE: Template = {
  centres: [
    {
      name: 'Bengaluru Centre',
      address:
        "P.O Box No. 7317, 'Paradise Valley', 15th KM., Tumkur Road, Nagasandra Post,\nBengaluru – 560 073, Phone: 080-2839 2396 Email: sewasamiti.bengaluru@gmail.com",
      hods: [],
      signatory: { name: '' },
      area: DEFAULT_AREA,
    },
  ],
};

/** Upgrades templates saved by older versions (global HOD / signatory / area). */
export function normalizeTemplate(saved: unknown): Template {
  const old = (saved ?? {}) as { centres?: Partial<CentreTemplate>[]; hodName?: string; signatoryName?: string; area?: string };
  const centres = (old.centres?.length ? old.centres : DEFAULT_TEMPLATE.centres).map(
    (c): CentreTemplate => ({
      name: c.name ?? '',
      address: c.address ?? '',
      hods: c.hods ?? (old.hodName ? [{ name: old.hodName }] : []),
      signatory: c.signatory ?? { name: old.signatoryName ?? '' },
      area: c.area ?? old.area ?? DEFAULT_AREA,
    }),
  );
  return { centres };
}

export const findCentre = (t: Template, name: string): CentreTemplate =>
  t.centres.find((c) => c.name === name) ?? t.centres[0] ?? DEFAULT_TEMPLATE.centres[0];

export interface Application {
  id?: number;
  formNo: number;
  status: Status;
  rejectedAtStep?: StepKey;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  applicant: Applicant;
  sponsor: Sponsor;
  documents: Documents;
  review: Review;
  badge: Badge;
  approval: Approval;
  history: HistoryEntry[];
}

export const today = () => new Date().toISOString().slice(0, 10);

export function emptyApplication(formNo: number, template: Template = DEFAULT_TEMPLATE): Application {
  const now = new Date().toISOString();
  const centre = template.centres[0] ?? DEFAULT_TEMPLATE.centres[0];
  return {
    formNo,
    status: 'Applicant',
    createdAt: now,
    updatedAt: now,
    applicant: {
      firstName: '', middleName: '', lastName: '', relationType: '', relationName: '', aadhaarNo: '',
      dob: '', gender: '', married: '', bloodGroup: '', qualification: '', occupation: '', natureOfWork: '',
      residenceAddress: emptyAddress(), officeAddress: emptyAddress(), residenceLandline: '', officeLandline: '', mobile: '', email: '',
      emergencyContactPerson: '', emergencyContactNo: '', emergencyRelationship: '',
      initiated: '', initiatedOn: '', placeOfInitiation: '', familySatsangiDetails: '',
      languagesReadWrite: '', languagesSpeak: '', languagesUnderstand: '', prevSewaDept: '', prevSewaCentre: '', prevSewaYear: '',
      medical: { bp: false, diabetes: false, heartDisease: false, asthma: false, epilepsy: false, others: '' },
      applicationDate: today(),
    },
    sponsor: { relocated: false, relocatedDetails: '', name: '', department: '', badgeNo: '', relationship: '', initiated: '', knownSinceValue: '', knownSinceUnit: '' },
    documents: { additional: [], comments: {} },
    review: { documentsReceived: '', remarks: '', departmentAllotted: '', hodName: centre.hods[0]?.name ?? '' },
    badge: { badgeNo: '', area: centre.area, centre: centre.name, enteredBy: '', enteredAt: '' },
    approval: { signatoryName: centre.signatory.name, remarks: '', reviewed: false },
    history: [{ at: now, action: 'Application created' }],
  };
}

const addressFromLegacy = (v: unknown): Address => (typeof v === 'string' ? { ...emptyAddress(), line1: v } : { ...emptyAddress(), ...(v as Partial<Address>) });

/** Upgrades applications saved by older versions (string addresses, "transfer", free-text "known since"). */
export function normalizeApplication(app: Application): Application {
  const a = app.applicant as Applicant & Record<string, unknown>;
  a.residenceAddress = addressFromLegacy(a.residenceAddress);
  a.officeAddress = addressFromLegacy(a.officeAddress);
  a.languagesUnderstand ??= '';
  const s = app.sponsor as Sponsor & { transfer?: boolean; knownSince?: string };
  if (s.transfer !== undefined) {
    s.relocated ??= s.transfer;
    delete s.transfer;
  }
  if (s.knownSince !== undefined) {
    const m = /(\d+)\s*(m|y)?/i.exec(s.knownSince);
    s.knownSinceValue ??= m?.[1] ?? '';
    s.knownSinceUnit ??= m?.[2]?.toLowerCase() === 'm' ? 'Months' : m ? 'Years' : '';
    delete s.knownSince;
  }
  s.knownSinceValue ??= '';
  s.knownSinceUnit ??= '';
  s.relocatedDetails ??= '';
  return app;
}

export const fullName = (a: Applicant) => [a.firstName, a.middleName, a.lastName].filter(Boolean).join(' ');

export const stepIndex = (app: Application): number => {
  if (app.status === 'Completed') return STEPS.length;
  if (app.status === 'Rejected') return STEPS.findIndex((s) => s.key === app.rejectedAtStep);
  return STEPS.findIndex((s) => s.key === app.status);
};

export const statusLabel = (s: Status) =>
  s === 'Completed' ? 'Completed' : s === 'Rejected' ? 'Rejected' : `Pending: ${STEPS.find((x) => x.key === s)!.label}`;
