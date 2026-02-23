/**
 * @file Dropdown.jsx
 * @fileoverview
 * A fully reusable, MUI-styled dropdown component that supports any data type.
 * Features floating labels, clear button, search filtering, and consistent spacing.
 *
 * @component
 * @version 3.0.0
 * @date 2025-11-04
 * @author Susmitha
 */

import React, { useState, useRef, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import {
  TextField,
  Popper,
  Paper,
  MenuItem,
  InputAdornment,
  IconButton,
  ClickAwayListener,
  ListItemText,
  Checkbox,
  ListItemIcon,
} from "@mui/material";
import { ArrowDropDown, Clear } from "@mui/icons-material";

const Dropdown = ({
  // Basic props
  label,
  options = [],
  value = null,
  onChange,

  // Display configuration
  showSearch = true,
  showClear = true,
  disabled = false,
  error = "",
  helperText = "",

  // Customization props
  sx = {},
  multiple = false,
  placeholder = "Select an option",

  // Data mapping props - make it generic for any data type
  getOptionLabel = (option) => option?.label ?? option?.name ?? String(option),
  getOptionValue = (option) => option?.value ?? option?.id ?? option,
  getOptionKey = (option) =>
    option?.key ?? option?.id ?? getOptionValue(option),

  // Filter customization
  filterFunction = null,
  renderOption = null,

  // Popper props
  popperWidth = "auto",
  maxHeight = 220,
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef(null);

  // Get display value for input
  const displayValue = useMemo(() => {
    if (multiple && Array.isArray(value)) {
      return value.map((item) => getOptionLabel(item)).join(", ");
    }
    return value ? getOptionLabel(value) : "";
  }, [value, multiple, getOptionLabel]);

  // Filter options based on search
  const filteredOptions = useMemo(() => {
    if (!showSearch || !search) return options;

    if (filterFunction) {
      return filterFunction(options, search);
    }

    const lowerSearch = search.toLowerCase();
    return options.filter((option) => {
      const label = getOptionLabel(option).toLowerCase();
      return label.includes(lowerSearch);
    });
  }, [options, search, showSearch, filterFunction, getOptionLabel]);

  /** Handle dropdown toggle */
  const handleToggle = (event) => {
    if (disabled) return;
    setAnchorEl(event.currentTarget);
    setOpen((prev) => !prev);
    // Reset search when opening
    if (!open) {
      setSearch("");
    }
  };

  /** Handle single selection */
  const handleSingleSelect = (option) => {
    onChange(option);
    setOpen(false);
  };

  /** Handle multiple selection */
  const handleMultipleSelect = (option) => {
    const currentValue = Array.isArray(value) ? value : [];
    const optionValue = getOptionValue(option);

    const isSelected = currentValue.some(
      (item) => getOptionValue(item) === optionValue,
    );

    let newValue;
    if (isSelected) {
      newValue = currentValue.filter(
        (item) => getOptionValue(item) !== optionValue,
      );
    } else {
      newValue = [...currentValue, option];
    }

    onChange(newValue);
  };

  /** Handle selection based on multiple mode */
  const handleSelect = (option) => {
    if (multiple) {
      handleMultipleSelect(option);
    } else {
      handleSingleSelect(option);
    }
  };

  /** Handle clear */
  const handleClear = (e) => {
    e.stopPropagation();
    onChange(multiple ? [] : null);
    setSearch("");
  };

  /** Check if option is selected */
  const isSelected = (option) => {
    const optionValue = getOptionValue(option);

    if (multiple && Array.isArray(value)) {
      return value.some((item) => getOptionValue(item) === optionValue);
    }

    return getOptionValue(value) === optionValue;
  };

  /** Close dropdown when clicking outside */
  const handleClickAway = (event) => {
    if (anchorEl && !anchorEl.contains(event.target)) {
      setOpen(false);
      setSearch("");
    }
  };

  /** Custom option renderer */
  const renderOptionContent = (option) => {
    if (renderOption) {
      return renderOption(option, isSelected(option));
    }

    return (
      <>
        {multiple && (
          <ListItemIcon>
            <Checkbox checked={isSelected(option)} />
          </ListItemIcon>
        )}
        <ListItemText primary={getOptionLabel(option)} />
      </>
    );
  };

  return (
    <ClickAwayListener onClickAway={handleClickAway}>
      <div style={{ width: "100%" }}>
        {/* MUI TextField styled input */}
        <TextField
          inputRef={inputRef}
          fullWidth
          label={label}
          value={open && showSearch ? search : displayValue}
          placeholder={
            !value || (multiple && value.length === 0) ? placeholder : undefined
          }
          onClick={handleToggle}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          disabled={disabled}
          error={!!error}
          helperText={error || helperText}
          variant="outlined"
          sx={{
            "& .MuiOutlinedInput-root": {
              height: "52px",
              borderRadius: "6px",
            },
            "& .MuiInputLabel-root": {
              fontSize: "14px",
            },
            "& .MuiOutlinedInput-input": {
              padding: "14px 40px 10px 12px",
              fontSize: "15px",
              cursor: disabled ? "not-allowed" : "pointer",
              ...(showSearch && open ? {} : { cursor: "pointer" }),
            },
            ...sx,
          }}
          InputProps={{
            readOnly: !showSearch || (!open && !multiple),
            endAdornment: (
              <>
                {showClear &&
                  ((!multiple && value) ||
                    (multiple && value && value.length > 0)) && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={handleClear}
                        edge="end"
                        sx={{ mr: -1 }}
                      >
                        <Clear fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  )}
                <InputAdornment position="end">
                  <ArrowDropDown
                    sx={{
                      transform: open ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                      color: "text.secondary",
                    }}
                  />
                </InputAdornment>
              </>
            ),
          }}
        />

        {/* Dropdown Menu */}
        <Popper
          open={open}
          anchorEl={anchorEl}
          placement="bottom-start"
          style={{
            zIndex: 1300,
            width: popperWidth === "auto" ? anchorEl?.offsetWidth : popperWidth,
            maxWidth: "290px",
          }}
        >
          <Paper
            elevation={4}
            sx={{
              mt: 0.5,
              borderRadius: "6px",
              maxHeight,
              overflowY: "auto",
              scrollbarWidth: "thin",
            }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <MenuItem
                  key={getOptionKey(option)}
                  selected={!multiple && isSelected(option)}
                  onClick={() => handleSelect(option)}
                  sx={{
                    fontSize: "15px",
                    py: 1,
                    "&.Mui-selected": {
                      backgroundColor: multiple
                        ? "transparent"
                        : "action.selected",
                    },
                  }}
                >
                  {renderOptionContent(option)}
                </MenuItem>
              ))
            ) : (
              <MenuItem
                disabled
                sx={{ fontSize: "14px", color: "text.disabled" }}
              >
                No options found
              </MenuItem>
            )}
          </Paper>
        </Popper>
      </div>
    </ClickAwayListener>
  );
};

Dropdown.propTypes = {
  // Basic props
  label: PropTypes.string.isRequired,
  options: PropTypes.array.isRequired,
  value: PropTypes.any,
  onChange: PropTypes.func.isRequired,

  // Display configuration
  showSearch: PropTypes.bool,
  showClear: PropTypes.bool,
  disabled: PropTypes.bool,
  error: PropTypes.string,
  helperText: PropTypes.string,

  // Customization
  sx: PropTypes.object,
  multiple: PropTypes.bool,
  placeholder: PropTypes.string,

  // Data mapping
  getOptionLabel: PropTypes.func,
  getOptionValue: PropTypes.func,
  getOptionKey: PropTypes.func,

  // Filter
  filterFunction: PropTypes.func,
  renderOption: PropTypes.func,

  // Popper
  popperWidth: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  maxHeight: PropTypes.number,
};

export default Dropdown;
