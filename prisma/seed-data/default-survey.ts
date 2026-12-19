import type { SurveyFieldType } from "../../src/generated/prisma/enums";
import type {
  CardMapping,
  FieldValidation,
} from "../../src/features/survey/survey-schemas";

export type SeedOption = string | { label: string; value: string };

export type SeedField = {
  key: string;
  type: SurveyFieldType;
  label: string;
  helperText?: string;
  placeholder?: string;
  required?: boolean;
  allowOther?: boolean;
  allowNA?: boolean;
  validation?: FieldValidation;
  options?: SeedOption[];
};

export const defaultSurveyTitle = "Practice and Provider Information";

export const defaultSurveyTexts = {
  introText:
    "This directory collects current information about practices and services in our community. " +
    "Please ask each provider at your location to complete their own survey so that patients " +
    "can find accurate details about who you are, what you offer and how to reach you.",
  deadlineText: "Please submit your response by January 31, 2027.",
  contactName: "Directory Coordinator",
  contactEmail: "directory@example.com",
  closingMessage:
    "Thank you for completing the survey. Your response has been received and will be " +
    "reviewed by our team. Submission does not guarantee publication.",
  termsText:
    "By submitting this survey you confirm that you are authorized to provide this " +
    "information on behalf of the practice or provider and that it is accurate to the best " +
    "of your knowledge. The directory owner may review, verify, edit or exclude any " +
    "submission, and submitting this survey does not guarantee that it will be published.",
};

export const defaultCardMapping: CardMapping = {
  title: ["practiceName", "providerName"],
  category: "categories",
  address: ["streetAddress", "city", "state", "zipCode"],
  image: "image",
  description: ["specialties", "additionalInfo"],
  phone: "mainPhone",
  website: "website",
  hours: {
    startDay: "hoursStartDay",
    endDay: "hoursEndDay",
    startTime: "hoursStartTime",
    endTime: "hoursEndTime",
  },
  timeZone: "timeZone",
  ageRange: "ageRange",
  waitTime: "averageWaitTime",
};

const usStates: [string, string][] = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
];

// Option values are IANA time zone names so open/closed status can be
// computed from the stored hours later.
const timeZones: SeedOption[] = [
  { label: "Eastern Time (ET)", value: "America/New_York" },
  { label: "Central Time (CT)", value: "America/Chicago" },
  { label: "Mountain Time (MT)", value: "America/Denver" },
  { label: "Mountain Time - Arizona (no DST)", value: "America/Phoenix" },
  { label: "Pacific Time (PT)", value: "America/Los_Angeles" },
  { label: "Alaska Time (AKT)", value: "America/Anchorage" },
  { label: "Hawaii Time (HT)", value: "Pacific/Honolulu" },
];

const specialties: string[] = [
  "Allergy and Immunology",
  "Cardiology (Heart)",
  "Dermatology (Skin)",
  "Endocrinology (Diabetes and Hormones)",
  "Gastroenterology (Digestive Health)",
  "General Surgery",
  "Hematology (Blood Disorders)",
  "Infectious Disease",
  "Nephrology (Kidneys)",
  "Neurology",
  "OB/GYN (Obstetrics and Gynecology)",
  "Oncology (Cancer)",
  "Ophthalmology (Eye Care)",
  "Orthopedics (Bones and Joints)",
  "Otolaryngology / ENT (Ear, Nose and Throat)",
  "Pain Management",
  "Physical Medicine and Rehabilitation",
  "Pulmonology (Lungs)",
  "Rheumatology",
  "Sleep Medicine",
  "Sports Medicine",
  "Urology",
];

/**
 * Appendix A of the brief. Section headings are fields of type
 * SECTION_HEADING, so a field belongs to the heading above it. The terms text
 * (item 28) is stored on the survey itself as termsText.
 */
