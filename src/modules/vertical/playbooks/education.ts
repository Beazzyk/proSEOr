import type { IndustryPlaybook } from '../types';

export const EducationPlaybook: IndustryPlaybook = {
  industry: 'education',
  // local_education: schools, language schools, private tutors (localSeoRequired: true)
  // online_education: e-learning platforms, bootcamps (localSeoRequired: false — subtype override)
  subtypes: ['local_education', 'online_education'],
  signals: {
    required: ['level'],
    optional: ['city', 'district', 'subjectArea', 'courseType', 'accreditation'],
  },
  keywordPatterns: [
    '{subjectArea} szkoła {city}',
    '{subjectArea} kurs {city}',
    'szkoła językowa {city}',
    'kurs {subjectArea} online',
    'kurs {subjectArea} {city} opinie',
    '{level} {subjectArea} certyfikat',
  ],
  localSeoRequired: true,
  contentSections: [
    'Program nauczania',
    'Kwalifikacje nauczycieli i pedagodzy',
    'Certyfikaty i akredytacje MEN',
    'Lokalizacja i godziny zajęć',
    'Opinie słuchaczy',
  ],
  faqTemplates: [
    'Jakie certyfikaty oferuje szkoła w {city}?',
    'Czy kurs {subjectArea} jest akredytowany przez MEN?',
    'Jak długo trwa kurs {subjectArea}?',
    'Czy można uczyć się {subjectArea} online?',
    'Ile kosztuje kurs {subjectArea} w {city}?',
    'Jakie są kwalifikacje pedagogiczne nauczycieli?',
  ],
  benchmarks: {
    // local_education benchmark (word-count heavy, local FAQ focus — D-03)
    // online_education subtype has higher avgFaqCount (~9) around course outcomes — handled via subtype override when implemented
    avgWordCount: 1600,
    avgFaqCount: 7,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
