import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { EventCard } from "@/components/EventCard";
import { EventItem } from "@/types/event";

const mockEvent: EventItem = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  user_id: "usr_alex_8471",
  event_type: "page_view",
  payload: { path: "/pricing", browser: "Chrome" },
  timestamp: "2026-08-28T12:00:00.000Z",
};

describe("EventCard Component", () => {
  it("renders event details properly", () => {
    render(<EventCard event={mockEvent} />);

    expect(screen.getByText("page_view")).toBeInTheDocument();
    expect(screen.getByText("usr_alex_8471")).toBeInTheDocument();
  });

  it("expands JSON payload viewer on click", () => {
    render(<EventCard event={mockEvent} />);

    // Click on event card to expand
    fireEvent.click(screen.getByText("page_view"));

    expect(screen.getByText(/Event UUID:/)).toBeInTheDocument();
    expect(screen.getByText(mockEvent.id)).toBeInTheDocument();
    expect(screen.getByText(/Copy JSON/)).toBeInTheDocument();
  });
});
