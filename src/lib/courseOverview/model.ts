export type OverviewLink = { label: string; href: string };
export type OverviewAssessment = {
  id: string;
  label: string;
  code?: string;
  minutes?: number;
  marks?: number;
  weight: string;
  summary: string;
};
export type OverviewTopic = {
  number?: string;
  title: string;
  assessedIn: string[];
  subtopics?: string[];
  note?: string;
};
export type OverviewOption = { code: string; title: string; british?: boolean };
export type CourseOverviewVariant = {
  id: string;
  name: string;
  code: string;
  summary: string;
  assessments: OverviewAssessment[];
  topics?: OverviewTopic[];
  topicNote?: string;
  options?: { label: string; intro: string; choices: OverviewOption[] }[];
  requirements: { label: string; text: string; items?: { text: string; assessedIn?: string }[] }[];
  sources: OverviewLink[];
};
