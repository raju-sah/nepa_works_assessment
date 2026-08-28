import { z } from "zod";

export const eventIngestionSchema = z.object({
  id: z
    .string()
    .uuid({ message: "ID must be a valid UUIDv4 if provided" })
    .optional()
    .or(z.literal("")),
  user_id: z
    .string()
    .min(1, { message: "User ID is required" })
    .max(100, { message: "User ID cannot exceed 100 characters" })
    .refine((val) => val.trim().length > 0, {
      message: "User ID cannot be empty whitespace",
    }),
  event_type: z
    .string()
    .min(1, { message: "Event Type is required" })
    .max(100, { message: "Event Type cannot exceed 100 characters" })
    .refine((val) => val.trim().length > 0, {
      message: "Event Type cannot be empty whitespace",
    }),
  payloadString: z
    .string()
    .refine(
      (val) => {
        if (!val.trim()) return true;
        try {
          const parsed = JSON.parse(val);
          return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
        } catch {
          return false;
        }
      },
      { message: "Payload must be a valid JSON object (e.g. {\"key\": \"value\"})" }
    ),
  timestamp: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        return !isNaN(Date.parse(val));
      },
      { message: "Timestamp must be a valid ISO 8601 date string" }
    ),
});

export type EventIngestionFormValues = z.infer<typeof eventIngestionSchema>;
