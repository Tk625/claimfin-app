export const DOCUMENT_KEYS = [
  { key: 'policyCard', label: 'Policy Card' },
  { key: 'policyWording', label: 'Policy Wording' },
  { key: 'finalBill', label: 'Final Bill' },
  { key: 'dischargeSummary', label: 'Discharge Summary' },
  { key: 'consultationReports', label: 'Consultation Reports' },
  { key: 'cancelledCheck', label: 'Cancelled Check' },
  { key: 'addressProof', label: 'Address Proof' },
] as const;

export const WHATSAPP_HELP_NUMBER = '+919217984650';

export type DocumentKey = (typeof DOCUMENT_KEYS)[number]['key'];
