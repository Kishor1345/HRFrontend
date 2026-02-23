/**
 * @fileoverview DropdownWithCheckboxes component built using MUI Select.
 *
 * Features:
 * Multi-select dropdown with checkboxes, built using MUI Select.
 * Supports search, clear selection, responsive menu, and error/helper text handling.
 * Designed for large option lists with better UX and accessibility.
 *
 * @module src/components/ui/DropdownWithCheckboxes
 * @date 12/09/2025
 * @since 1.0.0
 */

import React, { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  OutlinedInput,
  TextField,
  ListSubheader,
  FormHelperText,
  IconButton,
} from "@mui/material";
import ClearIcon from "@mui/icons-material/Clear";

/**
 * DropdownWithCheckboxes component
 *
 * A reusable multi-select dropdown with checkboxes and optional search.
 *
 * @param {Object} props
 * @param {string} props.label - Label displayed for the dropdown
 * @param {Array<{label: string|number, value: any}>} props.options - Options list
 * @param {Array} props.value - Currently selected values
 * @param {Function} props.onChange - Callback fired when selection changes
 * @param {boolean} [props.showSearch=true] - Enables search inside dropdown
 * @param {boolean} [props.disabled=false] - Disables the dropdown
 * @param {string} [props.error] - Error message
 * @param {string} [props.helperText] - Helper text shown below dropdown
 * @param {Object} [props.sx] - Custom MUI styles
 *
 * @returns {JSX.Element}
 */
const DropdownWithCheckboxes = ({
  label,
  options = [],
  value = [],
  onChange,
  showSearch = true,
  disabled = false,
  error = "",
  helperText = "",
  sx = {},
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const searchInputRef = useRef(null);

  /**
   * Normalizes options to ensure label and value safety
   */
  const safeOptions = options.map((option) => ({
    ...option,
    label:
      typeof option.label === "string"
        ? option.label
        : String(option.label || option.value || ""),
    value: option.value !== undefined ? option.value : option.label,
  }));

  /**
   * Filters options based on search term
   */
  const filteredOptions = safeOptions.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  /**
   * Auto-focus search input when dropdown opens
   */
  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchTerm]);

  /**
   * Handles dropdown value change
   *
   * @param {Object} event - MUI Select change event
   */
  const handleChange = (event) => {
    const newValue = event.target.value;

    // Clear all selections
    if (newValue[newValue.length - 1] === "all") {
      onChange([]);
      return;
    }

    onChange(typeof newValue === "string" ? newValue.split(",") : newValue);
  };

  /**
   * Clears all selected values
   *
   * @param {Event} e
   */
  const handleClear = (e) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <FormControl fullWidth error={!!error} disabled={disabled} sx={sx}>
      <InputLabel>{label}</InputLabel>

      <Select
        multiple
        value={value}
        onChange={handleChange}
        onOpen={() => setSearchTerm("")}
        onClose={() => setSearchTerm("")}
        input={
          <OutlinedInput
            label={label}
            endAdornment={
              value.length > 0 && !disabled && (
                <IconButton
                  aria-label="clear selection"
                  onClick={handleClear}
                  edge="end"
                  size="small"
                  sx={{ mr: 1 }}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              )
            }
          />
        }
        renderValue={(selected) =>
          selected.length === 0 ? (
            <em>Placeholder (Select options)</em>
          ) : (
            selected.join(", ")
          )
        }
        MenuProps={{
          disableAutoFocusItem: true,
          anchorOrigin: { vertical: "bottom", horizontal: "left" },
          transformOrigin: { vertical: "top", horizontal: "left" },
          getContentAnchorEl: null,
          PaperProps: {
            sx: {
              maxHeight: { xs: 250, sm: 300 },
              minWidth: { xs: "100%", sm: 300 },
              width: { xs: "100%", sm: 400 },
              maxWidth: "calc(100vw - 32px)",
              mt: { xs: 5, sm: 5.5 },
              overflowX: "hidden",
            },
          },
        }}
      >
        {showSearch && (
          <ListSubheader
            sx={{
              lineHeight: 1,
              backgroundColor: "background.paper",
              borderBottom: 1,
              borderColor: "divider",
              p: { xs: 0.75, sm: 1 },
            }}
          >
            <TextField
              inputRef={searchInputRef}
              placeholder="Search options..."
              size="small"
              fullWidth
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              autoFocus
            />
          </ListSubheader>
        )}

        {filteredOptions.length > 0 ? (
          filteredOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              <Checkbox checked={value.indexOf(option.value) > -1} />
              <ListItemText
                primary={option.label}
                primaryTypographyProps={{
                  style: {
                    wordWrap: "break-word",
                    whiteSpace: "normal",
                    paddingTop: "1px",
                  },
                }}
              />
            </MenuItem>
          ))
        ) : (
          <MenuItem disabled>No options found</MenuItem>
        )}
      </Select>

      {(error || helperText) && (
        <FormHelperText error={!!error}>
          {error || helperText}
        </FormHelperText>
      )}
    </FormControl>
  );
};

/**
 * PropTypes for DropdownWithCheckboxes
 */
DropdownWithCheckboxes.propTypes = {
  label: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      value: PropTypes.any.isRequired,
    })
  ).isRequired,
  value: PropTypes.array,
  onChange: PropTypes.func.isRequired,
  showSearch: PropTypes.bool,
  disabled: PropTypes.bool,
  error: PropTypes.string,
  helperText: PropTypes.string,
  sx: PropTypes.object,
};

export default DropdownWithCheckboxes;
