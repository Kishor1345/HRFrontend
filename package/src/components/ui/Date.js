/**
 * ---------------------------------------------------------------------------
 * @file            DatePickerField.jsx
 * @fileDescription A reusable and customizable Material UI Date Picker component.
 * @purpose         Provides a consistent date selection UI with DD/MM/YYYY formatting
 *                  and an optional cancel (clear) icon. Designed to be easily integrated
 *                  into forms using controlled inputs.
 *
 * @author          Susmitha
 * @date            07-Nov-2025
 * @version         1.2.0
 * ---------------------------------------------------------------------------
 */

import React from "react";

// MUI Core Components
import { IconButton, InputAdornment, TextField } from "@mui/material";

// MUI X Date Picker Utilities
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

// MUI Icon for Cancel (Clear) button
import ClearIcon from "@mui/icons-material/Cancel";

// Lightweight date library for formatting and manipulation
import dayjs from "dayjs";

/**
 * A reusable, styled Material UI Date Picker component.
 *
 * @component
 * @param {string} label - Label text displayed above the date input.
 * @param {string} name - The field name used for form control.
 * @param {string} value - The current date value (in ISO format, e.g. "2025-11-07").
 * @param {function} onChange - Callback fired when the value changes. Should accept a synthetic event `{ target: { name, value } }`.
 * @param {string} [format="DD/MM/YYYY"] - The date display format in the UI.
 * @param {string} [minDate] - The earliest selectable date (ISO string).
 * @param {string} [maxDate] - The latest selectable date (ISO string).
 * @param {boolean} [disabled=false] - Disables the date picker if true.
 * @param {boolean} [required=false] - Marks the field as required.
 * @param {boolean} [error=false] - Shows error state if true.
 * @param {string} [helperText] - Helper text to display below the field (useful for error messages).
 * @param {boolean} [fullWidth=true] - Whether the TextField should take full width.
 * @param {"small"|"medium"} [size="medium"] - Defines the size of the TextField.
 * @param {object} [sx={}] - Additional custom styles for the TextField.
 * @param {boolean} [showClear=true] - Whether to show the cancel (clear) icon.
 * @returns {JSX.Element} The rendered DatePickerField component.
 */
const DatePickerField = ({
  label = "Select Date",
  name,
  value,
  onChange,
  format = "DD/MM/YYYY",
  minDate,
  maxDate,
  disabled = false,
  required = false,
  error = false,
  helperText = "",
  fullWidth = true,
  size = "medium",
  sx = {},
  showClear = true, // Optional prop to toggle the cancel icon
}) => {
  /**
   * Clears the current date selection by emitting an empty value.
   * This simulates a synthetic event for form compatibility.
   */
  const handleClear = () => {
    onChange({ target: { name, value: "" } });
  };

  return (
    // Provides date management context for MUI Date Picker using Day.js
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        // Label displayed above the input
        label={label}
        // Converts the stored ISO value (e.g. "2025-11-07") into a Day.js object
        value={value ? dayjs(value) : null}
        // Handles date selection changes
        // Emits value in ISO format (YYYY-MM-DD) for consistency in form state
        onChange={(newValue) =>
          onChange({
            target: {
              name,
              value: newValue ? newValue.format("YYYY-MM-DD") : "",
            },
          })
        }
        // Display format shown to users in the input field
        format={format}
        // Disable input when true
        disabled={disabled}
        // Minimum and maximum selectable dates
        minDate={minDate ? dayjs(minDate) : undefined}
        maxDate={maxDate ? dayjs(maxDate) : undefined}
        // Customize internal MUI TextField
        slotProps={{
          textField: {
            required,
            fullWidth,
            size,
            error, // Pass error prop to TextField
            helperText, // Pass helperText prop to TextField
            // Add a clear icon if enabled and a date is selected
            InputProps:
              showClear && value
                ? {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={handleClear}
                          edge="end"
                          size="small"
                        >
                          <ClearIcon sx={{ fontSize: 20, color: "#9ca3af" }} />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }
                : undefined,
            // Custom styling for border, height, and focus/hover states
            sx: {
              "& .MuiOutlinedInput-root": {
                borderRadius: "8px",
                height: size === "small" ? "44px" : "52px",
                transition: "border-color 0.2s ease",

                // Error state styling - RED border when error is true
                ...(error && {
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#FA896B !important",
                    borderWidth: "2px",
                  },
                }),

                // 🔹 Blue border when hovered (only if no error)
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: error ? "#FA896B" : "#1976d2",
                },

                // 🔹 Blue border when focused (only if no error)
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: error ? "#FA896B" : "#1976d2",
                  borderWidth: error ? "2px" : "2px",
                },
              },
              "& .MuiInputLabel-root": {
                color: error ? "#FA896B" : "#6b7280",
              },
              "& .MuiFormHelperText-root": {
                color: error ? "#FA896B" : undefined,
              },
              ...sx, // Allow parent to override or extend styling
            },
          },
        }}
      />
    </LocalizationProvider>
  );
};

export default DatePickerField;
