import { Resend } from "resend";

import { formatUsd } from "@/lib/format";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface ReportEmailParams {
  to: string;
  shareUrl: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  isHighValue: boolean;
  pricingLastVerified: string;
}

export function buildReportEmailContent(params: ReportEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const annual = formatUsd(params.totalAnnualSavings);
  const monthly = formatUsd(params.totalMonthlySavings);
  const current = formatUsd(params.currentMonthlyCost);
  const optimized = formatUsd(params.optimizedMonthlyCost);
  const safeUrl = escapeHtml(params.shareUrl);

  const subject =
    params.totalMonthlySavings >= 50
      ? `Your TokenTrim LLM Audit — Save ${annual}/year`
      : "Your TokenTrim LLM Cost Audit Report";

  const meterlineNoteHtml = params.isHighValue
    ? `<p style="margin:16px 0;padding:12px 14px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:14px;">
        <strong>Savings above $1,000/month:</strong> Meterline's committed-use capacity (assumed flat 20% off optimized list spend) and routing gateway can unlock additional savings. Reply to this email to book a 15-minute review.
      </p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#15803d;">
        TokenTrim by Meterline
      </p>
      <h1 style="margin:12px 0 8px;font-size:24px;line-height:1.25;">
        ${params.totalMonthlySavings >= 50 ? `Potential savings: ${escapeHtml(annual)}/year` : "Your stack is already lean"}
      </h1>
      <p style="margin:0 0 18px;font-size:14px;color:#475569;">
        Here is your permanent, shareable LLM cost breakdown based on published list prices verified ${escapeHtml(params.pricingLastVerified)}.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <tr>
          <td style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px 0 0 6px;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Current / mo</div>
            <div style="font-size:18px;font-weight:700;margin-top:4px;">${escapeHtml(current)}</div>
          </td>
          <td style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Optimised / mo</div>
            <div style="font-size:18px;font-weight:700;color:#15803d;margin-top:4px;">${escapeHtml(optimized)}</div>
          </td>
          <td style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Monthly savings</div>
            <div style="font-size:18px;font-weight:700;color:#15803d;margin-top:4px;">${escapeHtml(monthly)}</div>
          </td>
        </tr>
      </table>
      ${meterlineNoteHtml}
      <p style="margin:20px 0;">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#15803d;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
          View &amp; share your report →
        </a>
      </p>
      <p style="margin:18px 0 0;font-size:12px;color:#64748b;line-height:1.5;">
        Privacy note: Your email address and company name are automatically stripped from the public report URL. Only models, token volumes, and savings are visible to others.
      </p>
    </div>
  </body>
</html>`;

  const text = [
    "TokenTrim by Meterline — Your LLM Cost Audit",
    "",
    `Current monthly spend: ${current}`,
    `Optimised monthly spend: ${optimized}`,
    `Monthly savings: ${monthly} (${annual}/year)`,
    "",
    `View & share your report: ${params.shareUrl}`,
    "",
    params.isHighValue
      ? "Savings exceed $1,000/month — reply to book a 15-minute Meterline committed-capacity review."
      : "",
    "Your email and company name are stripped from the public report URL.",
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export async function sendReportEmail(
  params: ReportEmailParams,
): Promise<{ sent: boolean; note?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your_resend")) {
    return { sent: false, note: "Transactional email is not configured in this environment." };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";
  const resend = new Resend(apiKey);
  const { subject, html, text } = buildReportEmailContent(params);

  try {
    const response = await resend.emails.send({
      from,
      to: [params.to],
      subject,
      html,
      text,
    });

    if (response.error) {
      return { sent: false, note: response.error.message || "Email delivery failed." };
    }
    return { sent: true };
  } catch {
    return { sent: false, note: "Could not deliver email right now; your report link is still ready." };
  }
}