export const defaultSurveyFields: SeedField[] = [
  {
    key: "sectionPracticeInfo",
    type: "SECTION_HEADING",
    label: "Practice and Provider Information",
  },
  {
    key: "practiceName",
    type: "SHORT_TEXT",
    label: "Practice Name",
    required: true,
    validation: { maxLength: 150 },
  },
  {
    key: "providerName",
    type: "SHORT_TEXT",
    label: "Provider Name",
    required: true,
    validation: { maxLength: 150 },
  },
  {
    key: "providerGender",
    type: "RADIO",
    label: "Provider Gender, for individual providers only",
    required: true,
    allowOther: true,
    options: [
      "Female",
      "Male",
      "Prefer not to say",
      {
        label: "N/A, Facility or organization (not an individual provider)",
        value: "not-applicable",
      },
    ],
  },
  {
    key: "categories",
    type: "MULTI_SELECT",
    label: "Practice/Provider Category, select all that apply",
    required: true,
    options: [
      "Urgent Care",
      "Primary Care",
      "Specialists",
      "Behavioral Health & Substance Use",
      "Aging & Senior Services",
    ],
  },
  {
    key: "specialties",
    type: "MULTI_SELECT",
    label: "Specialty, select all that apply",
    allowOther: true,
    options: specialties,
  },
  {
    key: "streetAddress",
    type: "SHORT_TEXT",
    label: "Street Address",
    required: true,
    validation: { maxLength: 200 },
  },
  {
    key: "city",
    type: "SHORT_TEXT",
    label: "City",
    required: true,
    validation: { maxLength: 100 },
  },
  {
    key: "state",
    type: "SINGLE_SELECT",
    label: "State",
    required: true,
    options: usStates.map(([value, label]) => ({ label, value })),
  },
  {
    key: "zipCode",
    type: "SHORT_TEXT",
    label: "ZIP Code",
    required: true,
    placeholder: "12345 or 12345-6789",
    validation: { format: "usZip" },
  },
  {
    key: "mainPhone",
    type: "PHONE",
    label: "Main Phone Number",
    required: true,
  },
  {
    key: "website",
    type: "URL",
    label: "Website",
    required: true,
    allowNA: true,
    placeholder: "https://",
  },
  {
    key: "hoursStartDay",
    type: "DAY_OF_WEEK",
    label: "Office Hours Start Day",
    required: true,
  },
  {
    key: "hoursEndDay",
    type: "DAY_OF_WEEK",
    label: "Office Hours End Day",
    required: true,
  },
  {
    key: "hoursStartTime",
    type: "TIME",
    label: "Office Hours Start Time",
    required: true,
  },
  {
    key: "hoursEndTime",
    type: "TIME",
    label: "Office Hours End Time",
    required: true,
  },
  {
    key: "timeZone",
    type: "SINGLE_SELECT",
    label: "Time Zone",
    required: true,
    options: timeZones,
  },
  {
    key: "ageRange",
    type: "MULTI_SELECT",
    label: "Age/Age Range of Patients Served",
    required: true,
    allowOther: true,
    allowNA: true,
    options: [
      "Children Under 5",
      "Children 5+",
      "Adolescents",
      "Adults",
      "Older Adults",
      "All Ages",
    ],
  },
  {
    key: "image",
    type: "IMAGE_UPLOAD",
    label: "Image",
    helperText:
      "PNG, JPG or WEBP, up to 2 MB. A default image is used if empty.",
  },

  {
    key: "sectionNewPatients",
    type: "SECTION_HEADING",
    label: "New Patients and Appointments",
  },
  {
    key: "acceptingNewPatients",
    type: "SINGLE_SELECT",
    label: "Are you currently accepting new patients?",
    required: true,
    allowOther: true,
    options: ["Yes", "No", "Unsure"],
  },
  {
    key: "newPatientAvailability",
    type: "SINGLE_SELECT",
    label: "What is your typical availability for a new-patient appointment?",
    required: true,
    allowNA: true,
    options: ["Same week", "1 to 2 weeks", "2 to 4 weeks", "More than 1 month"],
  },
  {
    key: "sameDayAppointments",
    type: "SINGLE_SELECT",
    label: "Do you offer same-day appointments for established patients?",
    required: true,
    options: ["Yes", "No", "Sometimes"],
  },
  {
    key: "onlineScheduling",
    type: "SINGLE_SELECT",
    label: "Do you offer online appointment scheduling?",
    required: true,
    options: ["Yes", "No"],
  },
  {
    key: "averageWaitTime",
    type: "SINGLE_SELECT",
    label: "Average Waiting Time",
    options: [
      "Under 15 minutes",
      "15 to 30 minutes",
      "30 to 60 minutes",
      "Over 60 minutes",
    ],
  },

  { key: "sectionInsurance", type: "SECTION_HEADING", label: "Insurance" },
  {
    key: "insurancePlans",
    type: "MULTI_SELECT",
    label: "Which insurance plans do you accept? Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: [
      "Aetna",
      "Blue Cross Blue Shield",
      "CareFirst BlueCross BlueShield",
      "Cigna",
      "Humana",
      "Kaiser Permanente",
      "Medicare",
      "Medicaid",
      "UnitedHealthcare",
      "TRICARE",
    ],
  },

  { key: "sectionLanguages", type: "SECTION_HEADING", label: "Languages" },
  {
    key: "languages",
    type: "MULTI_SELECT",
    label:
      "Which languages are available to patients at your practice? Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: ["English", "Spanish", "Korean", "Chinese", "French"],
  },

  {
    key: "sectionServices",
    type: "SECTION_HEADING",
    label: "Services and Capabilities",
  },
  {
    key: "services",
    type: "MULTI_SELECT",
    label:
      "Which services or capabilities are available through your practice? Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: [
      "Women's Health",
      "Men's Health",
      "Chronic Disease Management",
      "X-ray on site",
      "Laboratory on site",
      "Geriatrics",
      "Pediatrics",
      "Adolescents",
      "Medicare Annual Wellness Visits",
      "Preventive Screenings",
      "Telehealth",
      "Care Coordination",
    ],
  },

  {
    key: "sectionAdditionalInfo",
    type: "SECTION_HEADING",
    label: "Additional Information",
  },
  {
    key: "additionalInfo",
    type: "LONG_TEXT",
    label:
      "Is there anything else about your practice, providers, or services that you would like us to know?",
    required: true,
    allowNA: true,
    validation: { wordLimit: 250 },
  },

  {
    key: "sectionTerms",
    type: "SECTION_HEADING",
    label: "Terms and Conditions",
  },
  {
    key: "termsAcknowledged",
    type: "TERMS_ACKNOWLEDGEMENT",
    label: "I acknowledge and agree to the terms and conditions above.",
    // Caption shown next to the checkbox.
    placeholder: "I Agree",
    required: true,
  },
];
