import { hasSponsorDetails, knownSinceMonths, MIN_KNOWN_MONTHS, isAddressEmpty, type Address, type Application, type StepKey, type Template } from './types';

export type Updater = (mutate: (draft: Application) => void) => void;

export interface StepProps {
  app: Application;
  update: Updater;
  readOnly: boolean;
  template: Template;
}

const digits = (s: string) => s.replace(/\D/g, '');

/** Sewadar badge: M (male) or F (female) followed by 4 digits. */
export const BADGE_NO_PATTERN = /^[MF]\d{4}$/;

/** Form No. must be a positive whole number not used by another application. */
export function validateFormNo(app: Application, all: Application[]): string[] {
  if (!Number.isInteger(app.formNo) || app.formNo <= 0) return ['Form No. must be a positive number'];
  const dup = all.find((x) => x.id !== app.id && x.formNo === app.formNo);
  return dup ? [`Form No. ${app.formNo} is already used by another application`] : [];
}

function validateAddress(addr: Address, name: string, required: boolean, e: string[]) {
  if (!required && isAddressEmpty(addr)) return;
  if (!addr.line1.trim()) e.push(`${name}: address line 1 is required`);
  if (!addr.city.trim()) e.push(`${name}: city is required`);
  if (!addr.state) e.push(`${name}: state is required`);
  if (!addr.pincode.trim()) e.push(`${name}: pincode is required`);
  else if (!/^[1-9]\d{5}$/.test(addr.pincode.trim())) e.push(`${name}: pincode must be 6 digits`);
}

