export const STEPS = [
  { key: 'Applicant', label: 'Applicant details', who: 'Sewadar (applicant)' },
  { key: 'Sponsor', label: 'Sponsor', who: 'Sponsor' },
  { key: 'Documents', label: 'Documents & photo', who: 'Sewa Samiti desk' },
  { key: 'Review', label: 'Samiti review', who: 'HOD Sewa Samiti' },
  { key: 'Badge', label: 'Badge number', who: 'Office (after entry in main system)' },
  { key: 'Approval', label: 'Final approval', who: 'Authorized Signatory' },
] as const;

export type StepKey = (typeof STEPS)[number]['key'];
export type Status = StepKey | 'Completed' | 'Rejected';

export interface Signature {
  dataUrl: string;
  signedAt: string;
  uploaded?: boolean;
}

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
  residenceAddress: string;
  officeAddress: string;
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
  /** Transfer from another centre: sponsor details become optional. */
  transfer?: boolean;
  name: string;
  department: string;
  badgeNo: string;
  relationship: string;
  initiated: '' | 'Yes' | 'No';
  knownSince: string;
  signature?: Signature;
}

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

export interface CentreTemplate {
  /** Shown after "RADHA SOAMI SATSANG BEAS," e.g. "Bengaluru Centre". */
  name: string;
  address: string;
}

export interface Template {
  /** The first centre is the default for new applications. */
  centres: CentreTemplate[];
  hodName: string;
  signatoryName: string;
  /** Default Area on the Badge step. */
  area: string;
}

export const DEFAULT_TEMPLATE: Template = {
  centres: [
    {
      name: 'Bengaluru Centre',
      address:
        "P.O Box No. 7317, 'Paradise Valley', 15th KM., Tumkur Road, Nagasandra Post,\nBengaluru – 560 073, Phone: 080-2839 2396 Email: sewasamiti.bengaluru@gmail.com",
    },
  ],
  hodName: '',
  signatoryName: '',
  area: 'B1',
};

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
  return {
    formNo,
    status: 'Applicant',
    createdAt: now,
    updatedAt: now,
    applicant: {
      firstName: '', middleName: '', lastName: '', relationType: '', relationName: '', aadhaarNo: '',
      dob: '', gender: '', married: '', bloodGroup: '', qualification: '', occupation: '', natureOfWork: '',
      residenceAddress: '', officeAddress: '', residenceLandline: '', officeLandline: '', mobile: '', email: '',
      emergencyContactPerson: '', emergencyContactNo: '', emergencyRelationship: '',
      initiated: '', initiatedOn: '', placeOfInitiation: '', familySatsangiDetails: '',
      languagesReadWrite: '', languagesSpeak: '', prevSewaDept: '', prevSewaCentre: '', prevSewaYear: '',
      medical: { bp: false, diabetes: false, heartDisease: false, asthma: false, epilepsy: false, others: '' },
      applicationDate: today(),
    },
    sponsor: { transfer: false, name: '', department: '', badgeNo: '', relationship: '', initiated: '', knownSince: '' },
    documents: { additional: [], comments: {} },
    review: { documentsReceived: '', remarks: '', departmentAllotted: '', hodName: template.hodName },
    badge: { badgeNo: '', area: template.area, centre: template.centres[0]?.name ?? '', enteredBy: '', enteredAt: '' },
    approval: { signatoryName: template.signatoryName, remarks: '', reviewed: false },
    history: [{ at: now, action: 'Application created' }],
  };
}

export const fullName = (a: Applicant) => [a.firstName, a.middleName, a.lastName].filter(Boolean).join(' ');

export const stepIndex = (app: Application): number => {
  if (app.status === 'Completed') return STEPS.length;
  if (app.status === 'Rejected') return STEPS.findIndex((s) => s.key === app.rejectedAtStep);
  return STEPS.findIndex((s) => s.key === app.status);
};

export const statusLabel = (s: Status) =>
  s === 'Completed' ? 'Completed' : s === 'Rejected' ? 'Rejected' : `Pending: ${STEPS.find((x) => x.key === s)!.label}`;
