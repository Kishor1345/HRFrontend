// src/components/ui/Checkboxes.js
/**
 * @fileoverview Compact, reusable Checkbox component using Material UI.
 * Supports numeric values (1,0) for checked state.
 *
 * @module src/components/ui/Checkboxes
 * @version 2.2.0
 */

import React from "react";
import PropTypes from "prop-types";
import {
  Checkbox as MuiCheckbox,
  FormControlLabel,
  Typography,
  Box,
  alpha,
} from "@mui/material";

/**
 * Common reusable Checkbox component with numeric value support.
 *
 * @param {Object} props - Component props.
 * @param {string} [props.label] - Label text displayed next to the checkbox.
 * @param {number|boolean} [props.checked=0] - Whether the checkbox is currently selected (1 for checked, 0 for unchecked).
 * @param {boolean} [props.indeterminate=false] - Displays a partial check.
 * @param {function} props.onChange - Callback function triggered on toggle.
 * @param {boolean} [props.disabled=false] - Whether the checkbox is disabled.
 * @param {string} [props.name] - Optional name (useful for form handlers).
 * @param {string} [props.color="#2563EB"] - Custom color for the checked state.
 * @param {React.CSSProperties} [props.containerStyle] - Optional inline style for the container box.
 * @returns {JSX.Element} Styled reusable MUI Checkbox component.
 */
const CommonCheckbox = ({
  label = "",
  checked = 0, // Default to 0 (unchecked)
  indeterminate = false,
  onChange,
  disabled = false,
  name = "",
  color = "#2563EB",
  containerStyle = {},
}) => {
  // Convert numeric value to boolean for MUI Checkbox
  const isChecked = checked === 1 || checked === true;

  const handleChange = (event) => {
    if (onChange) {
      // Convert boolean to numeric: true -> 1, false -> 0
      const numericValue = event.target.checked ? 1 : 0;

      // Call onChange with numeric value
      onChange(numericValue);
    }
  };

  return (
    <Box
      sx={{
        p: 1.6,
        display: "flex",
        alignItems: "center",
        transition: "all 0.2s ease",
        ...containerStyle,
      }}
    >
      <FormControlLabel
        control={
          <MuiCheckbox
            name={name}
            checked={isChecked}
            indeterminate={indeterminate}
            onChange={handleChange}
            disabled={disabled}
            sx={{
              color: alpha(color, 0.6),
              p: 0.3,
              "&.Mui-checked": {
                color: color,
              },
              "&.Mui-disabled": {
                color: alpha("#94A3B8", 0.5),
              },
              "& .MuiSvgIcon-root": {
                fontSize: 30,
              },
            }}
          />
        }
        label={
          label ? (
            <Typography
              sx={{
                fontSize: "0.9rem",
                fontWeight: 600,
                color: disabled ? alpha("#64748B", 0.7) : "#0f172a",
              }}
            >
              {label}
            </Typography>
          ) : null
        }
      />
    </Box>
  );
};

CommonCheckbox.propTypes = {
  label: PropTypes.string,
  checked: PropTypes.oneOfType([PropTypes.number, PropTypes.bool]),
  indeterminate: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  name: PropTypes.string,
  color: PropTypes.string,
  containerStyle: PropTypes.object,
};

export default CommonCheckbox;
