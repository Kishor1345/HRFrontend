/**
 * @file Dropdown.jsx
 * @fileoverview
 * A hybrid TextField/Dropdown component that shows as a TextField
 * but opens a dropdown when clicked.
 *
 * @component
 * @version 3.1.0
 * @date 2025-11-04
 * @author Susmitha
 */

import React, { useState, useRef, useEffect } from "react";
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
} from "@mui/material";
import { ArrowDropDown, Clear } from "@mui/icons-material";

const Dropdown = ({
  label,
  options = [],
  value = null,
  onChange,
  showSearch = true,
  showClear = true,
  disabled = false,
  error = "",
  helperText = "",
  sx = {},
  placeholder = "",
  isLoading = false,
  required = false,
  inputValue = "", // External value for display
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filtered, setFiltered] = useState(options);
  const [selectedOption, setSelectedOption] = useState(null);

  const inputRef = useRef(null);
  useEffect(() => {
    if (value) {
      if (typeof value === 'object' && value !== null) {
        setSelectedOption(value);
        setSearch(value.label || "");
      } 
      else if (typeof value === 'string') {
        const matchingOption = findMatchingOption(options, value);
        if (matchingOption) {
          setSelectedOption(matchingOption);
          setSearch(matchingOption.label);
        } else {
          setSearch(value);
          setSelectedOption(null);
        }
      }
    } else {
      setSelectedOption(null);
      setSearch("");
    }
  }, [value, options]);
  useEffect(() => {
    if (inputValue !== undefined && inputValue !== search) {
      setSearch(inputValue);
    }
  }, [inputValue]);
  useEffect(() => {
    if (!showSearch) return;
    if (!search) {
      setFiltered(options);
    } else {
      const lower = search.toLowerCase();
      setFiltered(
        options.filter((opt) => 
          opt.label.toLowerCase().includes(lower) ||
          (opt.value && opt.value.toString().toLowerCase().includes(lower))
        )
      );
    }
  }, [search, options, showSearch]);
  const findMatchingOption = (options, value) => {
    if (!value || !options || !Array.isArray(options)) return null;
    
    const stringValue = String(value).trim();
    const exactMatch = options.find(opt => 
      String(opt.value).trim() === stringValue ||
      String(opt.label).trim() === stringValue
    );
    
    if (exactMatch) return exactMatch;
    const caseInsensitiveMatch = options.find(opt =>
      String(opt.value).trim().toLowerCase() === stringValue.toLowerCase() ||
      String(opt.label).trim().toLowerCase() === stringValue.toLowerCase()
    );
    
    return caseInsensitiveMatch || null;
  };

  /** Handle click to open dropdown */
  const handleClick = (event) => {
    if (disabled) return;
    setAnchorEl(event.currentTarget);
    setOpen(true);
  };

  /** Handle selection */
  const handleSelect = (option) => {
    onChange(option);
    setSelectedOption(option);
    setSearch(option.label);
    setOpen(false);
  };

  /** Handle clear */
  const handleClear = (e) => {
    e.stopPropagation();
    onChange(null);
    setSelectedOption(null);
    setSearch("");
    setFiltered(options);
  };

  /** Close dropdown when clicking outside */
  const handleClickAway = (event) => {
    if (anchorEl && !anchorEl.contains(event.target)) {
      setOpen(false);
    }
  };
  const displayValue = selectedOption ? selectedOption.label : search;

  return (
    <ClickAwayListener onClickAway={handleClickAway}>
      <div style={{ width: "100%" }}>
        {/* This looks like a TextField but opens dropdown when clicked */}
        <TextField
          inputRef={inputRef}
          fullWidth
          label={label}
          value={displayValue}
          onClick={handleClick}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          disabled={disabled}
          error={!!error}
          helperText={error || helperText}
          variant="outlined"
          placeholder={placeholder}
          required={required}
          sx={{
            "& .MuiOutlinedInput-root": {
              height: "52px",
              borderRadius: "6px",
              cursor: disabled ? 'not-allowed' : 'pointer',
            },
            "& .MuiInputLabel-root": {
              fontSize: "14px",
            },
            "& .MuiOutlinedInput-input": {
              padding: "14px 40px 10px 12px",
              fontSize: "15px",
              cursor: disabled ? 'not-allowed' : 'pointer',
            },
            ...sx,
          }}
          InputProps={{
            readOnly: !showSearch, // Make it read-only to prevent typing
            endAdornment: (
              <>
                {isLoading ? (
                  <InputAdornment position="end">
                    <div style={{ 
                      width: 20, 
                      height: 20, 
                      border: '2px solid #ccc',
                      borderTop: '2px solid #1976d2',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite',
                      marginRight: '8px'
                    }} />
                  </InputAdornment>
                ) : (
                  <>
                    {showClear && displayValue && !disabled && (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={handleClear}
                          edge="end"
                          sx={{ mr: -1 }}
                          disabled={disabled}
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
                          color: disabled ? "text.disabled" : "text.secondary",
                          cursor: disabled ? 'not-allowed' : 'pointer',
                        }}
                      />
                    </InputAdornment>
                  </>
                )}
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
            width: anchorEl?.offsetWidth || "100%",
          }}
        >
          <Paper
            elevation={4}
            sx={{
              mt: 0.5,
              borderRadius: "6px",
              maxHeight: 220,
              overflowY: "auto",
              border: "1px solid #e0e0e0",
            }}
          >
            {filtered.length > 0 ? (
              filtered.map((option) => (
                <MenuItem
                  key={option.value}
                  selected={selectedOption?.value === option.value}
                  onClick={() => handleSelect(option)}
                  sx={{
                    fontSize: "15px",
                    py: 1,
                    "&.Mui-selected": {
                      backgroundColor: "action.selected",
                      "&:hover": {
                        backgroundColor: "action.selected",
                      },
                    },
                    "&:hover": {
                      backgroundColor: "action.hover",
                    },
                  }}
                >
                  <ListItemText 
                    primary={option.label}
                    primaryTypographyProps={{
                      style: {
                        fontWeight: selectedOption?.value === option.value ? 600 : 'normal',
                      }
                    }}
                  />
                </MenuItem>
              ))
            ) : (
              <MenuItem
                disabled
                sx={{ 
                  fontSize: "14px", 
                  color: "text.disabled",
                  justifyContent: "center",
                  py: 2,
                }}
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
  label: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.any.isRequired,
    })
  ).isRequired,
  value: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  showSearch: PropTypes.bool,
  showClear: PropTypes.bool,
  disabled: PropTypes.bool,
  error: PropTypes.string,
  helperText: PropTypes.string,
  sx: PropTypes.object,
  placeholder: PropTypes.string,
  isLoading: PropTypes.bool,
  required: PropTypes.bool,
  inputValue: PropTypes.string,
};

export default Dropdown;