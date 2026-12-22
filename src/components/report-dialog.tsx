"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Flag } from "lucide-react";
import { post } from "@/lib/api";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const REASONS = [
  { value: "inappropriate", label: "Inappropriate or offensive content" },
  { value: "copyright", label: "Copyright or rights violation" },
  { value: "other", label: "Something else" },
] as const;

/** "Report this content" dialog, open to guests and signed-in users alike
 *  (App Review 1.2: every UGC app needs a report mechanism that is not
 *  gated behind registration). Files against /api/reports. */
export function ReportDialog({
  kind,
  targetId,
  label,
  open,
  onOpenChange,
}: {
  kind: "magazine" | "edition";
  targetId: string;
  label: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: session } = useSession();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      const r = await post<{ id: string; duplicate: boolean }>("/api/reports", { kind, targetId, reason, note });
      toast.success(
        r.duplicate
          ? "We already have an open report about this — thank you."
          : "Thank you. Our team will review this and take action if needed."
      );
      onOpenChange(false);
      setReason("");
      setNote("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!busy) onOpenChange(v); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4.5 w-4.5 text-primary" /> Report {label}
          </DialogTitle>
          <DialogDescription>
            Tell us what is wrong with this {kind}. Reports go straight to the moderation team
            {session?.user ? "" : " — no account needed"}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="w-full bg-white"><SelectValue placeholder="Choose a reason…" /></SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-note">Details (optional)</Label>
            <Textarea
              id="report-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Anything that helps us understand the problem."
              className="bg-white"
            />
            <p className="text-right text-xs text-black/40">{note.length}/500</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={!reason || busy}>
            {busy ? "Sending…" : "Send report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
