import type { PrismaClient } from "../src/generated/prisma/client";
import { buildResourceDraft } from "../src/features/resource/resource-data";
import {
  surveyDefinitionSchema,
  type SurveyDefinition,
} from "../src/features/survey/survey-definition";

type SampleResource = {
  practiceName: string;
  providerName: string;
  gender: string;
  categories: string[];
  specialties: string[];
  street: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  website: string;
  hours: {
    startDay: string;
    endDay: string;
    startTime: string;
    endTime: string;
  };
  timeZone: string;
  ages: string[];
  accepting: string;
  availability: string;
  sameDay: string;
  online: string;
  waitTime: string;
  insurance: string[];
  languages: string[];
  services: string[];
  info: string;
  latitude: number;
  longitude: number;
};

// Made-up practices at made-up street numbers, on the example.com domain.
// The coordinates are the real city centres, so distance sorting works.
const samples: SampleResource[] = [
  {
    practiceName: "Maple Street Family Clinic",
    providerName: "Dr. Sarah Johnson",
    gender: "Female",
    categories: ["Primary Care", "Urgent Care"],
    specialties: ["Sports Medicine"],
    street: "412 Maple Street",
    city: "Springfield",
    state: "IL",
    zip: "62701",
    phone: "217-555-0142",
    website: "https://maplestreetclinic.example.com",
    hours: {
      startDay: "monday",
      endDay: "friday",
      startTime: "09:00",
      endTime: "17:00",
    },
    timeZone: "America/Chicago",
    ages: ["All Ages"],
    accepting: "Yes",
    availability: "Same week",
    sameDay: "Yes",
    online: "Yes",
    waitTime: "15 to 30 minutes",
    insurance: ["Medicaid", "Medicare"],
    languages: ["English", "Spanish"],
    services: ["Preventive Screenings", "Laboratory on site"],
    info: "Evening appointments are available on Thursdays.",
    latitude: 39.7817,
    longitude: -89.6501,
  },
  {
    practiceName: "Lakeside Cardiology Associates",
    providerName: "Dr. Michael Chen",
    gender: "Male",
    categories: ["Specialists"],
    specialties: ["Cardiology"],
    street: "88 Lake Shore Drive",
    city: "Chicago",
    state: "IL",
    zip: "60611",
    phone: "312-555-0187",
    website: "https://lakesidecardiology.example.com",
    hours: {
      startDay: "tuesday",
      endDay: "saturday",
      startTime: "08:00",
      endTime: "16:00",
    },
    timeZone: "America/Chicago",
    ages: ["Adults", "Older Adults"],
    accepting: "No",
    availability: "2 to 4 weeks",
    sameDay: "No",
    online: "Yes",
    waitTime: "30 to 60 minutes",
    insurance: ["Medicare"],
    languages: ["English", "Chinese"],
    services: ["Chronic Disease Management"],
    info: "Free parking behind the building.",
    latitude: 41.8781,
    longitude: -87.6298,
  },
  {
    practiceName: "Front Range Urgent Care",
    providerName: "Dr. Emily Ramirez",
    gender: "Female",
    categories: ["Urgent Care"],
    specialties: [],
    street: "1520 Larimer Street",
    city: "Denver",
    state: "CO",
    zip: "80202",
    phone: "303-555-0119",
    website: "https://frontrangeurgentcare.example.com",
    hours: {
      startDay: "monday",
      endDay: "sunday",
      startTime: "08:00",
      endTime: "22:00",
    },
    timeZone: "America/Denver",
    ages: ["All Ages"],
    accepting: "Yes",
    availability: "Same week",
    sameDay: "Yes",
    online: "Yes",
    waitTime: "Under 15 minutes",
    insurance: ["Medicaid", "Medicare"],
    languages: ["English", "Spanish"],
    services: ["X-ray on site", "Laboratory on site"],
    info: "Walk-ins welcome. X-ray on site.",
    latitude: 39.7392,
    longitude: -104.9903,
  },
  {
    practiceName: "Desert Bloom Behavioral Health",
    providerName: "Dr. Aisha Patel",
    gender: "Female",
    categories: ["Behavioral Health & Substance Use"],
    specialties: [],
    street: "2200 North Central Avenue",
    city: "Phoenix",
    state: "AZ",
    zip: "85004",
    phone: "602-555-0173",
    website: "https://desertbloom.example.com",
    hours: {
      startDay: "monday",
      endDay: "friday",
      startTime: "10:00",
      endTime: "18:00",
    },
    timeZone: "America/Phoenix",
    ages: ["Adolescents", "Adults"],
    accepting: "Yes",
    availability: "1 to 2 weeks",
    sameDay: "Sometimes",
    online: "Yes",
    waitTime: "Under 15 minutes",
    insurance: ["Medicaid"],
    languages: ["English", "Spanish"],
    services: ["Telehealth", "Care Coordination"],
    info: "Telehealth visits are available.",
    latitude: 33.4484,
    longitude: -112.074,
  },
  {
    practiceName: "Evergreen Senior Care Center",
    providerName: "Dr. Robert Williams",
    gender: "Male",
    categories: ["Aging & Senior Services", "Primary Care"],
    specialties: [],
    street: "745 Pine Street",
    city: "Seattle",
    state: "WA",
    zip: "98101",
    phone: "206-555-0164",
    website: "https://evergreenseniorcare.example.com",
    hours: {
      startDay: "monday",
      endDay: "thursday",
      startTime: "08:30",
      endTime: "16:30",
    },
    timeZone: "America/Los_Angeles",
    ages: ["Older Adults"],
    accepting: "Yes",
    availability: "1 to 2 weeks",
    sameDay: "No",
    online: "No",
    waitTime: "15 to 30 minutes",
    insurance: ["Medicare"],
    languages: ["English"],
    services: ["Geriatrics", "Medicare Annual Wellness Visits"],
    info: "Home visits can be arranged for patients who cannot travel.",
    latitude: 47.6062,
    longitude: -122.3321,
  },
  {
    practiceName: "Lone Star Pediatrics",
    providerName: "Dr. Carlos Mendez",
    gender: "Male",
    categories: ["Primary Care"],
    specialties: [],
    street: "930 Congress Avenue",
    city: "Austin",
    state: "TX",
    zip: "78701",
    phone: "512-555-0131",
    website: "https://lonestarpediatrics.example.com",
    hours: {
      startDay: "monday",
      endDay: "friday",
      startTime: "08:00",
      endTime: "18:00",
    },
    timeZone: "America/Chicago",
    ages: ["Children Under 5", "Children 5+", "Adolescents"],
    accepting: "Yes",
    availability: "Same week",
    sameDay: "Yes",
    online: "Yes",
    waitTime: "Under 15 minutes",
    insurance: ["Medicaid"],
    languages: ["English", "Spanish"],
    services: ["Pediatrics", "Preventive Screenings"],
    info: "Sick visits are always kept free the same day.",
    latitude: 30.2672,
    longitude: -97.7431,
  },
  {
    practiceName: "Harborview Dermatology",
    providerName: "Dr. Priya Nair",
    gender: "Female",
    categories: ["Specialists"],
    specialties: ["Dermatology"],
    street: "15 Beacon Street",
    city: "Boston",
    state: "MA",
    zip: "02108",
    phone: "617-555-0158",
    website: "https://harborviewderm.example.com",
    hours: {
      startDay: "monday",
      endDay: "friday",
      startTime: "09:00",
      endTime: "17:00",
    },
    timeZone: "America/New_York",
    ages: ["Adolescents", "Adults"],
    accepting: "Yes",
    availability: "More than 1 month",
    sameDay: "No",
    online: "Yes",
    waitTime: "15 to 30 minutes",
    insurance: ["Medicare"],
    languages: ["English", "French"],
    services: ["Preventive Screenings"],
    info: "Skin cancer screening every Wednesday.",
    latitude: 42.3601,
    longitude: -71.0589,
  },
  {
    practiceName: "Sunrise Community Health",
    providerName: "Dr. Angela Brooks",
    gender: "Female",
    categories: ["Primary Care", "Behavioral Health & Substance Use"],
    specialties: [],
    street: "300 Biscayne Boulevard",
    city: "Miami",
    state: "FL",
    zip: "33131",
    phone: "305-555-0102",
    website: "https://sunrisechc.example.com",
    hours: {
      startDay: "monday",
      endDay: "saturday",
      startTime: "07:30",
      endTime: "19:00",
    },
    timeZone: "America/New_York",
    ages: ["All Ages"],
    accepting: "Yes",
    availability: "Same week",
    sameDay: "Yes",
    online: "Yes",
    waitTime: "30 to 60 minutes",
    insurance: ["Medicaid", "Medicare"],
    languages: ["English", "Spanish", "French"],
    services: ["Telehealth", "Care Coordination", "Women's Health"],
    info: "Sliding-scale fees are available for patients without insurance.",
    latitude: 25.7617,
    longitude: -80.1918,
  },
];

