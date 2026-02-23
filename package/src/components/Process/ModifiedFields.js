/**
 * @fileoverview Modification Tracking Utility
 * @module ModifiedFields
 * 
 * This module provides a centralized system for tracking changes in form data by heighlighting the input fields.
 * It consists of a custom hook for state comparison and a set of UI wrappers 
 * that provide immediate visual feedback (color highlights and border changes) 
 * when a field's value differs from its original state.
 * 
 * @version 1.0.0
 * @author Rakshana
 */

import React, { useMemo } from "react";
import { 
  TextField, 
  Box, 
  Checkbox, 
  FormControlLabel, 
  Typography 
} from "@mui/material";

/**
 * Visual configuration for modified states.
 * MODIFIED_COLOR: A specific red used to indicate unsaved changes.
 * DEFAULT_BORDER: The standard grey border color.
 * DEFAULT_HOVER: The standard blue primary color for interaction.
 */
const MODIFIED_COLOR = "#f50b0bff"; 
const DEFAULT_BORDER = "#D1D5DB";
const DEFAULT_HOVER = "#1976d2";

/**
 * Generates an object of Material-UI 'sx' style overrides based on modification status.
 * It targets the notched outline of the input, the label, and focus states.
 * 
 * @param {boolean} isModified - Indicates if the specific field has been changed.
 * @returns {object} Material-UI styling object for the SX prop.
 */
export const getModifiedStyles = (isModified) => ({
  width: "100%", 
  "& .MuiOutlinedInput-root": {
    borderRadius: "8px",
    height: "52px",
    width: "100%", 
    "& .MuiOutlinedInput-notchedOutline": {
      borderColor: isModified ? `${MODIFIED_COLOR} !important` : DEFAULT_BORDER,
      borderWidth: isModified ? "2px !important" : "1px",
    },
    "&:hover .MuiOutlinedInput-notchedOutline": {
      borderColor: isModified ? `${MODIFIED_COLOR} !important` : DEFAULT_HOVER,
      borderWidth: isModified ? "2px !important" : "1px",
    },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: isModified ? `${MODIFIED_COLOR} !important` : DEFAULT_HOVER,
      borderWidth: isModified ? "2px !important" : "1px",
    },
  },
  "& .MuiInputLabel-root": {
    color: isModified ? `${MODIFIED_COLOR} !important` : "#6b7280",
    fontWeight: isModified ? "600" : "400",
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: isModified ? `${MODIFIED_COLOR} !important` : DEFAULT_HOVER,
  },
});

/**
 * Sanitizes and normalizes values for consistent comparison.
 * Prevents false positives in modification tracking by converting nulls, 
 * booleans, and numbers into a standard string format.
 * 
 * @param {any} val - The raw value to be normalized.
 * @returns {string} The normalized string representation.
 */
const normalizeValue = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return val.toString();
  return String(val).trim();
};

/**
 * Custom hook to calculate which fields in a data object have been modified 
 * compared to an initial baseline.
 * 
 * @param {object} initialData - The original data state (e.g., data from the API).
 * @param {object} currentData - The current live state of the form.
 * @returns {object} An object containing:
 *  - modifiedFields: A map where keys represent field names and values are 'true' if changed.
 *  - isModified: A boolean indicating if any changes exist across the entire object.
 *  - count: The total number of changed fields.
 */
export const useModificationTracker = (initialData, currentData) => {
  const modifiedFields = useMemo(() => {
    if (!initialData || Object.keys(initialData).length === 0) {
      return {};
    }
    if (!currentData) {
      return {};
    }

    const changes = {};
    Object.keys(currentData).forEach((key) => {
      const initialVal = normalizeValue(initialData?.[key]);
      const currentVal = normalizeValue(currentData?.[key]);

      if (initialVal !== currentVal) {
        changes[key] = true;
      }
    });

    return changes;
  }, [initialData, currentData]);

  return {
    modifiedFields, 
    isModified: Object.keys(modifiedFields).length > 0,
    count: Object.keys(modifiedFields).length
  };
};

