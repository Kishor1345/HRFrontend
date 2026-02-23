/**
 * ---------------------------------------------------------------------------
 * @file            MultiSearchableSelect.jsx
 * @fileoverview    Enhanced multi-searchable select dropdown component with 
 *                  chip display, search filtering, and customizable options.
 * @purpose         Provides a feature-rich multi-select dropdown with external
 *                  chip display, search functionality, and responsive design.
 * @author          Susmitha
 * @date            06/01/2026
 * @version         1.0.0
 * ---------------------------------------------------------------------------
 *
 * @component MultiSearchableSelect
 *
 * @description
 * A reusable multi-select dropdown component with:
 * - Searchable filtering inside dropdown list
 * - Visual selection indicators for multiple values
 * - Shows count of selected items inside the select field
 * - Displays selected values as chips/tags outside the field
 * - Dynamic rendering of selected items
 * - Fully controlled state managed by parent component
 *
 * @features
 * ✔ Multi-select without checkboxes (click-based selection)
 * ✔ Sticky search bar inside dropdown
 * ✔ Custom value & label extractor functions
 * ✔ Shows selected count in field (e.g., "3 selected")
 * ✔ Displays selected items as chips/tags below the field
 * ✔ Error UI with helper text
 * ✔ Works with dynamic backend datasets
 * ✔ Optional chip display (can be toggled on/off)
 * ✔ Selected items shown below dropdown in selection order
 * ✔ Unselected items in dropdown sorted A-Z
 * ✔ Cross icon on chips removes the value
 * ✔ Fully responsive design
 * ✔ Cross-browser scrollbar compatibility
 * ✔ Customizable styling via props
 * ✔ Accessibility (ARIA) support
 *
 * @props
 * @property {string} label - Label for the select dropdown
 * @property {boolean} [disabled=false] - Disable entire select control
 * @property {Array<Object>} [items=[]] - All possible items to choose from
 * @property {Array<Object>} [selectedItems=[]] - Currently selected values
 * @property {function} onToggle - Callback triggered when an item is checked or unchecked `(item, isChecked)`
 * @property {boolean} [error=false] - Indicates validation error state
 * @property {string} [errorMessage=""] - Error message to display below the component
 * @property {string} [searchText=""] - Current text for filtering dropdown items
 * @property {function} onSearchChange - Updates search string in parent component
 * @property {function} [getValueKey=(item) => item.id] - Returns unique ID for each item
 * @property {function} [getDisplayLabel=(item) => item.name] - Returns name/label for each item
 * @property {function} [getCheckedStatus=(item) => selectedItems.includes(item)] - Determines whether an item is selected
 * @property {boolean} [showChips=true] - Whether to display selected items as chips (default: true)
 * @property {function} [onRemoveChip] - Callback when a chip is removed (optional)
 * @property {object} [sx={}] - Additional MUI sx styles for the root container
 * @property {string|number} [width="100%"] - Width of the component (default: '100%', accepts CSS values)
 * @property {number} [maxDropdownHeight=300] - Maximum height of dropdown in pixels
 * @property {string} [placeholder="Select options"] - Placeholder text when nothing selected
 
 * @property {boolean} [showSelectedCount=true] - Whether to show count in select field
 * @property {boolean} [showSelectedLabel=true] - Whether to show "Selected items" label above chips
 * @property {object} [chipProps={}] - Additional props to pass to Chip components
 * @property {object} [selectProps={}] - Additional props to pass to Select component
 * @property {object} [textFieldProps={}] - Additional props to pass to search TextField
 *
 * @ui
 * - Shows count in select field (e.g., "3 selected")
 * - Displays selected values as MUI chips below the field in selection order
 * - Chips have cross icon that removes the value when clicked
 * - Unselected items in dropdown sorted A-Z
 * - Responsive design that adapts to container width
 * - Cross-browser consistent scrollbars
 * - Sticky search bar remains visible while scrolling dropdown
 * - Selected items highlighted in dropdown with different background
 *
 * @returns {JSX.Element} Filterable multi-select dropdown with count display and external chips.
 *
 * @example
 * // Basic usage
 * <MultiSearchableSelect
 *   label="Select Categories"
 *   items={categories}
 *   selectedItems={selectedCategories}
 *   onToggle={(item, isChecked) => handleToggle(item, isChecked)}
 *   searchText={searchTerm}
 *   onSearchChange={setSearchTerm}
 * />
 *
 * @example
 * // With custom extractors
 * <MultiSearchableSelect
 *   label="Select Users"
 *   items={users}
 *   selectedItems={selectedUsers}
 *   getValueKey={(user) => user.userId}
 *   getDisplayLabel={(user) => `${user.firstName} ${user.lastName}`}
 *   getCheckedStatus={(user) => selectedUsers.some(u => u.userId === user.userId)}
 *   onToggle={handleUserToggle}
 * />
 *
 * @dependencies React, Material-UI, @mui/icons-material
 * @requires "@mui/material", "@mui/icons-material", "react"
 */

