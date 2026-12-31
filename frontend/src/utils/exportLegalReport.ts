import type { DealRoom, DisputeRecord, UserProfile } from '../types'
import { formatBDT } from '../data/seed'

/**
 * Generates a clean 3-page printable Incident & Evidence Report for
 * Police / Cyber Crime Investigation handover (Save as PDF via browser print dialog).
 */
export function openLegalReportPdf(
  dispute: DisputeRecord,
  room: DealRoom | undefined,
  buyer: UserProfile | undefined,
  seller: UserProfile | undefined,
) {
  const win = window.open('', '_blank', 'width=900,height=720')
  if (!win) {
    window.alert('Please allow popups to generate the printable PDF report.')
    return
  }

  const chatRows = (room?.messages ?? [])
    .map(
      (m) => `
      <tr>
        <td style="white-space:nowrap;font-family:monospace;font-size:11px;">${m.timestamp}</td>
        <td><strong>${m.senderName}</strong> (${m.senderRole.toUpperCase()})</td>
        <td>${m.text}${m.attachmentName ? ` <em>[File: ${m.attachmentName}]</em>` : ''}</td>
      </tr>`,
    )
    .join('')

  const buyerProofHtml = dispute.buyerEvidence
    .map(
      (e) => `
      <div class="proof-box">
        <strong>${e.label}</strong> (${e.fileName})<br/>
        <span>${e.note}</span><br/>
        <small>${e.timestamp}</small>
        ${e.previewUrl ? `<img src="${e.previewUrl}" style="max-width:220px;margin-top:6px;border-radius:6px;border:1px solid #ccc;" />` : ''}
      </div>`,
    )
    .join('')

  const sellerProofHtml = dispute.sellerEvidence
    .map(
      (e) => `
      <div class="proof-box">
        <strong>${e.label}</strong> (${e.fileName})<br/>
        <span>${e.note}</span><br/>
        <small>${e.timestamp}</small>
        ${e.previewUrl ? `<img src="${e.previewUrl}" style="max-width:220px;margin-top:6px;border-radius:6px;border:1px solid #ccc;" />` : ''}
      </div>`,
    )
    .join('')

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TrustMarket Legal Incident Report — ${dispute.id}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; line-height: 1.5; }
    .page { max-width: 820px; margin: 0 auto 30px; border: 1px solid #cbd5e1; padding: 28px; page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #064e3b; padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 20px; color: #064e3b; }
    h2 { font-size: 15px; color: #064e3b; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-top: 20px; }
    .meta { font-size: 12px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #ecfdf5; color: #064e3b; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; font-size: 12px; }
    .proof-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: #f8fafc; font-size: 12px; }
    .selfie { width: 100%; max-height: 190px; object-fit: cover; border-radius: 8px; border: 2px solid #064e3b; margin-top: 8px; }
    .no-photo { height: 120px; background: #f1f5f9; border: 1px dashed #94a3b8; border-radius: 8px; display: grid; place-items: center; color: #64748b; margin-top: 8px; font-size: 12px; }
    .print-bar { max-width: 820px; margin: 0 auto 14px; text-align: right; }
    @media print { .print-bar { display: none; } body { padding: 0; } .page { border: none; margin: 0; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button onclick="window.print()" style="padding:10px 18px;background:#047857;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">
      Save / Print as PDF
    </button>
  </div>

  <!-- PAGE 1: INCIDENT & TRANSACTION RECORD -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>TrustMarket — Official Incident Report</h1>
        <div class="meta">Prepared for Bangladesh Police / Cyber Security Investigation Unit</div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:12px;">
        <strong>Case ID: ${dispute.id}</strong><br/>
        Generated: ${new Date().toLocaleString('en-GB')}
      </div>
    </div>

    <h2>1. Transaction &amp; Dispute Summary</h2>
    <table>
      <tr><th>Field</th><th>Record Details</th></tr>
      <tr><td>Deal Room ID</td><td style="font-family:monospace;">${dispute.roomId}</td></tr>
      <tr><td>Item / Deal Title</td><td>${dispute.roomTitle}</td></tr>
      <tr><td>Category</td><td>${dispute.category.toUpperCase()}</td></tr>
      <tr><td>Amount Held (TrustPay)</td><td><strong>${formatBDT(dispute.amount)}</strong></td></tr>
      <tr><td>Payment Method &amp; Ref</td><td style="font-family:monospace;">${room?.paymentMethod ?? 'bKash'} · ${room?.paymentRef ?? 'N/A'}</td></tr>
      <tr><td>Dispute Status</td><td>${dispute.status.toUpperCase()} (${dispute.resolution.replace('_', ' ')})</td></tr>
      <tr><td>Reported Reason</td><td>${dispute.reason}</td></tr>
      <tr><td>Description</td><td>${dispute.description}</td></tr>
      <tr><td>Date Filed</td><td>${dispute.createdAt}</td></tr>
    </table>

    <h2>2. Platform Role Statement</h2>
    <p style="font-size:12px;color:#334155;">
      TrustMarket operates as a trusted transaction layer connecting verified buyers and sellers through private Deal Rooms and an authorized payment provider escrow mechanism (TrustPay). Sensitive identity records are disclosed strictly for authorized legal investigation procedures upon formal complaint.
    </p>
    <p style="font-size:11px;color:#64748b;margin-top:26px;">Page 1 of 3 — TrustMarket Legal Evidence Dossier</p>
  </div>

  <!-- PAGE 2: VERIFIED PROFILES & PRIVATE DEAL-TIME SELFIES -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>Identity Records &amp; Deal-Time Selfies</h1>
        <div class="meta">Restricted Biometric Snapshot Comparison — Case ${dispute.id}</div>
      </div>
      <div style="font-family:monospace;font-size:12px;">Page 2 of 3</div>
    </div>

    <div class="grid2">
      <div class="card">
        <strong style="color:#064e3b;font-size:14px;">BUYER PROFILE</strong><br/>
        Name: <strong>${buyer?.name ?? dispute.buyerName}</strong><br/>
        Email: ${buyer?.email ?? 'Recorded in vault'}<br/>
        Phone: ${buyer?.phone ?? 'Recorded in vault'}<br/>
        City: ${buyer?.city ?? 'Bangladesh'}<br/>
        NID (Masked): <span style="font-family:monospace;">${buyer?.nidMasked ?? 'Verified'}</span><br/>
        KYC Status: ${buyer?.verificationStatus ?? 'verified'}<br/>
        Reliability Score: ${buyer?.reliability.score ?? '—'}/100<br/>
        <strong>Private Selfie at Deal Lock:</strong>
        ${room?.buyerSelfie ? `<img class="selfie" src="${room.buyerSelfie}" />` : `<div class="no-photo">No live selfie stored in this demo room</div>`}
        <small>${room?.buyerSelfieAt ?? ''}</small>
      </div>

      <div class="card">
        <strong style="color:#b45309;font-size:14px;">SELLER PROFILE</strong><br/>
        Name: <strong>${seller?.name ?? dispute.sellerName}</strong><br/>
        Email: ${seller?.email ?? 'Recorded in vault'}<br/>
        Phone: ${seller?.phone ?? 'Recorded in vault'}<br/>
        City: ${seller?.city ?? 'Bangladesh'}<br/>
        NID (Masked): <span style="font-family:monospace;">${seller?.nidMasked ?? 'Verified'}</span><br/>
        KYC Status: ${seller?.verificationStatus ?? 'verified'}<br/>
        Reliability Score: ${seller?.reliability.score ?? '—'}/100<br/>
        <strong>Private Selfie at Deal Creation:</strong>
        ${room?.sellerSelfie ? `<img class="selfie" src="${room.sellerSelfie}" />` : `<div class="no-photo">No live selfie stored in this demo room</div>`}
        <small>${room?.sellerSelfieAt ?? ''}</small>
      </div>
    </div>

    <h2>Proposal Terms Locked by Both Parties</h2>
    <table>
      <tr><th>Field</th><th>Locked Value</th></tr>
      ${(room?.proposalFields ?? []).map((f) => `<tr><td>${f.label}</td><td>${f.value}</td></tr>`).join('')}
    </table>
    <p style="font-size:11px;color:#64748b;margin-top:24px;">Page 2 of 3 — Strictly Confidential Legal Handover</p>
  </div>

  <!-- PAGE 3: CHAT TRANSCRIPT & DUAL-PARTY EVIDENCE -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>Conversation Log &amp; Submitted Evidence</h1>
        <div class="meta">Complete immutable trail — Case ${dispute.id}</div>
      </div>
      <div style="font-family:monospace;font-size:12px;">Page 3 of 3</div>
    </div>

    <h2>1. Evidence Submitted by Both Parties</h2>
    <div class="grid2">
      <div>
        <strong style="font-size:12px;color:#064e3b;">BUYER PROOF (${dispute.buyerEvidence.length})</strong>
        ${buyerProofHtml || '<p class="meta">No files submitted.</p>'}
      </div>
      <div>
        <strong style="font-size:12px;color:#b45309;">SELLER PROOF (${dispute.sellerEvidence.length})</strong>
        ${sellerProofHtml || '<p class="meta">No files submitted.</p>'}
      </div>
    </div>

    <h2>2. Deal Room Chat Transcript</h2>
    <table>
      <tr><th>Time</th><th>Sender</th><th>Message</th></tr>
      ${chatRows || '<tr><td colspan="3">No chat messages logged.</td></tr>'}
    </table>

    <h2>3. Admin Resolution &amp; Handover Sign-off</h2>
    <p style="font-size:12px;"><strong>Admin Note:</strong> ${dispute.adminNote ?? 'Pending final investigation decision.'}</p>
    <div class="grid2" style="margin-top:34px;">
      <div style="border-top:1px solid #334155;padding-top:6px;font-size:11px;">TrustMarket Compliance Admin Signature</div>
      <div style="border-top:1px solid #334155;padding-top:6px;font-size:11px;">Receiving Officer (Police / Cyber Unit)</div>
    </div>
  </div>
</body>
</html>`

  win.document.open()
  win.document.write(html)
  win.document.close()
}
