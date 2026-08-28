import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { FiltersBar } from "@/components/FiltersBar";

describe("FiltersBar Component", () => {
  it("renders search input and event type pills", () => {
    const handleFilterChange = jest.fn();
    const handleResetFilters = jest.fn();

    render(
      <FiltersBar
        filters={{ page: 1, limit: 20 }}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
      />
    );

    expect(screen.getByPlaceholderText(/Search payload JSON/)).toBeInTheDocument();
    expect(screen.getByText("All Events")).toBeInTheDocument();
    expect(screen.getByText("Page Views")).toBeInTheDocument();
    expect(screen.getByText("Logins")).toBeInTheDocument();
  });

  it("calls onFilterChange when an event type pill is clicked", () => {
    const handleFilterChange = jest.fn();
    const handleResetFilters = jest.fn();

    render(
      <FiltersBar
        filters={{ page: 1, limit: 20 }}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
      />
    );

    fireEvent.click(screen.getByText("Purchases"));
    expect(handleFilterChange).toHaveBeenCalledWith({ event_type: "purchase", page: 1 });
  });
});
