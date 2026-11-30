import { AddressFields, RadioGroup, Section, SelectField, TextArea, TextField } from '../components/Fields';
import { SignatureField } from '../components/SignatureField';
import type { Applicant } from '../types';
import { BLOOD_GROUPS, type StepProps } from '../workflow';

export function ApplicantStep({ app, update, readOnly }: StepProps) {
  const a = app.applicant;
  const set =
    <K extends keyof Applicant>(k: K) =>
    (v: Applicant[K]) =>
      update((d) => {
        d.applicant[k] = v;
      });
  const setMed = (k: keyof Applicant['medical'], v: boolean | string) =>
    update((d) => {
      (d.applicant.medical as Record<string, boolean | string>)[k] = v;
    });
  const ro = readOnly;

  return (
    <>
      <Section title="Personal details">
        <TextField label="First name" required value={a.firstName} onChange={set('firstName')} readOnly={ro} />
        <TextField label="Middle name" value={a.middleName} onChange={set('middleName')} readOnly={ro} />
        <TextField label="Last name" required value={a.lastName} onChange={set('lastName')} readOnly={ro} />
        <SelectField label="S/O - D/O - W/O" required value={a.relationType} options={['S/O', 'D/O', 'W/O'] as const} onChange={set('relationType')} readOnly={ro} />
        <TextField label="Father / husband name" required value={a.relationName} onChange={set('relationName')} readOnly={ro} />
        <TextField label="Aadhaar card no." required inputMode="numeric" maxLength={14} value={a.aadhaarNo} onChange={set('aadhaarNo')} readOnly={ro} />
        <TextField label="Date of birth" required type="date" value={a.dob} onChange={set('dob')} readOnly={ro} />
        <RadioGroup name="gender" label="Gender" required value={a.gender} options={['Male', 'Female'] as const} onChange={set('gender')} readOnly={ro} />
        <RadioGroup name="married" label="Married" required value={a.married} options={['Yes', 'No'] as const} onChange={set('married')} readOnly={ro} />
        <SelectField label="Blood group" value={a.bloodGroup} options={BLOOD_GROUPS} onChange={set('bloodGroup')} readOnly={ro} />
        <TextField label="Qualification" required value={a.qualification} onChange={set('qualification')} readOnly={ro} />
        <TextField label="Occupation" required value={a.occupation} onChange={set('occupation')} readOnly={ro} />
        <TextField label="Nature of work" value={a.natureOfWork} onChange={set('natureOfWork')} readOnly={ro} />
      </Section>

      <Section title="Address & contact">
        <AddressFields title="Residence address" required value={a.residenceAddress} onChange={set('residenceAddress')} readOnly={ro} />
        <AddressFields title="Office address" hint="optional" value={a.officeAddress} onChange={set('officeAddress')} readOnly={ro} />
        <div className="wide subhead">Contact</div>
        <TextField label="Residence landline" inputMode="tel" value={a.residenceLandline} onChange={set('residenceLandline')} readOnly={ro} />
        <TextField label="Office landline" inputMode="tel" value={a.officeLandline} onChange={set('officeLandline')} readOnly={ro} />
        <TextField label="Mobile" required inputMode="tel" maxLength={13} value={a.mobile} onChange={set('mobile')} readOnly={ro} />
        <TextField label="Personal email ID" type="email" value={a.email} onChange={set('email')} readOnly={ro} />
        <TextField label="Emergency contact person" required value={a.emergencyContactPerson} onChange={set('emergencyContactPerson')} readOnly={ro} />
        <TextField label="Emergency contact no." required inputMode="tel" value={a.emergencyContactNo} onChange={set('emergencyContactNo')} readOnly={ro} />
        <TextField label="Relationship" required value={a.emergencyRelationship} onChange={set('emergencyRelationship')} readOnly={ro} />
      </Section>

      <Section title="Initiation">
        <RadioGroup name="initiated" label="Initiated (Naam Daan)" required value={a.initiated} options={['Yes', 'No'] as const} onChange={set('initiated')} readOnly={ro} />
        {a.initiated === 'Yes' && (
          <>
            <TextField label="Initiated on" type="date" required value={a.initiatedOn} onChange={set('initiatedOn')} readOnly={ro} />
            <TextField label="Place of initiation" value={a.placeOfInitiation} onChange={set('placeOfInitiation')} readOnly={ro} />
          </>
        )}
        {a.initiated === 'No' && (
          <TextArea label="Details of any satsangi in your family & their relationship with you" wide value={a.familySatsangiDetails} onChange={set('familySatsangiDetails')} readOnly={ro} />
        )}
      </Section>

      <Section title="Languages known">
        <TextField label="To Read/Write" required wide placeholder="e.g. Hindi, English" value={a.languagesReadWrite} onChange={set('languagesReadWrite')} readOnly={ro} />
        <TextField label="To Speak" required wide placeholder="e.g. Hindi, English, Kannada" value={a.languagesSpeak} onChange={set('languagesSpeak')} readOnly={ro} />
        <TextField label="To Understand" required wide placeholder="e.g. Hindi, English, Kannada, Tamil" value={a.languagesUnderstand} onChange={set('languagesUnderstand')} readOnly={ro} />
      </Section>

      <Section title="Previous sewa">
        <TextField label="Previous sewa experience - Dept." required placeholder="NA if none" value={a.prevSewaDept} onChange={set('prevSewaDept')} readOnly={ro} />
        <TextField label="Centre" required placeholder="NA if none" value={a.prevSewaCentre} onChange={set('prevSewaCentre')} readOnly={ro} />
        <TextField label="Year" required placeholder="e.g. 2020 or NA" maxLength={4} value={a.prevSewaYear} onChange={(v) => set('prevSewaYear')(/^na$/i.test(v) ? 'NA' : v)} readOnly={ro} hint="4-digit year, or NA" />
        {!ro && (
          <div className="field wide">
            <div className="row">
              <button
                type="button"
                className="btn small"
                onClick={() =>
                  update((d) => {
                    d.applicant.prevSewaDept = 'NA';
                    d.applicant.prevSewaCentre = 'NA';
                    d.applicant.prevSewaYear = 'NA';
                  })
                }
              >
                No previous sewa (fill NA)
              </button>
            </div>
          </div>
        )}
      </Section>

      <Section title="Medical ailments">
        <div className="field wide checks">
          {([['bp', 'BP'], ['diabetes', 'Sugar / Diabetes'], ['heartDisease', 'Heart disease'], ['asthma', 'Asthma'], ['epilepsy', 'Epilepsy / Fits']] as const).map(([k, l]) => (
            <label key={k} className="radio">
              <input type="checkbox" checked={a.medical[k]} disabled={ro} onChange={(e) => setMed(k, e.target.checked)} /> {l}
            </label>
          ))}
        </div>
        <TextField label="Others" wide value={a.medical.others} onChange={(v) => setMed('others', v)} readOnly={ro} />
      </Section>

      <Section title="Declaration">
        <p className="declaration wide">
          Kindly enrol me for Sewa. If I am given an opportunity of doing Sewa, I will accept whatever Sewa is allotted to me in
          whichever Department, and assure that I will do my best to discharge the responsibilities assigned to me.
        </p>
        <TextField label="Date" type="date" value={a.applicationDate} onChange={set('applicationDate')} readOnly={ro} />
        <SignatureField label="Signature of applicant" value={a.signature} onChange={set('signature')} readOnly={ro} />
      </Section>
    </>
  );
}