import React from "react"; // Import React library for component creation
import {
  FormControl, // MUI form control wrapper for form elements
  InputLabel, // MUI label component for form inputs
  Select, // MUI select dropdown component
  MenuItem, // MUI menu item component for dropdown options
  ListItemText, // MUI text wrapper for list items
  TextField, // MUI text input component for search
  Box, // MUI layout container component
  FormHelperText, // MUI helper/error text component
  Chip, // MUI chip component for selected items display
  Stack, // MUI stack layout component for chips
  Typography, // MUI typography component for text styling
  useTheme, // MUI hook to access theme object
  useMediaQuery, // MUI hook for responsive design queries
} from "@mui/material"; // Import Material-UI components
import CancelIcon from "@mui/icons-material/Cancel"; // Import cancel icon for chip delete button
import SearchIcon from "@mui/icons-material/Search"; // Import search icon for search input

/**
 * Cross-browser scrollbar styles for consistent appearance across different browsers
 *
 * @constant scrollbarStyles
 * @type {Object}
 * @description CSS styles for custom scrollbars that work in Firefox and WebKit browsers
 *
 * @styles
 * - Firefox: Uses scrollbarWidth and scrollbarColor properties
 * - WebKit (Chrome, Safari, Edge): Uses ::-webkit-scrollbar pseudo-elements
 *
 * @design
 * - Thin scrollbar (8px width/height)
 * - Light gray track (#f0f0f0) with rounded corners
 * - Medium gray thumb (#b0b0b0) that darkens on hover (#909090)
 * - Consistent across all scrollable containers in component
 */
const scrollbarStyles = {
  /* Firefox scrollbar styling */
  scrollbarWidth: "thin", // Sets scrollbar width to thin variant in Firefox
  scrollbarColor: "#b0b0b0 #f0f0f0", // Sets thumb color (#b0b0b0) and track color (#f0f0f0) for Firefox

  /* WebKit (Chrome, Safari, Edge) scrollbar styling */
  "&::-webkit-scrollbar": {
    // Targets the scrollbar itself
    width: "8px", // Sets width of vertical scrollbar
    height: "8px", // Sets height of horizontal scrollbar
  },
  "&::-webkit-scrollbar-track": {
    // Targets the track (background) of scrollbar
    background: "#f0f0f0", // Light gray background for track
    borderRadius: "4px", // Rounded corners for track
  },
  "&::-webkit-scrollbar-thumb": {
    // Targets the draggable scrollbar thumb
    background: "#b0b0b0", // Medium gray color for thumb
    borderRadius: "4px", // Rounded corners for thumb
    "&:hover": {
      // Hover state for thumb
      background: "#909090", // Darker gray when hovered
    },
  },
};

