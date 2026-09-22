"use client";

import { useState } from "react";

export function StarRating({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (stars: number) => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? value;

  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rate this response">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          disabled={disabled}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onChange(star)}
          className="text-2xl leading-none transition disabled:cursor-not-allowed"
        >
          <span className={star <= display ? "text-accent" : "text-gray-300"}>
            {star <= display ? "★" : "☆"}
          </span>
        </button>
      ))}
    </div>
  );
}