/* -------------------------------------------------------------------------- */
/*                                UI WRAPPERS                                 */
/* -------------------------------------------------------------------------- */

/**
 * A standard TextField component that automatically applies modification styling.
 * 
 * @param {string} name - The key name used to look up modification status.
 * @param {object} modifiedFields - The modification map returned by useModificationTracker.
 * @param {object} sx - Optional style overrides.
 */
export const TrackedTextField = ({ name, modifiedFields = {}, sx, ...props }) => {
  const isModified = modifiedFields[name]; 
  return (
    <TextField
      name={name}
      fullWidth 
      {...props}
      sx={{ 
        width: "100%", 
        ...sx, 
        ...getModifiedStyles(isModified) 
      }}
    />
  );
};

/**
 * A wrapper for Dropdown or Select components that highlights the field if its value has changed.
 * 
 * @param {React.Component} Component - The custom dropdown component to be wrapped.
 * @param {string} name - The key name used to look up modification status.
 * @param {object} modifiedFields - The modification map returned by useModificationTracker.
 */
export const TrackedDropdown = ({ Component, name, modifiedFields = {}, sx, ...props }) => {
  const isModified = modifiedFields[name];
  const styles = getModifiedStyles(isModified);

  if (Component) {
    return (
      <Component
        name={name}
        fullWidth
        {...props}
        sx={{ width: "100%", ...sx, ...styles }}
        borderColor={isModified ? MODIFIED_COLOR : DEFAULT_BORDER}
      />
    );
  }
  return <TextField select fullWidth name={name} {...props} sx={{ width: "100%", ...sx, ...styles }} />;
};

/**
 * A specialized wrapper for DatePicker components that applies modification highlights.
 * 
 * @param {React.Component} Component - The custom DatePicker component to be wrapped.
 * @param {string} name - The key name used to look up modification status.
 * @param {object} modifiedFields - The modification map returned by useModificationTracker.
 */
export const TrackedDatePicker = ({ Component, name, modifiedFields = {}, sx, ...props }) => {
  const isModified = modifiedFields[name];
  const styles = getModifiedStyles(isModified);

  if (Component) {
    return <Component name={name} fullWidth {...props} sx={{ width: "100%", ...sx, ...styles }} />;
  }
  return <TextField type="date" fullWidth name={name} {...props} sx={{ width: "100%", ...sx, ...styles }} />;
};

/**
 * A checkbox wrapper that highlights the label and applies a dashed border to the container
 * if the checkbox value has been toggled from its original state.
 * 
 * @param {string} name - The key name used to look up modification status.
 * @param {string} label - The text label for the checkbox.
 * @param {boolean} checked - Current checked state.
 * @param {function} onChange - Change event handler.
 */
export const TrackedCheckbox = ({ name, label, checked, onChange, modifiedFields = {}, ...props }) => {
  const isModified = modifiedFields[name];
  return (
    <Box 
     sx={{
    height: "52px", // Matches standard input height for grid alignment
    display: "flex",
    alignItems: "center",
    width: "100%",
    border: isModified ? `1px dashed ${MODIFIED_COLOR}` : "1px solid transparent",
    borderRadius: 1,
    px: 1.5,
  }}
    >
      <FormControlLabel
        control={
          <Checkbox
            checked={!!checked}
            onChange={(e) => onChange(e.target.checked)}
            sx={{
              color: isModified ? MODIFIED_COLOR : undefined,
              '&.Mui-checked': { color: isModified ? MODIFIED_COLOR : undefined },
            }}
            {...props}
          />
        }
        label={
          <Typography sx={{ color: isModified ? MODIFIED_COLOR : 'inherit', fontWeight: isModified ? 700 : 400 }}>
            {label} {isModified && <span style={{fontSize: '0.7em', marginLeft: 4}}>(Modified)</span>}
          </Typography>
        }
      />
    </Box>
  );
};