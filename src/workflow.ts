import type { Application, StepKey, Template } from './types';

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
      need(a.residenceAddress, 'Residence address');
      need(a.mobile, 'Mobile');
      need(a.emergencyContactPerson, 'Emergency contact person');
      need(a.emergencyContactNo, 'Emergency contact no.');
      need(a.initiated, 'Initiated (Yes/No)');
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
      if (s.transfer) break;
      need(s.name, 'Sponsor name');
      need(s.department, 'Sponsor department');
      need(s.badgeNo, 'Sponsor badge no.');
      need(s.relationship, 'Relationship');
      need(s.initiated, 'Sponsor initiated');
      need(s.knownSince, 'Known since');
      need(s.signature, 'Sponsor signature');
      break;
    }
    case 'Documents': {
      const d = app.documents;
      need(d.passportPhoto, 'Passport size photo');
      need(d.idProof, 'Photo ID proof');
      need(d.addressProof, 'Residential address proof');
      need(d.livePhoto, 'Current photo (taken at desk)');
      break;
    }
    case 'Review': {
      const r = app.review;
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
