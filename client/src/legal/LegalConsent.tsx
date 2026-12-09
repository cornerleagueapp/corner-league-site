import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { policyUrl, policyVersion, previewDocuments } from "./policies";

type Policy = keyof typeof previewDocuments;

export function LegalConsent({
  checked,
  onChange,
  disabled,
  registration = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  registration?: boolean;
}) {
  const [open, setOpen] = useState<Policy | null>(null);
  const terms = registration ? "Registration Terms" : "Terms of Use";
  const termsId = registration ? "registration-terms" : "consumer-website-terms-of-use";
  const doc = open ? previewDocuments[open] : null;
  const a = (id: Policy, label: string) => (
    <button type="button" className="text-cl-accent underline" onClick={() => setOpen(id)}>
      {label}
    </button>
  );
  return (
    <div className="flex items-start gap-3 text-sm leading-6 text-cl-ink">
      <input
        type="checkbox"
        className="mt-1.5 h-4 w-4 shrink-0 accent-cl-accent"
        aria-label={`I agree to the ${terms} and acknowledge the Privacy Policy.`}
        required
        disabled={disabled}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        I agree to the {a(termsId, terms)} and acknowledge the{" "}
        {a("privacy-policy", "Privacy Policy")}.
      </span>
      <Dialog open={Boolean(doc)} onOpenChange={(visible) => !visible && setOpen(null)}>
        {open && doc && (
          <DialogContent
            aria-describedby={undefined}
            className="max-w-3xl [background:var(--cl-canvas)]"
          >
            <DialogTitle className="pr-9">{doc.title}</DialogTitle>
            <p className="text-cl-muted">Effective December 15, 2026 · Version {policyVersion}</p>
            <a
              className="text-cl-accent underline"
              href={policyUrl(open)}
              target="_blank"
              rel="noreferrer"
            >
              Open the public policy page
            </a>
            {doc.sections.map((section) => (
              <section className="space-y-3" key={section.id}>
                <h3 className="font-bold">{section.heading}</h3>
                {section.paragraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </section>
            ))}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
