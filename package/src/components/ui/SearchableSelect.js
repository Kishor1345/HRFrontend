/**
 * @fileoverview Searchable Select Dropdown Component
 * @module SearchableSelect
 *
 * @description
 * A custom reusable select dropdown with:
 * - Searchable filtering inside dropdown
 * - Clear button support
 * - Error highlighting and helper text
 * - Fully controlled value and search state from parent
 *
 * This component improves UX when handling large dropdown lists like
 * role selection, department selection, employee listing, etc.
 *
 * @features
 * ✔ Search box inside dropdown menu
 * ✔ Auto filter menu items by search text
 * ✔ Clear selected value option
 * ✔ Error UI with custom error message
 * ✔ Custom key/value extractors (flexible for any dataset)
 *
 * @props
 * @property {string} label - Label for the select dropdown
 * @property {string|number} value - Currently selected value
 * @property {function} onSelect - Callback fired on selecting a value
 * @property {function} onClear - Callback fired when clearing selected value
 * @property {boolean} error - Indicates error state
 * @property {string} errorMessage - Helper text to show when error is true
 * @property {boolean} disabled - Disable the component
 * @property {Array<Object>} items - List of items to display
 * @property {string} searchText - Current search state managed by parent
 * @property {function} onSearchChange - Updates search text state
 * @property {function} getValueKey - Function to extract unique value from item
 * @property {function} getDisplayLabel - Function to extract display name from item
 *
 * @ui
 * - Built using Material UI (MUI)
 * - Includes sticky search bar inside Menu
 * - Clear icon appears only when a value is selected
 *
 * @returns {JSX.Element} Search-enabled select dropdown component.
 *
 * @author
 * Developed by: Dinesh Ram
 *
 * @version
 * 1.0.0
 *
 * @created 06/12/2025
 * @lastModified 06/12/2025
 */

import React from "react";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Box,
  FormHelperText,
  IconButton,
  InputAdornment,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

const SearchableSelect = ({
  label,
  value,
  onSelect,
  onClear,
  error,
  errorMessage,
  disabled,
  items,
  searchText,
  onSearchChange,
  getValueKey,
  getDisplayLabel,
  clearBtn = true,
}) => {
  return (
    <FormControl
      error={error}
      disabled={disabled}
      sx={{
        width: "100%",
        "& .MuiOutlinedInput-root.Mui-error fieldset": {
          borderColor: "red !important",
        },
        "& .MuiInputLabel-root.Mui-error": {
          color: "red !important",
        },
      }}
    >
      <InputLabel>{label}</InputLabel>

      <Select
        value={value}
        label={label}
        MenuProps={{
          PaperProps: { sx: { maxHeight: 300, overflow: "visible" } },
        }}
        onClose={() => onSearchChange("")}

        endAdornment={
          clearBtn && value && (
            <InputAdornment position="end" sx={{ mr: 1 }}>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          )
        }
      >
        {/* Search */}
        <Box
          sx={{
            p: 1,
            position: "sticky",
            top: 0,
            background: "white",
            zIndex: 10,
          }}
        >
          <TextField
            size="small"
            placeholder="Search..."
            fullWidth
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </Box>

        {items
          .filter((item) => {
            const label = getDisplayLabel(item);
            return (
              typeof label === "string" &&
              label.toLowerCase().includes(searchText.toLowerCase())
            );
          })
          .map((item) => (
            <MenuItem
              key={getValueKey(item)}
              value={getValueKey(item)}
              onClick={() => {
                onSelect(getValueKey(item));
                onSearchChange("");
              }}
            >
              {getDisplayLabel(item)}
            </MenuItem>
          ))}
      </Select>

      {error && (
        <FormHelperText sx={{ color: "red !important" }}>
          {errorMessage}
        </FormHelperText>
      )}
    </FormControl>
  );
};

export default SearchableSelect;
