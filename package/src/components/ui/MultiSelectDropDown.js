/**
 *
 * @file            MultiSelectDropDown.js
 * @fileoverview    A fully reusable, MUI-styled multi-select dropdown component
 *                  with search functionality, clear icon, and comma-separated
 *                  selected values. Designed to be visually consistent with
 *                  MUI TextField components.
 * @purpose         Provides a flexible dropdown component that supports both
 *                  single and multi-select modes with search filtering.
 * @author          Susmitha
 * @date            07-11-2025
 *
 *
 *
 * @component
 * @example
 * // Single select usage:
 * <MultiSelect
 *   label="Choose a Category"
 *   options={categories}
 *   value={selectedCategory}
 *   onChange={setSelectedCategory}
 *   multiple={false}
 * />
 *
 * @example
 * // Multi-select usage:
 * <MultiSelect
 *   label="Select Tags"
 *   options={tags}
 *   value={selectedTags}
 *   onChange={setSelectedTags}
 *   multiple={true}
 *   showSearch={true}
 * />
 *
 * @dependencies    React, MUI (Material-UI), PropTypes
 * @requires        "@mui/material", "@mui/icons-material", "prop-types", "react"
 */

import React, { useState, useRef, useEffect } from "react"; // React core library and hooks
import PropTypes from "prop-types"; // Runtime type checking for React props
import {
  TextField, // MUI text input component
  Popper, // MUI popover positioning component
  Paper, // MUI paper container for elevation
  MenuItem, // MUI menu item component
  InputAdornment, // MUI input adornment for icons
  IconButton, // MUI icon button component
  ClickAwayListener, // MUI listener for clicks outside component
  ListItemText, // MUI text component for list items
  Box, // MUI layout component
} from "@mui/material"; // Material-UI component library
import { ArrowDropDown } from "@mui/icons-material"; // Dropdown arrow icon
import ClearIcon from "@mui/icons-material/Cancel"; // Clear/close icon

/**
 * MultiSelect Component
 *
 * @description A versatile dropdown component supporting single/multi-select with search
 * @param {Object} props - Component properties
 * @param {string} props.label - Label text for the dropdown
 * @param {Array} props.options - Array of option objects {label, value}
 * @param {Array|Object|null} props.value - Currently selected value(s)
 * @param {Function} props.onChange - Callback when selection changes
 * @param {boolean} [props.multiple=true] - Enable multi-select mode
 * @param {boolean} [props.showSearch=true] - Enable search functionality
 * @param {boolean} [props.showClear=true] - Show clear selection button
 * @param {boolean} [props.disabled=false] - Disable the component
 * @param {string} [props.error=""] - Error message to display
 * @param {string} [props.helperText=""] - Helper text to display
 * @param {Object} [props.sx={}] - Additional MUI sx styles
 * @returns {JSX.Element} Rendered MultiSelect component
 */