/**
 * MultiSearchableSelect Component
 * 
 * @component
 * @param {Object} props - Component properties object
 * @param {string} props.label - Label text for the select dropdown
 * @param {boolean} [props.disabled=false] - Disables the entire select control when true
 * @param {Array<Object>} [props.items=[]] - Array of all available items for selection
 * @param {Array<Object>} [props.selectedItems=[]] - Array of currently selected items
 * @param {Function} props.onToggle - Callback function called when item selection changes
 * @param {boolean} [props.error=false] - Boolean indicating if component has validation error
 * @param {string} [props.errorMessage=""] - Error message text to display when error is true
 * @param {string} [props.searchText=""] - Current search text for filtering dropdown items
 * @param {Function} props.onSearchChange - Callback to update search text in parent component
 * @param {Function} [props.getValueKey=(item) => item.id] - Function to extract unique key from item
 * @param {Function} [props.getDisplayLabel=(item) => item.name] - Function to extract display label from item
 * @param {Function} [props.getCheckedStatus=(item) => selectedItems.includes(item)] - Function to check if item is selected
 * @param {boolean} [props.showChips=true] - Controls visibility of chip display for selected items
 * @param {Function} [props.onRemoveChip] - Optional callback when chip is removed (overrides default behavior)
 * @param {Object} [props.sx={}] - Additional MUI sx styles to apply to root container
 * @param {string|number} [props.width="100%"] - Width of component (CSS value like "100%", "300px", etc.)
 * @param {number} [props.maxDropdownHeight=300] - Maximum height of dropdown menu in pixels
 * @param {string} [props.placeholder="Select options"] - Placeholder text when no items are selected
 
 * @param {boolean} [props.showSelectedCount=true] - Whether to show selected count in select field
 * @param {boolean} [props.showSelectedLabel=true] - Whether to show "Selected items" label above chips
 * @param {Object} [props.chipProps={}] - Additional props to pass to MUI Chip components
 * @param {Object} [props.selectProps={}] - Additional props to pass to MUI Select component
 * @param {Object} [props.textFieldProps={}] - Additional props to pass to search TextField component
 * @returns {JSX.Element} Rendered MultiSearchableSelect component
 */