export function validateStep(step: StepKey, app: Application, all: Application[]): string[] {
  const e: string[] = [];
  const need = (value: unknown, name: string) => {
    if (!value || (typeof value === 'string' && !value.trim())) e.push(`${name} is required`);
  };
  switch (step) {
    case 'Applicant': {
      const a = app.applicant;
      need(a.firstName, 'First name');
      need(a.lastName, 'Last name');
      need(a.relationType, 'S/O-D/O-W/O');
      need(a.relationName, 'Father / husband name');
      need(a.dob, 'Date of birth');
      need(a.gender, 'Gender');
      need(a.married, 'Married (Yes/No)');
      need(a.qualification, 'Qualification');
      need(a.occupation, 'Occupation');
      validateAddress(a.residenceAddress, 'Residence address', true, e);
      validateAddress(a.officeAddress, 'Office address', false, e);
      need(a.mobile, 'Mobile');
      need(a.emergencyContactPerson, 'Emergency contact person');
      need(a.emergencyContactNo, 'Emergency contact no.');
      need(a.emergencyRelationship, 'Emergency contact relationship');
      need(a.initiated, 'Initiated (Yes/No)');
      need(a.languagesReadWrite, 'Languages – to read/write');
      need(a.languagesSpeak, 'Languages – to speak');
      need(a.languagesUnderstand, 'Languages – to understand');
      need(a.prevSewaDept, 'Previous sewa – Dept. (enter NA if none)');
      need(a.prevSewaCentre, 'Previous sewa – Centre (enter NA if none)');
      need(a.prevSewaYear, 'Previous sewa – Year (enter NA if none)');
      const year = a.prevSewaYear.trim();
      if (year && !/^na$/i.test(year) && !(/^\d{4}$/.test(year) && +year >= 1900 && +year <= new Date().getFullYear()))
        e.push('Previous sewa – Year must be a 4-digit year or NA');
      if (a.aadhaarNo && digits(a.aadhaarNo).length !== 12) e.push('Aadhaar number must be 12 digits');
      need(a.aadhaarNo, 'Aadhaar number');
      if (a.mobile && digits(a.mobile).length !== 10) e.push('Mobile must be 10 digits');
      if (a.email && !/^\S+@\S+\.\S+$/.test(a.email)) e.push('Email is not valid');
      if (a.initiated === 'Yes') need(a.initiatedOn, 'Initiated on');
      if (a.dob && a.dob > new Date().toISOString().slice(0, 10)) e.push('Date of birth cannot be in the future');
      need(a.signature, 'Applicant signature');
      break;
    }
    case 'Sponsor': {
      const s = app.sponsor;
      const sponsorBadge = s.badgeNo.trim().toUpperCase();
      if (sponsorBadge && !BADGE_NO_PATTERN.test(sponsorBadge)) e.push('Sponsor badge no. must be M or F followed by 4 digits (e.g. M1234)');
      if (s.knownSinceValue || s.knownSinceUnit) {
        if (!/^\d+$/.test(s.knownSinceValue) || !s.knownSinceUnit) e.push('Known since: enter a number and choose months or years');
        else if (knownSinceMonths(s) < MIN_KNOWN_MONTHS) e.push(`Sponsor must have known the applicant for at least ${MIN_KNOWN_MONTHS} months`);
      }
      if (s.relocated) {
        need(s.relocatedDetails, 'Relocation details');
        // Relocated: sponsor details are all-or-nothing.
        if (!hasSponsorDetails(s)) break;
        const before = e.length;
        need(s.name, 'Sponsor name');
        need(s.department, 'Sponsor department');
        need(s.badgeNo, 'Sponsor badge no.');
        need(s.relationship, 'Relationship');
        need(s.initiated, 'Sponsor initiated');
        if (!s.knownSinceValue && !s.knownSinceUnit) e.push('Known since is required');
        need(s.signature, 'Sponsor signature');
        if (e.length > before) e.push('Relocated: either fill in all sponsor details or leave them all empty (clear the signature too)');
        break;
      }
      need(s.name, 'Sponsor name');
      need(s.department, 'Sponsor department');
      need(s.badgeNo, 'Sponsor badge no.');
      need(s.relationship, 'Relationship');
      need(s.initiated, 'Sponsor initiated');
      need(s.knownSinceValue, 'Known since');
      need(s.signature, 'Sponsor signature');
      break;
    }
    case 'Documents': {
      const d = app.documents;
      need(d.passportPhoto, 'Passport size photo');
      need(d.idProof, 'Photo ID proof');
      need(d.addressProof, 'Residential address proof');
      need(d.livePhoto, 'Current Photo');
      break;
    }
    case 'Review': {
      const r = app.review;
      e.push(...validateFormNo(app, all));
      need(r.departmentAllotted, 'Department allotted');
      need(r.hodName, 'HOD Sewa Samiti');
      need(r.signature, 'HOD signature');
      break;
    }
    case 'Badge': {
      const b = app.badge;
      need(b.badgeNo, 'Badge number');
      const badgeNo = b.badgeNo.trim().toUpperCase();
      if (badgeNo && !BADGE_NO_PATTERN.test(badgeNo)) {
        e.push('Badge number must be M or F followed by 4 digits (e.g. M1234)');
      } else if (badgeNo && app.applicant.gender) {
        const prefix = app.applicant.gender === 'Male' ? 'M' : 'F';
        if (badgeNo[0] !== prefix) e.push(`Badge number must start with ${prefix} for a ${app.applicant.gender.toLowerCase()} applicant`);
      }
      need(b.area, 'Area');
      need(b.centre, 'Centre');
      need(b.enteredBy, 'Entered by');
      const dup = all.find((x) => x.id !== app.id && x.badge.badgeNo.trim() && x.badge.badgeNo.trim().toUpperCase() === b.badgeNo.trim().toUpperCase());
      if (dup) e.push(`Badge number already used on form #${dup.formNo}`);
      break;
    }
    case 'Approval': {
      if (!app.approval.reviewed) e.push('Review the application (click "Review application") before approving');
      need(app.approval.signatoryName, 'Authorized Signatory');
      need(app.approval.signature, 'Authorized signatory signature');
      break;
    }
  }
  return e;
}

export const DEPARTMENTS = [
  'Canteen', 'Construction', 'Electrical', 'Garden', 'Medical', 'Parking', 'Plumbing', 'Pandal',
  'Library', 'Security', 'Sanitation', 'Sound', 'Store', 'Traffic', 'Water', 'Office',
] as const;

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