const MultiSelect = ({
  label, // Label text for the dropdown field
  options = [], // Available options for selection
  value = [], // Currently selected value(s)
  onChange, // Callback function when selection changes
  multiple = true, // Whether multiple selections are allowed
  showSearch = true, // Whether to show search input
  showClear = true, // Whether to show clear button
  disabled = false, // Whether component is disabled
  error = "", // Error message to display
  helperText = "", // Helper text below input
  sx = {}, // Additional custom styles
}) => {
  // State hooks for component functionality
  const [anchorEl, setAnchorEl] = useState(null); // Anchor element for Popper positioning
  const [open, setOpen] = useState(false); // Controls dropdown visibility
  const [search, setSearch] = useState(""); // Search input value
  const [filtered, setFiltered] = useState(options); // Filtered options based on search
  const [isTyping, setIsTyping] = useState(false); // Track if user is actively typing/searching
  const inputRef = useRef(null); // Reference to the input element for focus management

  /**
   * Effect hook to filter options based on search input
   * @listens search, options, showSearch
   */
  useEffect(() => {
    if (!showSearch) return; // Skip filtering if search is disabled
    if (!search.trim()) {
      // If search is empty, show all options
      setFiltered(options);
    } else {
      // Filter options based on case-insensitive search
      const lower = search.toLowerCase(); // Convert search to lowercase for comparison
      setFiltered(
        options.filter((opt) => opt.label.toLowerCase().includes(lower)), // Filter options containing search term
      );
    }
  }, [search, options, showSearch]); // Re-run when search, options, or showSearch changes

  /**
   * Toggles dropdown visibility
   * @param {Event} event - Click event object
   */
  const handleToggle = (event) => {
    if (disabled) return; // Do nothing if component is disabled
    setAnchorEl(event.currentTarget); // Set anchor element for Popper
    setOpen((prev) => !prev); // Toggle open state
    // Focus the internal input when opening with slight delay
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus(); // Focus input element
    }, 0);
  };

  /**
   * Handles item selection from dropdown
   * @param {Object} option - Selected option object
   */
  const handleSelect = (option) => {
    if (multiple) {
      // Multi-select mode logic
      const exists = value.some((val) => val.value === option.value); // Check if option is already selected
      let newValues; // Variable for new selection values
      if (exists) {
        // Remove if already selected
        newValues = value.filter((val) => val.value !== option.value);
      } else {
        // Add if not selected
        newValues = [...value, option];
      }
      onChange(newValues); // Call onChange callback with new values
      setSearch(""); // Clear search after selection
      setIsTyping(false); // Reset typing state
    } else {
      // Single-select mode logic
      onChange(option); // Call onChange with selected option
      setOpen(false); // Close dropdown after selection
      setSearch(""); // Clear search input
      setIsTyping(false); // Reset typing state
    }
  };

  /**
   * Clears all selections (used by Clear icon)
   * @param {Event} e - Click event object
   */
  const handleClearLastSelection = (e) => {
    e.stopPropagation();

    if (multiple && value && value.length > 0) {
      const newValues = [...value];
      newValues.pop(); // remove last selected item
      onChange(newValues);
    } else if (!multiple && value) {
      onChange(null);
    }

    setIsTyping(false);
    if (inputRef.current) inputRef.current.focus();
  };

  /**
   * Closes dropdown when clicking outside
   * @param {Event} event - Click event object
   */
  const handleClickAway = (event) => {
    if (anchorEl && !anchorEl.contains(event.target)) {
      // Check if click is outside the component
      setOpen(false); // Close dropdown
      // Clear search only if no selections exist and user wasn't typing
      if (value && value.length === 0 && !isTyping) {
        setSearch("");
      }
      setIsTyping(false); // Reset typing state on close
    }
  };

  /**
   * Gets comma-separated string of selected values
   * @returns {string} Formatted selected values
   */
  const getSelectedText = () => {
    if (!multiple && value) {
      // Single select mode
      return value.label || ""; // Return label or empty string
    }

    if (multiple && value && value.length > 0) {
      // Multi-select mode with selections
      return value.map((item) => item.label).join(", "); // Join labels with commas
    }

    return ""; // Return empty string if no selections
  };

  /**
   * Checks if an option is currently selected
   * @param {Object} option - Option object to check
   * @returns {boolean} True if option is selected
   */
  const isSelected = (option) => {
    if (multiple) {
      // Multi-select check
      return value.some((val) => val.value === option.value);
    }
    // Single select check
    return value && value.value === option.value;
  };

  /**
   * Gets the display value for the input field
   * @returns {string} Value to display in input
   */
  const getDisplayValue = () => {
    // When user is actively typing/searching, show search text
    if (isTyping && search) {
      return search;
    }

    // When dropdown is open and user is searching, show search text
    if (open && showSearch && search) {
      return search;
    }

    // Otherwise show selected values
    const selectedText = getSelectedText();

    // Only show selected values if cursor is not in the middle of editing
    if (document.activeElement === inputRef.current) {
      // If input is focused and we have search text, show search text
      if (search) {
        return search;
      }
    }

    return selectedText || "";
  };

  /**
   * Handles input field click
   * @param {Event} e - Click event object
   */
  const handleInputClick = (e) => {
    handleToggle(e); // Toggle dropdown on input click
  };

  /**
   * Handles input field value change
   * @param {Event} e - Change event object
   */
  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setSearch(newValue);
    setIsTyping(true);

    // If user starts typing, clear the displayed selected values
    if (newValue && !open) {
      setOpen(true);
    }

    // Update filtered options immediately
    if (!showSearch) return;
    if (!newValue.trim()) {
      setFiltered(options);
    } else {
      const lower = newValue.toLowerCase();
      setFiltered(
        options.filter((opt) => opt.label.toLowerCase().includes(lower)),
      );
    }
  };

  /**
   * Handles input field focus
   * @param {Event} e - Focus event object
   */
  const handleInputFocus = (e) => {
    // Always move cursor to end when focusing
    e.target.setSelectionRange(e.target.value.length, e.target.value.length);

    if (showSearch) {
      // When focusing with selections, start a new search
      if (getSelectedText() && !search) {
        setSearch("");
        setIsTyping(true);
      }
    }
  };

  /**
   * Handles input field blur
   * @param {Event} e - Blur event object
   */
  const handleInputBlur = (e) => {
    // Small delay to allow click events to process
    setTimeout(() => {
      // Only clear search if user wasn't actively typing
      if (!isTyping && !open) {
        setSearch("");
      }
    }, 100);
  };
  /**
   * Removes the last selected item
   * @param {Event} e - Keyboard event object (optional)
   */
  const handleRemoveLastItem = (e) => {
    if (e) e.preventDefault();

    if (multiple && value && value.length > 0) {
      const newValues = [...value];
      newValues.pop(); // Remove last item
      onChange(newValues);
    } else if (!multiple && value) {
      onChange(null); // Clear single selection
    }

    // Focus input
    if (inputRef.current) inputRef.current.focus();
  };

  /**
   * Handles keyboard events for the input field
   * @param {Event} e - Keyboard event object
   */
  const handleKeyDown = (e) => {
    // Escape → close dropdown
    if (e.key === "Escape") {
      setOpen(false);
      setIsTyping(false);
      return;
    }

    // Enter → select first filtered option
    if (e.key === "Enter" && search.trim() && filtered.length > 0) {
      e.preventDefault();
      handleSelect(filtered[0]);
      return;
    }

    // ✅ Backspace → allow DEFAULT behavior (character by character)
    if (e.key === "Backspace") {
      setIsTyping(true);
      return; // no preventDefault, no selected-value logic
    }

    // Tab → close dropdown
    if (e.key === "Tab") {
      setOpen(false);
      setIsTyping(false);
    }
  };

  return (
    <ClickAwayListener onClickAway={handleClickAway}>
      {/* Wrapper div for full width */}
      <div style={{ width: "100%" }}>
        {/* Main TextField acting as dropdown trigger */}
        <TextField
          inputRef={inputRef} // Reference for focus management
          fullWidth // Take full width of container
          label={label} // Input label
          value={getDisplayValue()} // Dynamic display value
          onClick={handleInputClick} // Click handler
          onChange={handleInputChange} // Change handler
          onFocus={handleInputFocus} // Focus handler
          onBlur={handleInputBlur} // Blur handler
          onKeyDown={handleKeyDown} // Keyboard handler
          disabled={disabled} // Disabled state
          error={!!error} // Error state (boolean)
          helperText={error || helperText} // Helper/error text
          variant="outlined" // MUI outlined variant
          InputProps={{
            readOnly: !showSearch, // Read-only if search disabled
            endAdornment: (
              <InputAdornment position="end" sx={{ mr: -1 }}>
                {/* Clear button - conditionally rendered */}
                {showClear &&
                  ((multiple && value && value.length > 0) ||
                    (!multiple && value) ||
                    (search && search.length > 0)) &&
                  !disabled && (
                    <IconButton
                      size="small" // Small button size
                      onClick={handleClearLastSelection} // Clear all selections handler
                      edge="end" // Position at end
                      sx={{ mr: 0.5 }} // Right margin
                      title="Clear all selections" // Tooltip
                    >
                      <ClearIcon fontSize="small" /> {/* Clear icon */}
                    </IconButton>
                  )}
                {/* Dropdown toggle button */}
                <IconButton
                  size="small" // Small button size
                  onClick={handleToggle} // Toggle handler
                  edge="end" // Position at end
                  sx={{ ml: 0.25 }} // Left margin
                >
                  <ArrowDropDown
                    sx={{
                      transform: open ? "rotate(180deg)" : "rotate(0deg)", // Rotate arrow when open
                      transition: "transform 0.2s ease", // Smooth rotation
                      color: "text.secondary", // Icon color
                    }}
                  />
                </IconButton>
              </InputAdornment>
            ),
          }}
          // Custom styles for TextField
          sx={{
            "& .MuiOutlinedInput-root": {
              height: "auto", // Auto height
              minHeight: "52px", // Minimum height
              borderRadius: "8px", // Rounded corners
              alignItems: "center", // Center align items
              "&:hover .MuiOutlinedInput-notchedOutline": {
                borderColor: "#1976d2", // Hover border color
              },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                borderColor: "#1976d2", // Focus border color
                borderWidth: "2px", // Thicker border on focus
              },
            },
            "& .MuiOutlinedInput-input": {
              padding: "10px 14px", // Input padding
              cursor: showSearch ? "text" : "default", // Cursor type based on search
              textOverflow: "ellipsis", // Ellipsis for overflow
              whiteSpace: "nowrap", // No text wrapping
              overflow: "hidden", // Hide overflow
            },
            "& .MuiInputLabel-root": {
              fontSize: "14px", // Label font size
            },
            "& .MuiInputBase-input::placeholder": {
              color: "text.secondary", // Placeholder color
              opacity: 0.7, // Slightly transparent
            },
            ...sx, // Spread additional custom styles
          }}
          InputLabelProps={{
            shrink: Boolean(
              search || // user typing
              (multiple && value?.length) || // multi select has value
              (!multiple && value), // single select has value
            ),
          }}
        />

        {/* Dropdown menu using Popper for positioning */}
        <Popper
          open={open} // Control visibility
          anchorEl={anchorEl} // Anchor element for positioning
          placement="bottom-start" // Position below and align left
          style={{
            zIndex: 1300,
            width: anchorEl?.offsetWidth || "100%",
            maxWidth: "290px",
          }} // High z-index and width matching anchor
        >
          {/* Paper container for dropdown menu */}
          <Paper
            elevation={4} // Shadow elevation
            sx={{
              mt: 0.5, // Margin top
              borderRadius: "8px", // Rounded corners
              maxHeight: 250, // Maximum height
              overflowY: "auto", // Vertical scroll
              minWidth: 200, // Minimum width
            }}
          >
            {/* Conditional rendering based on filtered options */}
            {filtered.length > 0 ? (
              // Map filtered options to MenuItems
              filtered.map((option) => {
                const selected = isSelected(option); // Check if option is selected
                return (
                  <MenuItem
                    key={option.value} // Unique key for React
                    selected={selected} // Selected state
                    onClick={() => handleSelect(option)} // Click handler
                    sx={{
                      fontSize: "15px", // Font size
                      py: 1, // Vertical padding
                      backgroundColor: selected ? "action.selected" : "inherit", // Background if selected
                      position: "relative", // Relative positioning for checkmark
                      "&::before": selected
                        ? {
                            content: '"✓"', // Checkmark for selected items
                            position: "absolute", // Absolute positioning
                            left: "12px", // Left position
                            color: "primary.main", // Primary color
                            fontWeight: "bold", // Bold checkmark
                          }
                        : {},
                    }}
                  >
                    <ListItemText
                      primary={option.label} // Option label text
                      sx={{
                        ml: selected ? "24px" : "0px", // Left margin for checkmark space
                        color: selected ? "primary.main" : "inherit", // Color if selected
                        fontWeight: selected ? 600 : 400, // Font weight if selected
                      }}
                    />
                  </MenuItem>
                );
              })
            ) : (
              // Show message when no options found
              <MenuItem
                disabled // Disabled state
                sx={{ fontSize: "14px", color: "text.disabled" }} // Styling
              >
                No options found {/* No results message */}
              </MenuItem>
            )}
          </Paper>
        </Popper>
      </div>
    </ClickAwayListener>
  );
};

