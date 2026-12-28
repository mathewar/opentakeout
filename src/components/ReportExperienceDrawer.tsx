"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { FileArchive, GitPullRequest, Lock, MessageSquarePlus, Shield, X } from "lucide-react";
import { useState } from "react";
import { getServiceIssueUrl, SITE_CONFIG } from "@/lib/config";
import { reportRepository } from "@/lib/repository";
import type { UserExportReportInput } from "@/schema/report";

interface ReportExperienceDrawerProps {
  serviceSlug: string;
  serviceName: string;
}

export function ReportExperienceDrawer({
  serviceSlug,
  serviceName,
}: ReportExperienceDrawerProps) {
  const isEnabled = SITE_CONFIG.enableUserReports;
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<UserExportReportInput["request_scope"]>("full_archive");
  const [outcome, setOutcome] = useState<UserExportReportInput["outcome"]>("delivered");
  const [hours, setHours] = useState<string>("24");
  const [stateCode, setStateCode] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isEnabled) return;
    setSubmitting(true);
    setStatusMessage(null);

    const parsedHours = hours.trim() === "" ? null : Number(hours);
    const res = await reportRepository.submitReport({
      service_slug: serviceSlug,
      request_scope: scope,
      user_us_state: stateCode.trim() ? stateCode.trim().toUpperCase() : null,
      outcome,
      turnaround_hours:
        parsedHours !== null && Number.isFinite(parsedHours) ? parsedHours : null,
      observed_formats: [],
      client_zip_manifest_verified: false,
      notes: notes.trim() || null,
    });

    setSubmitting(false);
    if (res.ok) {
      setStatusMessage("Thank you — your anonymized wait-time report was recorded.");
    } else {
      setStatusMessage(res.error);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-3 py-2 text-xs font-semibold text-[#4a4843] hover:border-[#141413] hover:text-[#141413] transition-colors"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>
            {isEnabled
              ? "Report Your Wait Time"
              : "Report Your Wait Time (Phase 2 — Coming Soon)"}
          </span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-[#dfdbd2] bg-white shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4 border-b border-[#ece8df] px-6 py-4">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
                {isEnabled
                  ? "Crowdsourced Verification"
                  : "Phase 2 Roadmap · Community Telemetry Seam"}
              </p>
              <Dialog.Title className="mt-1 font-serif text-xl font-bold text-[#141413]">
                Report Your {serviceName} Export Experience
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close drawer"
                className="rounded-sm p-1.5 text-[#6e6a62] hover:bg-[#f1efe9] hover:text-[#141413]"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {!isEnabled && (
              <div className="mb-5 rounded-sm border border-[#b7791f]/35 bg-[#fef6e4] p-4 text-xs leading-relaxed text-[#8a560b]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Phase 1 Static Deployment — Crowdsourced Backend Standby</span>
                </div>
                <p className="mt-1.5">
                  Live user rating submissions are architected and ready to activate
                  (PostgreSQL schema in{" "}
                  <code className="font-mono">supabase/migrations/001_user_reports.sql</code>
                  , toggleable via{" "}
                  <code className="font-mono">NEXT_PUBLIC_ENABLE_USER_REPORTS=true</code>
                  ). In the meantime, you can submit verified corrections or wait-time
                  evidence directly via GitHub.
                </p>
                <a
                  href={getServiceIssueUrl(serviceSlug, serviceName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-sm bg-[#141413] px-3 py-1.5 font-semibold text-white hover:bg-[#0f4c5c]"
                >
                  <GitPullRequest className="h-3.5 w-3.5" />
                  Submit Evidence on GitHub ↗
                </a>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                  Request Scope
                </label>
                <select
                  disabled={!isEnabled}
                  value={scope}
                  onChange={(e) =>
                    setScope(e.target.value as UserExportReportInput["request_scope"])
                  }
                  className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-white px-3 py-2 text-sm disabled:bg-[#f1efe9] disabled:text-[#6e6a62]"
                >
                  <option value="full_archive">Full Account Archive</option>
                  <option value="selective_category">Selective Category Request</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                  Observed Outcome
                </label>
                <select
                  disabled={!isEnabled}
                  value={outcome}
                  onChange={(e) =>
                    setOutcome(e.target.value as UserExportReportInput["outcome"])
                  }
                  className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-white px-3 py-2 text-sm disabled:bg-[#f1efe9] disabled:text-[#6e6a62]"
                >
                  <option value="delivered">Delivered Successfully</option>
                  <option value="confirm_email_missed">
                    Stalled by Confirmation Email Trap
                  </option>
                  <option value="link_expired">Download Link Expired Before Retrieval</option>
                  <option value="stalled_over_45d">Stalled Over 45 Calendar Days</option>
                  <option value="rejected_state_gate">Rejected Due to Non-CA State</option>
                  <option value="broken_portal">Broken Portal / Dead Link</option>
                  <option value="incomplete_data">Delivered But Missing Key Data</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                    Actual Wait (Hours)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    disabled={!isEnabled}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] px-3 py-2 font-mono text-sm disabled:bg-[#f1efe9]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                    US State (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    placeholder="CA"
                    disabled={!isEnabled}
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] px-3 py-2 font-mono text-sm uppercase disabled:bg-[#f1efe9]"
                  />
                </div>
              </div>

              {/* Live Zero-PII Client-Side ZIP Manifest Inspector */}
              <div className="rounded-sm border border-[#0f4c5c]/30 bg-[#f4f9fa] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#141413]">
                    <FileArchive className="h-4 w-4 text-[#0f4c5c]" />
                    <span>Zero-PII Browser-Only ZIP Inspector</span>
                  </div>
                  <span className="rounded-sm bg-[#e7f4ed] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0f5132]">
                    LIVE
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534e]">
                  Already downloaded your {serviceName} takeout <code>.zip</code>? Inspect
                  file extensions and directory headers locally in your browser—zero bytes
                  are ever uploaded—and generate a verified GitHub evidence report.
                </p>
                <a
                  href={`/inspect?service=${serviceSlug}`}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-sm bg-[#0f4c5c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0a3844] transition-colors"
                >
                  <span>Inspect {serviceName} ZIP Locally →</span>
                </a>
              </div>

              <div>
                <label className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                  Notes (Optional, Do Not Include Personal Info)
                </label>
                <textarea
                  rows={3}
                  disabled={!isEnabled}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe any broken deep links, surprise lookback cutoffs, or unexpected file formats..."
                  className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] px-3 py-2 text-sm disabled:bg-[#f1efe9]"
                />
              </div>

              {statusMessage && (
                <div className="rounded-sm border border-[#dfdbd2] bg-[#f1efe9] p-3 text-xs text-[#141413]">
                  {statusMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={!isEnabled || submitting}
                className="w-full rounded-sm bg-[#0f4c5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0a3844] disabled:cursor-not-allowed disabled:bg-[#c5bfb3]"
              >
                {isEnabled
                  ? submitting
                    ? "Submitting..."
                    : "Submit Anonymized Report"
                  : "Available When Phase 2 Backend Is Enabled"}
              </button>
            </form>

            <div className="mt-5 flex items-start gap-2 text-[11px] text-[#6e6a62]">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f4c5c]" />
              <span>
                SLA Drift Alerting triggers automatically once &ge; 10 verified reports in a
                trailing 60-day window show turnaround exceeding the documented ceiling or
                &gt;25% failure rate.
              </span>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
