import { eventIngestionSchema } from "@/lib/schemas";

describe("eventIngestionSchema Zod Validation", () => {
  it("validates a correct event payload", () => {
    const validData = {
      user_id: "usr_john_doe",
      event_type: "purchase",
      payloadString: '{"amount": 100, "item": "Pro"}',
    };
    const result = eventIngestionSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("fails when user_id is missing or empty whitespace", () => {
    const invalidData = {
      user_id: "   ",
      event_type: "purchase",
      payloadString: "{}",
    };
    const result = eventIngestionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("fails when payloadString is not valid JSON", () => {
    const invalidData = {
      user_id: "usr_123",
      event_type: "page_view",
      payloadString: "not valid json {",
    };
    const result = eventIngestionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("fails when custom ID is not a valid UUID", () => {
    const invalidData = {
      id: "invalid-uuid-format",
      user_id: "usr_123",
      event_type: "page_view",
      payloadString: "{}",
    };
    const result = eventIngestionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});
