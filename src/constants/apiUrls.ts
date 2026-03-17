export const API_URLS = {
  // Match Android sample app's default QA URL (qa1api.qa.nimbbl.tech)
  QA: 'https://qa1api.qa.nimbbl.tech/',
  PRE_PROD: 'https://apipp.nimbbl.tech/',
  PROD: 'https://api.nimbbl.tech/',
} as const;

export type Environment = keyof typeof API_URLS;
