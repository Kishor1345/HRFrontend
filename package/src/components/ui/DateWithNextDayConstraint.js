/**
 * @fileoverview DateWithNextDayConstraint component for managing date ranges with constraint validation.
 * Ensures 'to date' is at least one day after 'from date'. Automatically clears invalid 'to date'
 * when 'from date' changes and provides visual validation feedback.
 * @module DateWithNextDayConstraint
 * @author Rovita
 *   @lastmodifiedby Rakshana

 * @date 22/01/2026
 * @version 1.0.0
 */


import React, { useState, useEffect } from "react";
import { TextField } from "@mui/material";
import dayjs from "dayjs";
import DatePickerField from "src/components/ui/Date";

const DateWithNextDayConstraint = ({
  fromDateName,
  toDateName,
  fromDateLabel = "From Date",
  toDateLabel = "To Date",
  formData,
  onFormChange,
  fieldErrors,
  required = false,
  isReadOnly = false,
}) => {
  const [minToDate, setMinToDate] = useState("");

  // Logic to handle date constraints
  useEffect(() => {
    const fromDateVal = formData[fromDateName];

    if (fromDateVal) {
      const fromDateObj = dayjs(fromDateVal);
      if (fromDateObj.isValid()) {
        const nextDay = fromDateObj.add(1, "day").format("YYYY-MM-DD");
        setMinToDate(nextDay);

        // Clear 'To Date' if it becomes invalid compared to new 'From Date'
        const currentToDate = formData[toDateName];
        if (currentToDate && !dayjs(currentToDate).isAfter(fromDateObj, "day")) {
          onFormChange({
            target: { name: toDateName, value: "" },
          });
        }
      }
    } else {
      setMinToDate("");
    }
  }, [formData[fromDateName], fromDateName, toDateName, onFormChange]);

  // Helper for styling read-only state
  const fieldStyle = {
    "& .MuiInputBase-root": {
      backgroundColor: isReadOnly ? "#f5f5f5" : "inherit",
    },
  };

  return (
    <>
      {/* From Date - Will occupy 1 column in the parent grid */}
      <DatePickerField
        type="date"
        label={fromDateLabel}
        name={fromDateName}
        value={formData[fromDateName] || ""}
        onChange={onFormChange}
        InputLabelProps={{ shrink: true }}
        required={required}
        fullWidth
        error={!!fieldErrors?.[fromDateName]}
        helperText={fieldErrors?.[fromDateName]}
        InputProps={{ readOnly: isReadOnly }}
        sx={fieldStyle}
      />

      {/* To Date - Will occupy the next column in the parent grid */}
      <DatePickerField
        type="date"
        label={toDateLabel}
        name={toDateName}
        value={formData[toDateName] || ""}
        onChange={onFormChange}
        InputLabelProps={{ shrink: true }}
        required={required}
        fullWidth
        error={!!fieldErrors?.[toDateName]}
        helperText={fieldErrors?.[toDateName]}
        disabled={!formData[fromDateName]}
        inputProps={{
          min: minToDate,
        }}
        InputProps={{ readOnly: isReadOnly }}
        sx={fieldStyle}
      />
    </>
  );
};

export default DateWithNextDayConstraint;