const MultiSearchableSelect = ({
  label, // Required: Text label for the dropdown field
  disabled = false, // Optional: Disable state (default: false)
  items = [], // Optional: Array of items available for selection (default: empty array)
  selectedItems = [], // Optional: Array of currently selected items (default: empty array)
  onToggle, // Required: Callback function for toggling item selection
  error = false, // Optional: Error state indicator (default: false)
  errorMessage = "", // Optional: Error message text (default: empty string)
  searchText = "", // Optional: Current search query text (default: empty string)
  onSearchChange, // Required: Callback function for updating search text
  getValueKey = (item) => item.id, // Optional: Function to extract unique key from item (default: item.id)
  getDisplayLabel = (item) => item.name, // Optional: Function to extract display label (default: item.name)
  getCheckedStatus = (item) => selectedItems.includes(item), // Optional: Function to check selection status (default: includes check)
  showChips = true, // Optional: Show selected items as chips (default: true)
  onRemoveChip, // Optional: Custom callback for chip removal
  sx = {}, // Optional: Additional MUI sx styles (default: empty object)
  width = "100%", // Optional: Component width (default: "100%")
  maxDropdownHeight = 300, // Optional: Maximum dropdown height in pixels (default: 300)
  placeholder = "Select options", // Optional: Placeholder text (default: "Select options")

  showSelectedCount = true, // Optional: Show selected count in field (default: true)
  showSelectedLabel = true, // Optional: Show label above chips (default: true)
  chipProps = {}, // Optional: Additional props for Chip components (default: empty object)
  selectProps = {}, // Optional: Additional props for Select component (default: empty object)
  textFieldProps = {}, // Optional: Additional props for search TextField (default: empty object)
}) => {
  /**
   * @hook useTheme
   * @description Accesses the current MUI theme object
   * @type {Object} theme - MUI theme object containing color palette, breakpoints, etc.
   */
  const theme = useTheme();

  /**
   * @hook useMediaQuery
   * @description Detects if current viewport is mobile size (sm breakpoint or smaller)
   * @type {boolean} isMobile - True if viewport width is below sm breakpoint
   */
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  /**
   * @ref selectRef
   * @description Reference to the Select component DOM element
   * @type {React.RefObject<HTMLDivElement>}
   * @usage Used for programmatically blurring/controlling the select element
   */
  const selectRef = React.useRef(null);

  /**
   * @constant selectedCount
   * @description Number of currently selected items
   * @type {number}
   * @calculation selectedItems.length (or 0 if selectedItems is null/undefined)
   */
  const selectedCount = selectedItems?.length || 0;

  /**
   * @memo sortedUnselectedItems
   * @description Unselected items sorted alphabetically by display label
   * @type {Array<Object>}
   * @dependencies [items, getDisplayLabel, getCheckedStatus]
   *
   * @steps
   * 1. Filter items to get only unselected items using getCheckedStatus
   * 2. Sort unselected items alphabetically using localeCompare on display labels
   * 3. Memoized to prevent re-sorting on every render
   */
  const sortedUnselectedItems = React.useMemo(() => {
    // Filter out selected items to get only unselected ones
    const unselected = items.filter((item) => !getCheckedStatus(item));

    // Sort unselected items alphabetically by their display label
    return unselected.sort(
      (a, b) => getDisplayLabel(a).localeCompare(getDisplayLabel(b)) // Case-sensitive string comparison
    );
  }, [items, getDisplayLabel, getCheckedStatus]); // Recompute when items, label extractor, or selection status changes

  /**
   * @memo selectedItemsInOrder
   * @description Selected items in their original selection order (not sorted)
   * @type {Array<Object>}
   * @dependencies [selectedItems]
   *
   * @note
   * - Returns selectedItems as-is to preserve selection order
   * - Important for chip display where users expect to see items in selection order
   * - Memoized to prevent unnecessary re-renders
   */
  const selectedItemsInOrder = React.useMemo(() => {
    return selectedItems; // Return selected items without sorting
  }, [selectedItems]); // Recompute only when selectedItems changes

  /**
   * @memo sortedItemsForDropdown
   * @description Combined list of selected items (first) and sorted unselected items (last)
   * @type {Array<Object>}
   * @dependencies [items, getCheckedStatus, sortedUnselectedItems]
   *
   * @logic
   * 1. Selected items appear first in their selection order
   * 2. Unselected items appear last in alphabetical order
   * 3. This ordering helps users easily find and deselect items
   */
  const sortedItemsForDropdown = React.useMemo(() => {
    // Filter items to get only selected items
    const selected = items.filter((item) => getCheckedStatus(item));

    // Get already sorted unselected items
    const unselected = sortedUnselectedItems;

    // Combine selected (first) with sorted unselected (last)
    return [...selected, ...unselected];
  }, [items, getCheckedStatus, sortedUnselectedItems]); // Recompute when dependencies change

  /**
   * @memo filteredItems
   * @description Items filtered based on search text (case-insensitive)
   * @type {Array<Object>}
   * @dependencies [sortedItemsForDropdown, searchText, getDisplayLabel]
   *
   * @filtering
   * - If searchText is empty, returns all items
   * - If searchText exists, filters items where display label includes search text
   * - Case-insensitive comparison (both converted to lowercase)
   * - Applied to the pre-sorted dropdown items list
   */
  const filteredItems = React.useMemo(() => {
    // If no search text, return all items without filtering
    if (!searchText) return sortedItemsForDropdown;

    // Filter items based on search text
    return sortedItemsForDropdown.filter((item) =>
      // Check if display label includes search text (case-insensitive)
      getDisplayLabel(item).toLowerCase().includes(searchText.toLowerCase())
    );
  }, [sortedItemsForDropdown, searchText, getDisplayLabel]); // Recompute when dependencies change

  /**
   * @function renderSelectedCount
   * @description Renders the display value inside the select field
   * Shows either placeholder text or selected count based on configuration
   *
   * @returns {JSX.Element} Typography component with appropriate text
   *
   * @logic
   * 1. If showSelectedCount is false OR no items selected: show placeholder
   * 2. Otherwise: show selected count with proper pluralization
   *
   * @styling
   * - Placeholder: Uses text.secondary color for subtle appearance
   * - Count: Uses noWrap to prevent text overflow with ellipsis
   */
  const renderSelectedCount = () => {
    // Condition 1: Don't show count OR no items selected -> show placeholder
    if (!showSelectedCount || selectedCount === 0) {
      return (
        <Typography variant="body2" color="text.secondary">
          {placeholder}
        </Typography>
      );
    }

    // Condition 2: Show selected count
    return (
      <Typography variant="body2" noWrap>
        {selectedCount} {selectedCount === 1 ? "selected" : "selected"}
      </Typography>
    );
  };

  /**
   * @function handleChipDelete
   * @description Handles deletion/removal of a chip (selected item)
   *
   * @param {Object} item - The item to remove from selection
   * @param {Event} event - The click event that triggered deletion
   *
   * @logic
   * 1. Stops event propagation to prevent triggering parent click events
   * 2. If onRemoveChip callback provided, calls it with the item
   * 3. Otherwise, calls onToggle with isChecked=true (to uncheck/deselect)
   *
   * @note
   * - onRemoveChip allows parent to override default removal behavior
   * - Default behavior uses onToggle to maintain consistency with dropdown interaction
   */
  const handleChipDelete = (item, event) => {
    // Prevent event from bubbling up to parent elements
    event?.stopPropagation();

    // Check if custom removal handler is provided
    if (onRemoveChip) {
      // Use custom removal handler
      onRemoveChip(item);
    } else if (onToggle) {
      // Default: toggle item to unchecked state (deselect)
      onToggle(item, true);
    }
  };

  /**
   * @function handleClearAll
   * @description Clears all selected items (removes all chips)
   *
   * @logic
   * 1. Checks if there are selected items and onToggle callback exists
   * 2. Calls onToggle for each selected item with isChecked=true (deselect)
   *
   * @note
   * - This function is called from the "Clear all" link
   * - Only visible when more than 3 items are selected
   */
  const handleClearAll = () => {
    // Check if there are items to clear and toggle callback exists
    if (selectedItems.length > 0 && onToggle) {
      // Deselect all selected items by calling onToggle for each
      selectedItems.forEach((item) => onToggle(item, true));
    }
  };

  /**
   * @returns {JSX.Element} The rendered MultiSearchableSelect component
   *
   * @structure
   * 1. Root Box container with responsive width
   * 2. FormControl with error state and disabled handling
   * 3. Select component with dropdown menu
   * 4. Optional chip display below select field
   */
  return (
    /**
     * Root container Box
     * @description Wraps the entire component for layout control
     * @styles
     * - width: Custom width from props (default: "100%")
     * - maxWidth: Ensures component doesn't exceed container width
     * - ...sx: Spreads additional custom styles from props
     */
    <Box
      sx={{
        width: width, // Sets width from props
        maxWidth: "100%", // Ensures responsive behavior
        ...sx, // Spreads additional custom styles
      }}
    >
      {/**
       * FormControl wrapper
       * @description MUI form control that manages label, error state, and disabled state
       * @props
       * - error: Applies error styling when true
       * - fullWidth: Takes full width of parent container
       * - disabled: Disables all child form elements when true
       * @styles
       * - mb: Adds bottom margin only when chips are shown and items are selected
       */}
      <FormControl
        error={error} // Applies error styling
        fullWidth // Takes full width
        disabled={disabled} // Disables when true
        sx={{
          mb: showChips && selectedCount > 0 ? 1 : 0, // Bottom margin: 1 when chips shown, 0 otherwise
        }}
      >
        {/**
         * InputLabel for the select field
         * @description Dynamic label that adjusts position based on selection
         * @props
         * - shrink: Controls label shrinkage (shrinks when items selected)
         * @styles
         * - backgroundColor: Paper background to cover underlying content
         * - px: Horizontal padding for better visual appearance
         * - transform: Dynamic transformation based on selection state
         *   - Selected: Label moves up and shrinks (Material-UI standard)
         *   - Not selected: Label stays in placeholder position
         */}
        <InputLabel
          shrink={selectedCount > 0} // Shrink label when items are selected
          sx={{
            backgroundColor: theme.palette.background.paper, // Matches background to prevent overlap
            px: 0.5, // Horizontal padding (0.5 * 8px = 4px)
            transform:
              selectedCount > 0
                ? "translate(14px, -9px) scale(0.75)" // Shrunk position when selected
                : "translate(14px, 20px) scale(1)", // Normal position when empty
          }}
        >
          {label} {/* Renders the label text */}
        </InputLabel>

        {/**
         * Select component
         * @description MUI Select component configured for multi-selection
         * @props
         * - multiple: Enables multiple selection mode
         * - value: Current selected values
         * - label: Label for accessibility
         * - renderValue: Custom function to render display value
         * - ref: Reference to select DOM element
         * - onClose: Callback when dropdown closes (clears search)
         * - displayEmpty: Shows placeholder when no value selected
         * - ...selectProps: Additional select props from parent
         */}
        <Select
          multiple // Enables multiple item selection
          value={selectedItems} // Current selected items array
          label={label} // Label for accessibility (matches InputLabel)
          renderValue={renderSelectedCount} // Custom render function for display value
          ref={selectRef} // Reference for programmatic control
          /**
           * MenuProps configuration
           * @description Customizes the dropdown menu behavior and appearance
           */
          MenuProps={{
            /**
             * PaperProps: Styles for the dropdown paper container
             */
            getContentAnchorEl: null,
            PaperProps: {
              sx: {
                mt: 1,
                maxHeight: maxDropdownHeight, // Maximum height from props
                overflow: "auto", // Enables scrolling when content exceeds height
                ...scrollbarStyles, // Applies custom scrollbar styles
                [theme.breakpoints.down("sm")]: {
                  // Mobile responsive adjustment
                  maxHeight: Math.min(maxDropdownHeight, 250), // Lower max height on mobile
                },
              },
            },
            /**
             * MenuListProps: Styles for the menu list container
             */
            MenuListProps: {
              sx: {
                py: 0, // No vertical padding
                ...scrollbarStyles, // Applies scrollbar styles to menu list
              },
            },
            /**
             * anchorOrigin: Dropdown positioning relative to anchor
             */
            anchorOrigin: {
              vertical: "bottom", // Positions dropdown below select field
              horizontal: "left", // Aligns left edge with select field
            },
            /**
             * transformOrigin: Dropdown transform origin point
             */
            transformOrigin: {
              vertical: "top", // Transforms from top edge
              horizontal: "left", // Transforms from left edge
            },
          }}
          onClose={() => onSearchChange("")} // Clears search when dropdown closes
          displayEmpty // Shows placeholder when no value selected
          /**
           * Custom styles for Select component
           */
          sx={{
            "& .MuiSelect-select": {
              // Targets the select input element
              overflow: "hidden", // Hides overflow content
              textOverflow: "ellipsis", // Shows ellipsis for overflow text
              whiteSpace: "nowrap", // Prevents text wrapping
              pr: 6, // Right padding for icon space (6 * 8px = 48px)
            },
          }}
          {...selectProps} // Spreads additional select props
        >
          {/**
           * Search Bar Container
           * @description Sticky search bar at top of dropdown
           * @styles
           * - position: sticky - Stays at top while scrolling
           * - top: 0 - Positions at top of container
           * - background: white - Solid background for readability
           * - zIndex: 10 - Ensures it stays above other content
           * - borderBottom: Adds separator between search and list
           * - backdropFilter: Adds blur effect for modern look
           */}

          {/**
           * Dropdown Menu Items
           * @description Conditionally renders either "no results" message or filtered items
           */}
          {filteredItems.length === 0 ? (
            /**
             * No Results MenuItem
             * @description Displayed when no items match search or no items available
             */
            <MenuItem disabled sx={{ py: 2 }}>
              {" "}
              {/* Disabled and with vertical padding */}
              <ListItemText
                primary={
                  searchText ? "No matches found" : "No options available" // Contextual message
                }
                primaryTypographyProps={{
                  align: "center", // Center aligned text
                  color: "text.secondary", // Subtle secondary color
                }}
              />
            </MenuItem>
          ) : (
            /**
             * Filtered Items List
             * @description Renders all filtered items as selectable MenuItems
             */
            filteredItems.map((item) => {
              // Determine if current item is selected
              const isChecked = getCheckedStatus(item);
              // Get display label for the item
              const displayLabel = getDisplayLabel(item);

              return (
                /**
                 * Individual MenuItem
                 * @description Clickable menu item representing a selectable option
                 * @props
                 * - key: Unique key from getValueKey
                 * - value: Item object as value
                 * - onClick: Handles selection/deselection
                 * - dense: Compact spacing
                 */
                <MenuItem
                  key={getValueKey(item)} // Unique React key
                  value={item} // Item object as value
                  onClick={(e) => {
                    e.stopPropagation(); // Prevents event bubbling
                    onToggle(item, isChecked); // Toggles selection state
                  }}
                  dense // Compact menu item
                  /**
                   * Custom styles for MenuItem
                   * @styles
                   * - backgroundColor: Different background for selected items
                   * - &:hover: Different hover states for selected vs unselected
                   * - py: Vertical padding
                   * - minHeight: auto - Allows natural height
                   */
                  sx={{
                    backgroundColor: isChecked ? "action.selected" : "inherit", // Selected: highlighted
                    "&:hover": {
                      backgroundColor: isChecked
                        ? "action.selectedHover" // Selected hover: different shade
                        : "action.hover", // Unselected hover: default
                    },
                    py: 1, // Vertical padding: 1 * 8px = 8px
                    minHeight: "auto", // Natural height
                  }}
                >
                  {/**
                   * ListItemText for menu item content
                   * @description Displays the item label with appropriate styling
                   */}
                  <ListItemText
                    primary={displayLabel} // The display label text
                    primaryTypographyProps={{
                      variant: "body2", // Smaller text variant
                      fontWeight: isChecked ? 600 : 400, // Bold when selected
                      color: isChecked ? "primary.main" : "text.primary", // Primary color when selected
                      noWrap: true, // Prevents text wrapping
                      title: displayLabel, // Tooltip for overflow text
                    }}
                  />
                </MenuItem>
              );
            })
          )}
        </Select>

        {/**
         * Error Message Display
         * @description Shows error message when error prop is true
         * Conditionally rendered only when error is true and errorMessage is not empty
         */}
        {error && errorMessage && (
          <FormHelperText
            error // Applies error styling
            sx={{
              mx: 0, // No horizontal margin
              display: "flex", // Flex display for alignment
              alignItems: "center", // Center vertical alignment
            }}
          >
            {errorMessage} {/* Error message text */}
          </FormHelperText>
        )}
      </FormControl>

      {/**
       * Chip Display Section
       * @description Displays selected items as chips below the select field
       * Conditionally rendered only when showChips is true and items are selected
       */}
      {showChips && selectedCount > 0 && (
        <Box sx={{ mt: 1.5 }}>
          {" "}
          {/* Container with top margin */}
          {/**
           * Selected Items Label and Clear All Link
           * @description Header section for chips with optional "Clear all" link
           * Conditionally rendered when showSelectedLabel is true
           */}
          {showSelectedLabel && (
            <Box
              sx={{
                display: "flex", // Flex layout
                justifyContent: "space-between", // Space between label and clear link
                alignItems: "center", // Vertical center alignment
                mb: 0.5, // Bottom margin: 0.5 * 8px = 4px
              }}
            >
              {/* Selected items count label */}
              <Typography variant="caption" color="text.secondary">
                Selected items ({selectedCount}):
              </Typography>

              {/* Clear all link - only shown when more than 3 items selected */}
              {selectedCount > 3 && (
                <Typography
                  variant="caption"
                  color="primary"
                  sx={{
                    cursor: "pointer", // Pointer cursor on hover
                    "&:hover": {
                      textDecoration: "underline", // Underline on hover
                      fontWeight: "bold", // Slightly bolder on hover
                    },
                  }}
                  onClick={handleClearAll} // Click handler for clearing all
                >
                  Clear all
                </Typography>
              )}
            </Box>
          )}
          {/**
           * Chips Container
           * @description Scrollable container for selected item chips
           * @props
           * - direction: row - Horizontal layout
           * - spacing: 1 - Space between chips
           * - flexWrap: wrap - Allows wrapping to next line
           * - useFlexGap: Uses flex gap for spacing (modern approach)
           */}
          <Stack
            direction="row" // Horizontal layout
            spacing={1} // Space between chips: 1 * 8px = 8px
            flexWrap="wrap" // Allows wrapping
            useFlexGap // Uses flex gap property
            sx={{
              gap: 0.75, // Gap between chips: 0.75 * 8px = 6px
              maxHeight: isMobile ? 100 : 120, // Responsive max height
              overflowY: "auto", // Vertical scrolling when chips exceed height
              pr: 1, // Right padding for scrollbar space
              ...scrollbarStyles, // Applies custom scrollbar styles
            }}
          >
            {/**
             * Chip Rendering
             * @description Maps selected items to Chip components in selection order
             */}
            {selectedItemsInOrder.map((item) => (
              <Chip
                key={getValueKey(item)} // Unique key for each chip
                label={getDisplayLabel(item)} // Chip label text
                size="small" // Small chip size
                onDelete={(event) => handleChipDelete(item, event)} // Delete handler
                deleteIcon={<CancelIcon />} // Delete icon component
                /**
                 * Custom chip styles
                 * @styles
                 * - maxWidth: 100% - Prevents overflow
                 * - .MuiChip-label: Styles for chip label
                 * - .MuiChip-deleteIcon: Styles for delete icon
                 * - ...chipProps?.sx: Additional chip styles from props
                 */
                sx={{
                  maxWidth: "100%", // Prevents chip from exceeding container
                  "& .MuiChip-label": {
                    // Targets the chip label
                    overflow: "hidden", // Hides overflow
                    textOverflow: "ellipsis", // Ellipsis for overflow text
                    whiteSpace: "nowrap", // Prevents text wrapping
                    pr: 0.5, // Right padding for delete icon space
                  },
                  "& .MuiChip-deleteIcon": {
                    // Targets the delete icon
                    color: "inherit", // Inherits chip color
                    opacity: 0.7, // Slightly transparent
                    fontSize: "16px", // Icon size
                    margin: 0, // No margin
                    "&:hover": {
                      // Hover state
                      opacity: 1, // Full opacity
                      color: "error.main", // Error color on hover
                    },
                  },
                  ...chipProps?.sx, // Spreads additional chip styles
                }}
                {...chipProps} // Spreads additional chip props
              />
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
};

/**
 * Default export of MultiSearchableSelect component
 *
 * @exports MultiSearchableSelect
 * @default
 * @description The main component export for use in other modules
 */
export default MultiSearchableSelect;