/**
 * The stored value of an option, found by its label, then by its value (the
 * states are written as codes), then by part of its label.
 */
function optionValue(
  definition: SurveyDefinition,
  fieldKey: string,
  wanted: string,
) {
  const field = definition.fields.find(
    (candidate) => candidate.key === fieldKey,
  );
  const text = wanted.toLowerCase();
  const options = field?.options ?? [];
  const option =
    options.find((candidate) => candidate.label.toLowerCase() === text) ??
    options.find((candidate) => candidate.value.toLowerCase() === text) ??
    options.find((candidate) => candidate.label.toLowerCase().includes(text));

  if (!option) {
    throw new Error(`The survey has no "${wanted}" option in "${fieldKey}".`);
  }

  return option.value;
}

function buildAnswers(definition: SurveyDefinition, sample: SampleResource) {
  const one = (key: string, label: string) =>
    optionValue(definition, key, label);
  const many = (key: string, labels: string[]) =>
    labels.map((label) => optionValue(definition, key, label));

  return {
    practiceName: sample.practiceName,
    providerName: sample.providerName,
    providerGender: one("providerGender", sample.gender),
    categories: many("categories", sample.categories),
    specialties: many("specialties", sample.specialties),
    streetAddress: sample.street,
    city: sample.city,
    state: one("state", sample.state),
    zipCode: sample.zip,
    mainPhone: sample.phone,
    website: sample.website,
    hoursStartDay: sample.hours.startDay,
    hoursEndDay: sample.hours.endDay,
    hoursStartTime: sample.hours.startTime,
    hoursEndTime: sample.hours.endTime,
    timeZone: sample.timeZone,
    ageRange: many("ageRange", sample.ages),
    acceptingNewPatients: one("acceptingNewPatients", sample.accepting),
    newPatientAvailability: one("newPatientAvailability", sample.availability),
    sameDayAppointments: one("sameDayAppointments", sample.sameDay),
    onlineScheduling: one("onlineScheduling", sample.online),
    averageWaitTime: one("averageWaitTime", sample.waitTime),
    insurancePlans: many("insurancePlans", sample.insurance),
    languages: many("languages", sample.languages),
    services: many("services", sample.services),
    additionalInfo: sample.info,
    termsAcknowledged: true,
  };
}

