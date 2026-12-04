import catalog from "./documents.json";

const qa = /^https:\/\/qa\.api\.cornerleague\.com(?:\/|$)/i.test(
  import.meta.env.VITE_API_BASE || import.meta.env.VITE_API_URL || "",
);
const origin = qa ? "https://qa.admin.cornerleague.com" : "https://admin.cornerleague.com";
export const policyVersion = catalog.version;
export const previewDocuments = catalog.documents;

export function policyUrl(slug: string, section?: string) {
  return `${origin}/policies/${slug}.html${section ? "#" + section : ""}`;
}

export type ParticipantLegalAcceptance = {
  context: "participant-registration";
  version: string;
  accepted: true;
};
export const participantLegalAcceptance = {
  context: "participant-registration",
  version: policyVersion,
  accepted: true,
} satisfies ParticipantLegalAcceptance;
