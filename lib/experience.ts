// ----------------------------------------------------------------------------
// Jobs, research and degree, for the top of the homepage. Places, roles and dates
// are read from app/cv/resume.ts; the numbers are the ones on the CV.
// ----------------------------------------------------------------------------

import { EDUCATION, EXPERIENCE } from "@/app/cv/resume";
import { fmtMonth } from "@/lib/journey";

export type ExperienceItem = {
  place: string;
  role: string;
  when: string;
  value: string;
  /** what the number counts */
  unit: string;
  text: string;
};

const job = (needle: string) => EXPERIENCE.find((x) => x.company.includes(needle))!;
const when = (r: { start: string; end: string }) => `${fmtMonth(r.start)} to ${fmtMonth(r.end)}`;

const intern = job("T-Infosystem");
const lab = job("CharmLab");
const av = EXPERIENCE.find((x) => x.role === "AV Technician")!;
const degree = EDUCATION[0];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    place: intern.company,
    role: intern.role,
    when: when(intern),
    value: "64 to 87%",
    unit: "pass rate on the 40-case test suite I wrote, before and after",
    text: "I built the part that writes monthly client reports with Amazon Bedrock, on a platform covering 400+ sites. A check rejects any figure the data doesn't back up, and a plain template goes out instead.",
  },
  {
    place: "CharmLab, UNC Charlotte",
    role: lab.role,
    when: when(lab),
    value: "99",
    unit: "statistics in the manuscript, each one checked by the pipeline I built",
    text: "I study how language models fail when they're used to judge other models' answers. Advised by Prof. Minwoo Lee. The manuscript is submitted.",
  },
  {
    place: av.company,
    role: av.role,
    when: when(av),
    value: "800+",
    unit: "people at the biggest events I've worked",
    text: "I run audio and video for live campus events: setting up, mixing live, and fixing whatever goes wrong on the day.",
  },
  {
    place: "UNC Charlotte",
    role: degree.degree,
    when: when(degree),
    value: degree.gpa!.split(" ")[0],
    unit: "GPA, out of 4.0",
    text: "Chancellor's List and Dean's List. I transferred in from Manipal, India, after two years there.",
  },
];
