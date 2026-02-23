/**
 * @fileoverview Multi-Searchable Select Dropdown Component
 * @module MultiSearchableSelect
 *
 * @description
 * A reusable multi-select dropdown with:
 * - Searchable filtering inside dropdown list
 * - Checkbox selection for multiple values
 * - Dynamic rendering of selected items
 * - Fully controlled state managed by parent component
 *
 * This component is ideal for assigning/accessing multiple menu rights,
 * tags, modules, or roles with real-time filtering.
 *
 * @features
 * ✔ Multi-select with checkboxes  
 * ✔ Sticky search bar inside dropdown   
 * ✔ Custom value & label extractors  
 * ✔ Displays selected items as comma-separated text  
 * ✔ Error UI with helper text  
 * ✔ Works with dynamic backend datasets  
 *
 * @props
 * @property {string} label - Label for the select dropdown
 * @property {boolean} disabled - Disable entire select control
 * @property {Array<Object>} items - All possible items to choose from
 * @property {Array<Object>} selectedItems - Currently selected values
 * @property {function} onToggle - Callback triggered when an item is checked or unchecked `(item, isChecked)`
 * @property {boolean} error - Indicates validation error state
 * @property {string} errorMessage - Error message to display below the component
 * @property {string} searchText - Current text for filtering dropdown items
 * @property {function} onSearchChange - Updates search string in parent component
 * @property {function} getValueKey - Returns unique ID for each item
 * @property {function} getDisplayLabel - Returns name/label for each item
 * @property {function} getCheckedStatus - Determines whether an item is selected
 *
 * @ui
 * - Built using MUI Select + Checkbox + Sticky Search Bar
 * - Selection visibility improved via comma-separated renderValue
 *
 * @returns {JSX.Element} Filterable multi-select dropdown with checkbox selections.
 *
 * @version
 * 1.0.0
 *
 * @created 06/12/2025
 * @lastModified 06/12/2025
 *
 * @Author Dinesh Ram
 */


import React from "react";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  TextField,
  Box,
  FormHelperText,
  IconButton,
  InputAdornment,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
const MultiSearchableSelect = ({
  label,
  disabled,
  items,
  selectedItems,
  onToggle,
  error,
  errorMessage,
  searchText,
  onSearchChange,
  getValueKey,
  getDisplayLabel,
  getCheckedStatus,
  clearBtn = true,
  onClear          
}) => {
  return (
    <FormControl error={error} sx={{ width: "100%" }} disabled={disabled}>
      <InputLabel>{label}</InputLabel>

      <Select
        multiple
        value={selectedItems}
        label={label}
        renderValue={(items) => items.map((i) => getDisplayLabel(i)).join(", ")}
        MenuProps={{
          PaperProps: { sx: { maxHeight: 300, overflow: "visible" } },
        }}
        onClose={() => onSearchChange("")}

        endAdornment={
          clearBtn && selectedItems?.length > 0 && (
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
          .filter((item) =>
            getDisplayLabel(item)
              .toLowerCase()
              .includes(searchText.toLowerCase())
          )
          .map((item) => {
            const isChecked = typeof getCheckedStatus === "function"
              ? getCheckedStatus(item)        // use passed prop
              : false;
            return (
              <MenuItem
                key={getValueKey(item)}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggle(item, isChecked);
                }}
              >
                <Checkbox checked={isChecked} />
                <ListItemText primary={getDisplayLabel(item)} />
              </MenuItem>
            );
          })}
      </Select>

      {error && (
        <FormHelperText sx={{ color: "red !important" }}>
          {errorMessage}
        </FormHelperText>
      )}
    </FormControl>
  );
};

export default MultiSearchableSelect;
