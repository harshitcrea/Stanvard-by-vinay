import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { money } from '@/lib/api';
import { CheckCircle2, XCircle, User2, Receipt, Wallet } from 'lucide-react';

/**
 * ApprovalReviewDialog — shows full approval details and lets an owner
 * approve or reject. Used from Dashboard panel and Approvals page.
 * Props:
 *   open, onOpenChange, approval, onApprove(remark), onReject(remark), canReview
 */
export function ApprovalReviewDialog({ open, onOpenChange, approval, onApprove, onReject, canReview = true }) {
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState(null);
  if (!approval) return null;
  const doApprove = async () => {
    setBusy('approve');
    try { await onApprove?.(remark.trim()); } finally { setBusy(null); }
  };
  const doReject = async () => {
    if (!remark.trim()) { alert('Please add a rejection remark.'); return; }
    setBusy('reject');
    try { await onReject?.(remark.trim()); } finally { setBusy(null); }
  };
  const dt = approval.requested_at ? new Date(approval.requested_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Discount Approval Request
            {approval.status === 'pending' && <Badge className="bg-amber-100 text-amber-800 border border-amber-200">Pending</Badge>}
            {approval.status === 'approved' && <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200">Approved</Badge>}
            {approval.status === 'rejected' && <Badge className="bg-red-100 text-red-800 border border-red-200">Rejected</Badge>}
          </DialogTitle>
          <DialogDescription>Raised {dt} by {approval.requested_by_name} ({approval.requested_by_role})</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Student summary */}
          <div className="rounded-md border border-border p-3 bg-muted/30">
            <div className="flex items-center gap-2 mb-2 text-sm font-semibold">
              <User2 className="h-4 w-4" /> {approval.student_name}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <Field label="Admission #" value={approval.admission_number || '—'} />
              <Field label="Class" value={approval.class_name ? `${approval.class_name}${approval.section ? ' ' + approval.section : ''}` : '—'} />
              <Field label="Payment Mode" value={String(approval.payment_mode || '').replace('_',' ')} />
            </div>
          </div>

          {/* Fee items */}
          <div className="rounded-md border border-border">
            <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Receipt className="h-3.5 w-3.5" /> Fee Items
            </div>
            <div className="divide-y divide-border">
              {(approval.items || []).map((it, idx) => (
                <div key={idx} className="flex items-center justify-between px-3 py-2 text-sm">
                  <div>
                    <div>{it.fee_head_name}</div>
                    {it.period && <div className="text-xs text-muted-foreground">{it.period}</div>}
                  </div>
                  <div className="tabular-nums">{money(it.amount)}</div>
                </div>
              ))}
              <div className="flex items-center justify-between px-3 py-2 text-sm bg-muted/30">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums">{money(approval.subtotal)}</span>
              </div>
              {Number(approval.late_fee) > 0 && (
                <div className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Late fee</span>
                  <span className="tabular-nums">+{money(approval.late_fee)}</span>
                </div>
              )}
              <div className="flex items-center justify-between px-3 py-2 text-sm bg-amber-50">
                <span className="font-semibold text-amber-800">Discount requested</span>
                <span className="tabular-nums font-semibold text-amber-800">-{money(approval.discount)}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 text-sm bg-[hsl(var(--primary))]/5 font-semibold">
                <span className="flex items-center gap-1"><Wallet className="h-4 w-4" /> Net Payable</span>
                <span className="tabular-nums">{money(approval.total)}</span>
              </div>
            </div>
          </div>

          {/* Discount reason */}
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Reason for Discount</div>
            <div className="rounded-md border border-border bg-white p-3 text-sm whitespace-pre-wrap">{approval.discount_reason || '—'}</div>
          </div>

          {approval.remarks && (
            <div>
              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Collection Remark</div>
              <div className="rounded-md border border-border bg-white p-3 text-sm whitespace-pre-wrap">{approval.remarks}</div>
            </div>
          )}

          {approval.status !== 'pending' && (
            <div className="rounded-md border border-border p-3 text-sm">
              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Reviewed by</div>
              <div className="font-medium">{approval.reviewed_by_name || '—'}</div>
              {approval.review_remark && <div className="text-xs text-muted-foreground mt-1">{approval.review_remark}</div>}
              {approval.receipt_number && (
                <div className="text-xs mt-2">
                  <span className="text-muted-foreground">Receipt: </span>
                  <span className="font-mono font-medium">{approval.receipt_number}</span>
                </div>
              )}
            </div>
          )}

          {canReview && approval.status === 'pending' && (
            <div className="grid gap-1.5">
              <Label className="text-xs">Owner Remark (required to Reject, optional for Approve)</Label>
              <Textarea rows={2} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Add a short remark…" />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
          {canReview && approval.status === 'pending' && (
            <>
              <Button variant="destructive" onClick={doReject} disabled={!!busy} data-testid="approval-reject-btn">
                <XCircle className="h-4 w-4 mr-1.5" /> {busy === 'reject' ? 'Rejecting…' : 'Reject'}
              </Button>
              <Button onClick={doApprove} disabled={!!busy} className="bg-emerald-600 hover:bg-emerald-700" data-testid="approval-approve-btn">
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> {busy === 'approve' ? 'Approving…' : 'Approve & Generate Receipt'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm font-medium truncate">{value}</div>
    </div>
  );
}
