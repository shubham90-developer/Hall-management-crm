'use client'

import { Fraunces, Manrope } from 'next/font/google'

const fraunces = Fraunces({ subsets: ['latin'] })
const manrope = Manrope({ subsets: ['latin'] })

const styles = `
/* Colors */
.hm-modal {
  --surface: #ffffff;
  --soft: #f8fafc;
  --tint: #eef2ff;
  --line: #dbe3f0;
  --text: #0f172a;
  --muted: #0f172a;
  --brand: #4338ca;
}
[data-bs-theme='dark'] .hm-modal {
  --surface: #1e212b;
  --soft: #272b37;
  --tint: #2e2f55;
  --line: #3f4759;
  --text: #f8fafc;
  --muted: #f1f5f9;
  --brand: #6366f1;
}

/* Fonts */
.hm-modal, .hm-modal * { font-family: ${manrope.style.fontFamily} !important; }
.hm-modal .modal-title, .hm-modal h5, .hm-modal h6 { font-family: ${fraunces.style.fontFamily} !important; }
.hm-modal .modal-body { font-size: 13px; line-height: 1.5; }

/* Modal */
.hm-modal .modal-content { background: var(--surface); color: var(--text); border: 0; border-radius: 14px; overflow: hidden; }
.hm-modal .modal-header { padding: 12px 20px; background: var(--tint); border-bottom: 1px solid var(--line); }
.hm-modal .modal-title { font-size: 18px; font-weight: 600; color: var(--text); }
.hm-modal .modal-body { padding: 16px 20px; }

/* Full screen */
.hm-modal .modal-dialog, .modal-dialog.hm-modal { width: 100% !important; max-width: 100% !important; height: 100%; margin: 0 !important; }
.hm-modal .modal-content { height: 100% !important; max-height: 100% !important; border-radius: 0 !important; }
.hm-modal .modal-content > form { display: flex; flex-direction: column; min-height: 0; height: 100%; }
.hm-modal .modal-header, .hm-modal .modal-footer { flex-shrink: 0; }
.hm-modal .modal-body { flex: 1 1 auto; min-height: 0; max-height: none !important; overflow-y: auto; }

/* Tabs */
.hm-modal .row.mb-4:has(.booking-tab-card) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0 0 16px !important; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div { width: auto; max-width: none; min-width: 0; margin: 0; padding: 0; }
@media (min-width: 1200px) { .hm-modal .row.mb-4:has(.booking-tab-card) { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } }
@media (max-width: 575px) { .hm-modal .row.mb-4:has(.booking-tab-card) { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(1) { --tab: #eef2ff; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(2) { --tab: #ecfdf5; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(3) { --tab: #fff7ed; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(4) { --tab: #f0f9ff; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(5) { --tab: #fdf2f8; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(6) { --tab: #faf5ff; }
.hm-modal .row.mb-4:has(.booking-tab-card) > div:nth-child(7) { --tab: #fefce8; }
[data-bs-theme='dark'] .hm-modal .booking-tab-card { --tab: var(--soft) !important; }
.hm-modal .booking-tab-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; height: 100%; min-height: 72px; padding: 10px 8px; text-align: center; cursor: pointer; background: var(--tab, var(--surface)); color: var(--text); border: 1px solid var(--line); border-radius: 12px; box-shadow: none; transition: border-color 0.2s, background-color 0.2s; }
.hm-modal .booking-tab-card > * { margin: 0 !important; }
.hm-modal .booking-tab-card div { display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 0 !important; text-align: center; }
.hm-modal .booking-tab-card h6 { font-size: 14px; font-weight: 600; line-height: 1.3; color: inherit; }
.hm-modal .booking-tab-card small { font-size: 11px; line-height: 1.3; color: var(--muted); }
.hm-modal .booking-tab-card:hover { border-color: var(--brand); transform: none; box-shadow: none; }
.hm-modal .booking-tab-card.active { background: var(--brand); border-color: var(--brand); color: #fff !important; box-shadow: none; }
.hm-modal .booking-tab-card.active small { color: #fff; }

/* Cards */
.hm-modal .card { margin-bottom: 12px; background: var(--surface); border: 1px solid var(--line) !important; border-radius: 10px; box-shadow: none !important; }
.hm-modal .card-header { padding: 10px 16px; background: var(--tint) !important; border-bottom: 1px solid var(--line); border-radius: 9px 9px 0 0; }
.hm-modal .card-header h5 { font-size: 15px; font-weight: 600; color: var(--text); }
.hm-modal .card-header.bg-warning-subtle { background: #fef3c7 !important; }
.hm-modal .card-header.bg-info-subtle { background: #e0f2fe !important; }
.hm-modal .card-header.bg-success-subtle { background: #dcfce7 !important; }
.hm-modal .card-header[class*='-subtle']:not(.bg-primary-subtle):not(.bg-light-subtle) h5 { color: #0f172a; }
.hm-modal .card-body { padding: 16px; }
.hm-modal .card-footer { padding: 10px 16px; background: var(--soft); border-top: 1px solid var(--line); border-radius: 0 0 9px 9px; }
.hm-modal .card-footer .mt-4, .hm-modal .card-body .mt-5 { margin-top: 0 !important; }
.hm-modal .card-body form > .mt-5 { margin-top: 16px !important; }

/* Form */
.hm-modal .row.g-3 { --bs-gutter-x: 12px; --bs-gutter-y: 12px; }
.hm-modal .form-label { margin-bottom: 4px; font-size: 12px; font-weight: 700; color: var(--muted); }
.hm-modal .form-control, .hm-modal .form-select { min-height: 36px; padding-top: 6px; padding-bottom: 6px; font-size: 13px; font-weight: 500; color: var(--text); background-color: var(--surface); border: 1px solid var(--line); border-radius: 8px; }
.hm-modal textarea.form-control { min-height: 68px; }
.hm-modal .form-control::placeholder { color: #64748b; }
.hm-modal .form-control:focus, .hm-modal .form-select:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2); }
.hm-modal .form-control:disabled, .hm-modal .form-select:disabled, .hm-modal input.form-control[readonly]:not(.flatpickr-input) { background-color: var(--soft); }

/* Buttons */
.hm-modal .btn { padding: 7px 14px; font-size: 13px; font-weight: 700; border-radius: 8px; }
.hm-modal .btn-sm { padding: 4px 10px; font-size: 12px; }
.hm-modal .btn-primary { background: var(--brand); border-color: var(--brand); color: #fff; }
.hm-modal .btn-light { background: var(--surface); border: 1px solid var(--line); color: var(--text); }

/* Tables */
.hm-modal table { width: 100%; border-collapse: collapse; font-size: 13px; }
.hm-modal table th, .hm-modal table td { padding: 8px 10px; color: var(--text); border: 1px solid var(--line) !important; }
.hm-modal table thead th { font-weight: 800; background: var(--tint); }
.hm-modal table tbody tr:nth-child(even) td { background: var(--soft); }

/* Amount boxes */
.hm-modal .row > div:has(> .text-muted.small) { display: flex; flex-direction: column; }
.hm-modal .row > div:has(> .text-muted.small) > .text-muted { padding: 7px 10px 0; font-size: 12px; font-weight: 600; color: var(--muted) !important; background: var(--soft); border: 1px solid var(--line); border-bottom: 0; border-radius: 8px 8px 0 0; }
.hm-modal .row > div:has(> .text-muted.small) > .fw-semibold { padding: 2px 10px 7px; font-size: 15px; background: var(--soft); border: 1px solid var(--line); border-top: 0; border-radius: 0 0 8px 8px; }
.hm-modal .p-3.rounded-3[style] { background: var(--soft) !important; border: 1px solid var(--line); }

/* Search list, menu choices, badges */
.hm-modal .list-group-item { font-size: 13px; color: var(--text); background: var(--surface); border: 1px solid var(--line); }
.hm-modal .list-group-item-action:hover { background: var(--tint); }
.hm-modal .border.rounded-3 { border-color: var(--line) !important; }
.hm-modal .border.rounded-3.bg-white { background: var(--surface) !important; }
.hm-modal .border.rounded-3.border-primary { background: var(--tint) !important; border: 2px solid var(--brand) !important; }
.hm-modal .badge { padding: 5px 10px; font-size: 12px; border: 1px solid currentColor; border-radius: 999px; }

/* Light colored boxes */
.hm-modal .card { border-radius: 12px; }
.hm-modal .card-header { padding: 12px 20px; border-radius: 11px 11px 0 0; }
.hm-modal .card-body { padding: 20px; background: #fafbff; }
.hm-modal .card-footer { padding: 12px 20px; border-radius: 0 0 11px 11px; }
.hm-modal .row.g-3 { --bs-gutter-x: 16px; --bs-gutter-y: 16px; }
.hm-modal .form-label { margin-bottom: 6px; color: var(--muted); }
.hm-modal .form-control, .hm-modal .form-select { min-height: 40px; padding-left: 12px; }
.hm-modal .row > div:has(> .text-muted.small) > .text-muted,
.hm-modal .row > div:has(> .text-muted.small) > .fw-semibold { background: #f5f3ff; }
[data-bs-theme='dark'] .hm-modal .card-body { background: var(--surface); }
[data-bs-theme='dark'] .hm-modal .row > div:has(> .text-muted.small) > * { background: var(--soft) !important; }

@media (max-width: 576px) {
  .hm-modal .modal-header, .hm-modal .modal-body { padding: 12px; }
  .hm-modal .card-body { padding: 12px; }
}
`

const BookingModalStyles = () => <style>{styles}</style>

export default BookingModalStyles