/**
 * PropType validation for MultiSelect component
 * @type {Object}
 */
MultiSelect.propTypes = {
  /** Required label for the dropdown */
  label: PropTypes.string.isRequired,
  /** Required array of options with label and value */
  options: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.any.isRequired,
    }),
  ).isRequired,
  /** Current selected value(s) - can be array, object, or null */
  value: PropTypes.oneOfType([
    PropTypes.arrayOf(
      PropTypes.shape({
        label: PropTypes.string.isRequired,
        value: PropTypes.any.isRequired,
      }),
    ),
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.any.isRequired,
    }),
    PropTypes.oneOf([null]),
  ]),
  /** Required callback function when selection changes */
  onChange: PropTypes.func.isRequired,
  /** Enable multi-select mode */
  multiple: PropTypes.bool,
  /** Enable search functionality */
  showSearch: PropTypes.bool,
  /** Show clear selection button */
  showClear: PropTypes.bool,
  /** Disable the component */
  disabled: PropTypes.bool,
  /** Error message to display */
  error: PropTypes.string,
  /** Helper text to display */
  helperText: PropTypes.string,
  /** Additional MUI sx styles */
  sx: PropTypes.object,
};

/**
 * Default property values for MultiSelect component
 * @type {Object}
 */
MultiSelect.defaultProps = {
  value: [], // Default to empty array
  multiple: true, // Default to multi-select mode
  showSearch: true, // Default to show search
  showClear: true, // Default to show clear button
  disabled: false, // Default to enabled
};

export default MultiSelect; // Export component as default
