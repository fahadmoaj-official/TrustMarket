import { formatBDT } from '../data/seed'
import type { DealRoom, DisputeRecord, UserProfile } from '../types'

/**
 * Generates an UNMASKED multi-page printable Police / Cyber Crime Incident Dossier.
 * Includes full NID numbers, full personal details from signup, both deal-time selfies,
 * locked proposal terms, chat transcript, strike history, and dual-party proof.
 */
export function openLegalReportPdf(
  dispute: DisputeRecord,
  room: DealRoom | undefined,
  buyer: UserProfile | undefined,
  seller: UserProfile | undefined,
) {
  const win = window.open('', '_blank', 'width=940,height=740')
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

  const renderProofs = (items: DisputeRecord['buyerEvidence']) =>
    items
      .map(
        (e) => `
        <div class="proof-box">
          <strong>${e.label}</strong> (${e.fileName})<br/>
          <span>${e.note}</span><br/>
          <small>${e.timestamp}</small>
          ${e.previewUrl ? `<img src="${e.previewUrl}" style="max-width:210px;margin-top:6px;border-radius:6px;border:1px solid #cbd5e1;display:block;" />` : ''}
        </div>`,
      )
      .join('') || '<p class="meta">No files submitted.</p>'

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TrustMarket Official Police Dossier — ${dispute.id}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 26px; line-height: 1.5; }
    .page { max-width: 820px; margin: 0 auto 28px; border: 1px solid #cbd5e1; padding: 28px; page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #064e3b; padding-bottom: 12px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 20px; color: #064e3b; }
    h2 { font-size: 14px; color: #064e3b; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-top: 18px; }
    .meta { font-size: 12px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; vertical-align: top; }
    th { background: #ecfdf5; color: #064e3b; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; font-size: 12px; }
    .proof-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: #f8fafc; font-size: 12px; }
    .selfie { width: 100%; max-height: 185px; object-fit: cover; border-radius: 8px; border: 2px solid #064e3b; margin-top: 8px; }
    .no-photo { height: 110px; background: #f1f5f9; border: 1px dashed #94a3b8; border-radius: 8px; display: grid; place-items: center; color: #64748b; margin-top: 8px; font-size: 11px; }
    .warn { color: #b91c1c; font-weight: 700; }
    .print-bar { max-width: 820px; margin: 0 auto 14px; text-align: right; }
    @media print { .print-bar { display: none; } body { padding: 0; } .page { border: none; margin: 0; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button onclick="window.print()" style="padding:10px 18px;background:#047857;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">
      Print / Save Official PDF
    </button>
  </div>

  <!-- PAGE 1: FULL INCIDENT SUMMARY -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>TrustMarket — Official Police &amp; Cyber Crime Dossier</h1>
        <div class="meta">Unmasked Legal Handover Document (Strictly Confidential)</div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:12px;">
        <strong>Case ID: ${dispute.id}</strong><br/>
        Issued: ${new Date().toLocaleString('en-GB')}
      </div>
    </div>

    <h2>1. Transaction &amp; Complaint Record</h2>
    <table>
      <tr><th>Field</th><th>Full Unmasked Record</th></tr>
      <tr><td>Deal Room ID</td><td style="font-family:monospace;">${dispute.roomId}</td></tr>
      <tr><td>Deal Title</td><td>${dispute.roomTitle}</td></tr>
      <tr><td>Category</td><td>${dispute.category.toUpperCase()}</td></tr>
      <tr><td>Amount</td><td><strong>${formatBDT(dispute.amount)}</strong></td></tr>
      <tr><td>Payment Method &amp; Ref</td><td style="font-family:monospace;">${room?.paymentMethod ?? 'N/A'} · ${room?.paymentRef ?? 'N/A'}</td></tr>
      <tr><td>Duration / Validity</td><td>${room?.durationDays ?? 'N/A'} days</td></tr>
      <tr><td>Status</td><td>${dispute.status.toUpperCase()} (${dispute.resolution.replace('_', ' ')})</td></tr>
      <tr><td>Auto-Released After 6h?</td><td>${room?.autoReleased || dispute.autoReleasedDeal ? 'YES (6-hour timer expired)' : 'NO'}</td></tr>
      <tr><td>Complaint Reason</td><td>${dispute.reason}</td></tr>
      <tr><td>Details</td><td>${dispute.description}</td></tr>
      <tr><td>Filed At</td><td>${dispute.createdAt}</td></tr>
    </table>

    <h2>2. Locked Proposal Terms</h2>
    <table>
      <tr><th>Term</th><th>Locked Value</th></tr>
      ${(room?.proposalFields ?? []).map((f) => `<tr><td>${f.label}</td><td>${f.value}</td></tr>`).join('') || '<tr><td colspan="2">No proposal fields attached.</td></tr>'}
    </table>
    <p class="meta" style="margin-top:20px;">Page 1 of 3 — Unmasked Legal Record for Law Enforcement</p>
  </div>

  <!-- PAGE 2: FULL UNMASKED PERSONAL PROFILES + SELFIES -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>Unmasked Identity &amp; Biometric Comparison</h1>
        <div class="meta">Full NID &amp; Personal Registration Details — Case ${dispute.id}</div>
      </div>
      <div style="font-family:monospace;font-size:12px;">Page 2 of 3</div>
    </div>

    <div class="grid2">
      <div class="card">
        <strong style="color:#064e3b;font-size:14px;">BUYER (FULL UNMASKED)</strong><br/>
        Account ID: <span style="font-family:monospace;">${buyer?.id ?? dispute.buyerId}</span><br/>
        Username: <strong>@${buyer?.username ?? '—'}</strong><br/>
        Full Name: <strong>${buyer?.name ?? dispute.buyerName}</strong><br/>
        <span class="warn">Full NID Number: ${buyer?.nidFull ?? 'Not stored'}</span><br/>
        Email: ${buyer?.email ?? '—'}<br/>
        Phone: ${buyer?.phone ?? '—'}<br/>
        Address / City: ${buyer?.city ?? '—'}<br/>
        Joined: ${buyer?.joinedAt ?? '—'}<br/>
        Verified At: ${buyer?.verifiedAt ?? '—'}<br/>
        Account State: <strong>${buyer?.accountState ?? 'active'}</strong><br/>
        Strikes: <strong>${buyer?.strikes ?? 0}/3</strong><br/>
        Reliability Score: ${buyer?.reliability.score ?? '—'}/100<br/>
        <strong>Private Entry Selfie:</strong>
        ${room?.buyerSelfie ? `<img class="selfie" src="${room.buyerSelfie}" />` : `<div class="no-photo">No entry selfie stored</div>`}
        <small>${room?.buyerSelfieAt ?? ''}</small>
      </div>

      <div class="card">
        <strong style="color:#b45309;font-size:14px;">SELLER (FULL UNMASKED)</strong><br/>
        Account ID: <span style="font-family:monospace;">${seller?.id ?? dispute.sellerId}</span><br/>
        Username: <strong>@${seller?.username ?? '—'}</strong><br/>
        Full Name: <strong>${seller?.name ?? dispute.sellerName}</strong><br/>
        <span class="warn">Full NID Number: ${seller?.nidFull ?? 'Not stored'}</span><br/>
        Email: ${seller?.email ?? '—'}<br/>
        Phone: ${seller?.phone ?? '—'}<br/>
        Address / City: ${seller?.city ?? '—'}<br/>
        Joined: ${seller?.joinedAt ?? '—'}<br/>
        Verified At: ${seller?.verifiedAt ?? '—'}<br/>
        Account State: <strong>${seller?.accountState ?? 'active'}</strong><br/>
        Strikes: <strong>${seller?.strikes ?? 0}/3</strong><br/>
        Reliability Score: ${seller?.reliability.score ?? '—'}/100<br/>
        <strong>Private Creation Selfie:</strong>
        ${room?.sellerSelfie ? `<img class="selfie" src="${room.sellerSelfie}" />` : `<div class="no-photo">No creation selfie stored</div>`}
        <small>${room?.sellerSelfieAt ?? ''}</small>
      </div>
    </div>

    <h2>Strike &amp; Violation History</h2>
    <table>
      <tr><th>Party</th><th>Recorded Violations</th></tr>
      <tr><td>Buyer (${buyer?.name ?? dispute.buyerName})</td><td>${(buyer?.strikeReasons ?? []).join('<br/>') || 'None'}</td></tr>
      <tr><td>Seller (${seller?.name ?? dispute.sellerName})</td><td>${(seller?.strikeReasons ?? []).join('<br/>') || 'None'}</td></tr>
    </table>
    <p class="meta" style="margin-top:20px;">Page 2 of 3 — Strictly Confidential Legal Handover</p>
  </div>

  <!-- PAGE 3: CHAT LOG & DUAL-PARTY EVIDENCE -->
  <div class="page">
    <div class="hdr">
      <div>
        <h1>Chat Transcript &amp; Evidence Files</h1>
        <div class="meta">Complete immutable log — Case ${dispute.id}</div>
      </div>
      <div style="font-family:monospace;font-size:12px;">Page 3 of 3</div>
    </div>

    <h2>1. Submitted Evidence</h2>
    <div class="grid2">
      <div><strong style="font-size:12px;color:#064e3b;">BUYER PROOF (${dispute.buyerEvidence.length})</strong>${renderProofs(dispute.buyerEvidence)}</div>
      <div><strong style="font-size:12px;color:#b45309;">SELLER PROOF (${dispute.sellerEvidence.length})</strong>${renderProofs(dispute.sellerEvidence)}</div>
    </div>

    <h2>2. Full Room Conversation</h2>
    <table>
      <tr><th>Time</th><th>Sender</th><th>Message</th></tr>
      ${chatRows || '<tr><td colspan="3">No messages logged.</td></tr>'}
    </table>

    <h2>3. Admin Decision &amp; Signatures</h2>
    <p style="font-size:12px;"><strong>Admin Note:</strong> ${dispute.adminNote ?? 'Pending review.'}</p>
    <div class="grid2" style="margin-top:34px;">
      <div style="border-top:1px solid #334155;padding-top:6px;font-size:11px;">TrustMarket Authorized Admin</div>
      <div style="border-top:1px solid #334155;padding-top:6px;font-size:11px;">Police / Cyber Crime Receiving Officer</div>
    </div>
  </div>
</body>
</html>`

  win.document.open()
  win.document.write(html)
  win.document.close()
}