/**
 * Adds a few approved sample resources, and every category of the survey, so a
 * fresh environment shows a working directory. It goes through the same card
 * logic as an approval. It does nothing when any resource already exists, so
 * seeding again never duplicates or overwrites real data.
 */
export async function seedSampleResources(prisma: PrismaClient) {
  if ((await prisma.resource.count()) > 0) {
    console.info("Resources already exist; leaving them untouched.");
    return;
  }

  const survey = await prisma.survey.findFirst({
    where: { status: "PUBLISHED", versions: { some: {} } },
    orderBy: { id: "asc" },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  const version = survey?.versions[0];

  if (!survey || !version) {
    console.warn(
      "No published survey with a version; skipped sample resources.",
    );
    return;
  }

  const parsed = surveyDefinitionSchema.safeParse(version.definition);

  if (!parsed.success) {
    console.warn(
      "The survey version could not be read; skipped sample resources.",
    );
    return;
  }

  const definition = parsed.data;
  const categoryField = definition.fields.find(
    (field) => field.key === definition.cardMapping.category,
  );

  for (const option of categoryField?.options ?? []) {
    await prisma.category.upsert({
      where: { name: option.label },
      update: {},
      create: { name: option.label },
    });
  }

  // Build every sample first, so a mistake in the data fails before anything
  // is written.
  const prepared = samples.map((sample) => {
    const answers = buildAnswers(definition, sample);
    const built = buildResourceDraft(definition, answers, null);

    if (!built.ok) {
      throw new Error(`Sample "${sample.practiceName}": ${built.error}`);
    }

    return { sample, answers, draft: built.draft };
  });

  for (const { sample, answers, draft } of prepared) {
    const response = await prisma.surveyResponse.create({
      data: {
        surveyId: survey.id,
        versionId: version.id,
        answers,
        status: "APPROVED",
        senderHash: "seed",
        reviewedAt: new Date(),
        reviewNote: "Sample data created by the seed.",
      },
    });

    await prisma.resource.create({
      data: {
        responseId: response.id,
        name: draft.name,
        address: draft.address,
        phone: draft.phone,
        website: draft.website,
        imagePath: null,
        latitude: sample.latitude,
        longitude: sample.longitude,
        displayData: draft.displayData,
        isActive: true,
        categories: {
          connect: draft.categories.map((name) => ({ name })),
        },
      },
    });
  }

  console.info(`Created ${prepared.length} sample resources.`);
}
