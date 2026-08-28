"use client";

import React, { useState } from "react";
import { Modal } from "./ui/Modal";
import { Input } from "./ui/Input";
import { Button } from "./ui/Button";
import { ingestEvent } from "@/lib/api";
import { eventIngestionSchema, EventIngestionFormValues } from "@/lib/schemas";
import { useQueryClient } from "@tanstack/react-query";
import { MdSend, MdDataObject, MdAutoFixHigh } from "react-icons/md";
import { IoCheckmarkCircle, IoAlertCircle } from "react-icons/io5";
import toast from "react-hot-toast";

interface IngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SAMPLE_TEMPLATES = [
  {
    name: "User Login",
    user_id: "usr_alex_9281",
    event_type: "user_login",
    payload: { method: "oauth_google", ip: "192.168.1.10", browser: "Chrome" },
  },
  {
    name: "Product Purchase",
    user_id: "usr_sarah_1044",
    event_type: "purchase",
    payload: { plan: "Pro Annual", amount: 299.00, currency: "USD", transaction_id: "txn_848201" },
  },
  {
    name: "Page View",
    user_id: "usr_david_5592",
    event_type: "page_view",
    payload: { path: "/pricing", referrer: "google.com", device: "Mobile Safari" },
  },
  {
    name: "Button Click",
    user_id: "usr_elena_3301",
    event_type: "item_click",
    payload: { button_id: "btn_upgrade_now", screen: "dashboard_sidebar" },
  },
];

export function IngestionModal({ isOpen, onClose }: IngestionModalProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<EventIngestionFormValues>({
    id: "",
    user_id: "usr_evaluator_01",
    event_type: "user_login",
    payloadString: JSON.stringify({ method: "oauth_github", status: "success" }, null, 2),
    timestamp: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const applyTemplate = (template: typeof SAMPLE_TEMPLATES[0]) => {
    setFormData({
      id: "",
      user_id: template.user_id,
      event_type: template.event_type,
      payloadString: JSON.stringify(template.payload, null, 2),
      timestamp: "",
    });
    setErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);

    // Validate with Zod
    const validationResult = eventIngestionSchema.safeParse(formData);
    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      validationResult.error.issues.forEach((issue) => {
        const path = issue.path[0] as string;
        if (path) fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      let parsedPayload = {};
      if (formData.payloadString.trim()) {
        parsedPayload = JSON.parse(formData.payloadString);
      }

      await ingestEvent({
        id: formData.id || undefined,
        user_id: formData.user_id,
        event_type: formData.event_type,
        payload: parsedPayload,
        timestamp: formData.timestamp || undefined,
      });

      setSubmitSuccess(true);
      toast.success("Event successfully ingested!");
      queryClient.invalidateQueries({ queryKey: ["events"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });

      setTimeout(() => {
        setSubmitSuccess(false);
        onClose();
      }, 1000);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to ingest event.");
      toast.error(err.message || "Failed to ingest event.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ingest Activity Event (POST /api/events)"
      description="Send a single user activity log payload to the ingestion API."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Template Quick Picks */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 flex items-center gap-1">
            <MdAutoFixHigh className="w-3.5 h-3.5 text-cyan-400" />
            <span>Load Preset Template:</span>
          </label>
          <div className="flex items-center gap-1.5 flex-wrap">
            {SAMPLE_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.name}
                type="button"
                onClick={() => applyTemplate(tmpl)}
                className="text-xs bg-slate-800/80 hover:bg-slate-750 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-md transition-colors"
              >
                {tmpl.name}
              </button>
            ))}
          </div>
        </div>

        {/* User ID & Event Type Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">
              User ID <span className="text-rose-400">*</span>
            </label>
            <Input
              value={formData.user_id}
              onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
              placeholder="e.g. usr_10293"
            />
            {errors.user_id && <p className="text-[11px] text-rose-400">{errors.user_id}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">
              Event Type <span className="text-rose-400">*</span>
            </label>
            <Input
              value={formData.event_type}
              onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
              placeholder="e.g. user_login"
            />
            {errors.event_type && <p className="text-[11px] text-rose-400">{errors.event_type}</p>}
          </div>
        </div>

        {/* Optional Custom UUID & Timestamp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-400">
              Custom UUID <span className="text-[10px] text-slate-500">(Optional)</span>
            </label>
            <Input
              value={formData.id || ""}
              onChange={(e) => setFormData({ ...formData, id: e.target.value })}
              placeholder="Auto-generated if empty"
              className="text-xs font-mono"
            />
            {errors.id && <p className="text-[11px] text-rose-400">{errors.id}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-400">
              Custom Timestamp (ISO) <span className="text-[10px] text-slate-500">(Optional)</span>
            </label>
            <Input
              value={formData.timestamp || ""}
              onChange={(e) => setFormData({ ...formData, timestamp: e.target.value })}
              placeholder="Defaults to now (UTC)"
              className="text-xs font-mono"
            />
            {errors.timestamp && <p className="text-[11px] text-rose-400">{errors.timestamp}</p>}
          </div>
        </div>

        {/* JSON Payload Textarea */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1">
              <MdDataObject className="w-3.5 h-3.5 text-cyan-400" />
              <span>Event Payload (JSON Object)</span>
            </label>
          </div>
          <textarea
            rows={4}
            value={formData.payloadString}
            onChange={(e) => setFormData({ ...formData, payloadString: e.target.value })}
            placeholder='{\n  "key": "value"\n}'
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-cyan-300 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.payloadString && (
            <p className="text-[11px] text-rose-400">{errors.payloadString}</p>
          )}
        </div>

        {/* Status Alerts */}
        {submitSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs">
            <IoCheckmarkCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Event successfully ingested and broadcast to WebSocket!</span>
          </div>
        )}

        {submitError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
            <IoAlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="default" size="sm" disabled={isSubmitting}>
            <MdSend className="w-4 h-4" />
            <span>{isSubmitting ? "Ingesting..." : "Send Event"}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
