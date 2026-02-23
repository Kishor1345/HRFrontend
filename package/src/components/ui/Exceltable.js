/**
 * ---------------------------------------------------------------------------
 * @file            CommonDataTable.jsx
 * @fileoverview    A comprehensive, reusable data table component with CRUD operations,
 *                  Excel import/export, search, sort, pagination, and inline editing.
 *                  Supports various input types including single/multi-select dropdowns.
 * @purpose         Provides a feature-rich data table component for managing tabular data
 *                  with advanced Excel integration capabilities for enterprise applications.
 * @author          Susmitha
 * @date            05-01-2026
 * @version         1.0.0
 * ---------------------------------------------------------------------------
 *
 * @component CommonDataTable
 *
 * @description
 * This component provides a fully-featured data table with the following capabilities:
 * - CRUD operations (Create, Read, Update, Delete) with inline editing
 * - Excel export with dropdown validation and read-only column protection
 * - Excel import with data validation and preview
 * - Search functionality across all columns
 * - Sorting by column (ascending/descending)
 * - Pagination with customizable rows per page
 * - Support for various input types: text, single-select, multi-select
 * - Custom validation for form fields
 * - Responsive design with Material-UI components
 * - SweetAlert2 integration for user notifications
 *
 * @features
 * ✅ Inline row editing with save/cancel
 * ✅ Excel export with dropdown validation lists
 * ✅ Excel import with data validation
 * ✅ Column-specific search for dropdowns
 *  Sorting by any column
 *  Pagination with first/last page navigation
 *  Customizable columns and form fields
 *  Support for single and multi-select dropdowns
 *  Read-only column identification in Excel export
 *  Custom validation function support
 *  Error handling with user-friendly messages
 *  Responsive table layout
 *
 * @props
 * @property {Array<Object>} [columns=[]] - Column configuration array
 * @property {Array<Object>} [data=[]] - Initial table data array
 * @property {boolean} [searchable=true] - Enable global search functionality
 * @property {string} [color="#2563EB"] - Primary color for UI elements (buttons, headers)
 * @property {Array<Object>} [formFields=[]] - Form field configuration for inline editing
 * @property {Function} [onSubmit] - Callback function when form is submitted
 * @property {boolean} [showAddButton=true] - Display "Add" button for new rows
 * @property {string} [error=null] - Error message to display above table
 * @property {string} [emptyMessage=null] - Custom message when table has no data
 * @property {boolean} [enableActions=true] - Show action column with edit/delete buttons
 * @property {Function} [onDelete] - Callback when delete action is performed
 * @property {boolean} [showUploadButton=false] - Show Excel upload button
 * @property {boolean} [showExportButton=false] - Show Excel export button
 * @property {Function} [onUpload] - Callback when Excel file is uploaded
 * @property {string} [uploadButtonLabel="Upload Template "] - Text for upload button
 * @property {string} [exportButtonLabel="Download Template"] - Text for export button
 * @property {string} [uploadAcceptedFormats=".xlsx, .xls, .csv"] - Allowed file types for upload
 * @property {Object} [dropdownValues={}] - Predefined dropdown values for columns
 * @property {Function} [customValidation=null] - Custom validation function for form data
 * @property {string} [headerColor="#2563EB"] - Color for dialog headers
 * @property {Function} [onDataUpload=null] - Callback when data is uploaded via Excel
 * @property {string} [uploadInstructions="Upload Excel file with modified data"] - Instructions for upload dialog
 * @property {Function} [fetchDropdownValues=null] - Async function to fetch dropdown values from API
 * @property {Function} [onAddClick=null] - Callback when add button is clicked
 * @property {Function} [onEditClick] - Callback when edit button is clicked
 * @property {string} [excelFileName="table_data"] - Default name for exported Excel file
 *
 * @returns {JSX.Element} Rendered CommonDataTable component
 *
 * @example
 * // Basic usage with inline editing
 * <CommonDataTable
 *   columns={[
 *     { id: 'name', label: 'Name', type: 'text' },
 *     { id: 'category', label: 'Category', type: 'singleSelect' }
 *   ]}
 *   data={users}
 *   formFields={[
 *     { id: 'name', label: 'Name', type: 'text' },
 *     { id: 'category', label: 'Category', type: 'singleSelect', options: categories }
 *   ]}
 *   onSubmit={(data) => console.log('Submitted:', data)}
 * />
 *
 * @example
 * // With Excel import/export
 * <CommonDataTable
 *   columns={columns}
 *   data={products}
 *   showUploadButton={true}
 *   showExportButton={true}
 *   onUpload={(data) => handleExcelUpload(data)}
 *   onDelete={(index) => handleDeleteProduct(index)}
 *   excelFileName="products_inventory"
 * />
 *
 * @dependencies
 * - React: Core UI library
 * - Material-UI: Component library
 * - ExcelJS: Excel file generation
 * - XLSX: Excel file parsing
 * - file-saver: File download utility
 * - sweetalert2: User notifications
 *
 * @requires
 * - @mui/material: ^5.0.0
 * - @mui/icons-material: ^5.0.0
 * - exceljs: ^4.3.0
 * - xlsx: ^0.18.5
 * - file-saver: ^2.0.5
 * - sweetalert2: ^11.0.0
 * - src/components/ui/Button: Custom button component
 * - ./SearchableSelect: Single select dropdown component
 * - ./MultiSearchableSelect: Multi-select dropdown component
 *
 * @notes
 * - The component uses controlled state for all data operations
 * - Excel export includes dropdown validation for non-numeric columns
 * - Read-only columns are automatically detected and protected in Excel
 * - All dropdown values are cached to prevent repeated API calls
 * - The component supports both internal and external state management
 */

// ====================================================================================
// IMPORTS SECTION
// ====================================================================================

// React core library imports with individual hooks for better tree-shaking
import React, {
  useState, // Hook for managing component state
  useEffect, // Hook for side effects and lifecycle events
  useMemo, // Hook for memoizing expensive calculations
  useRef, // Hook for creating references to DOM elements
  useCallback, // Hook for memoizing callback functions
} from "react";

// Material-UI component imports - grouped by functionality for better organization
import {
  // Layout and container components
  Box, // Versatile container component for layout
  Stack, // Stack layout component for arranging items

  // Table components for data display
  Table, // Main table container component
  TableBody, // Container for table body rows
  TableCell, // Individual table cell component
  TableContainer, // Wrapper for table with scroll capabilities
  TableHead, // Container for table header row
  TableRow, // Individual table row component
  TableSortLabel, // Sortable table header label component

  // Typography components for text display
  Typography, // Text component with variant support

  // Input components for user interaction
  TextField, // Text input field component

  // Button components for user actions
  IconButton, // Button that displays only an icon
  Button, // Standard button component with text

  // Feedback and dialog components
  Tooltip, // Tooltip for displaying information on hover
  Dialog, // Modal dialog component
  DialogTitle, // Title section of dialog
  DialogContent, // Content area of dialog
  DialogActions, // Action buttons section of dialog
  Alert, // Alert component for notifications
  LinearProgress, // Linear progress indicator
} from "@mui/material";

// Material-UI icon imports - using individual icons for better bundle optimization
import {
  FirstPage, // Icon for navigating to first page
  LastPage, // Icon for navigating to last page
  ChevronLeft, // Icon for navigating to previous page
  ChevronRight, // Icon for navigating to next page
  ErrorOutline, // Icon for error states
  Edit, // Icon for edit action
  Delete, // Icon for delete action
  Save, // Icon for save action
  Clear, // Icon for cancel/clear action
  UploadFile, // Icon for file upload
  Download, // Icon for file download
  CloudUpload, // Icon for cloud upload
} from "@mui/icons-material";

// Custom component imports from project structure
import { AddButton } from "src/components/ui/Button"; // Custom add button component with styling

// Third-party library imports for enhanced functionality
import Swal from "sweetalert2"; // SweetAlert2 for beautiful alert dialogs

// Local component imports for dropdown functionality
import SearchableSelect from "./SearchableSelect"; // Single-select dropdown component
import MultiSearchableSelect from "./MultiSearchableSelect"; // Multi-select dropdown component

// Excel and file handling library imports
import * as XLSX from "xlsx"; // SheetJS library for reading/writing Excel files
import ExcelJS from "exceljs"; // ExcelJS library for creating Excel files with advanced features
import { saveAs } from "file-saver"; // FileSaver.js for client-side file saving
import { styled } from "@mui/material/styles"; // MUI styled API for custom styled components

// ====================================================================================
// STYLED COMPONENTS
// ====================================================================================

/**
 * @description Visually hidden file input component for accessibility
 * @component VisuallyHiddenInput
 *
 * This component creates a file input that is accessible to screen readers
 * but visually hidden from sighted users. It's used for the file upload
 * functionality triggered by a styled button.
 *
 * @style
 * - Uses CSS clip and clip-path to hide the element visually
 * - Maintains 1px dimensions to keep it in the DOM
 * - Uses absolute positioning to avoid affecting layout
 * - Sets white-space to nowrap to prevent text wrapping
 *
 * @accessibility
 * - Screen readers can still access and announce the file input
 * - Keyboard navigation still works with the hidden input
 * - ARIA attributes can be added to the parent button for better accessibility
 */
const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)", // CSS clip property to hide the element
  clipPath: "inset(50%)", // Modern clip-path for better browser support
  height: 1, // Minimal height to keep element in DOM
  overflow: "hidden", // Hide any overflow content
  position: "absolute", // Position absolutely to not affect layout
  bottom: 0, // Position at bottom of container
  left: 0, // Position at left of container
  whiteSpace: "nowrap", // Prevent text from wrapping
  width: 1, // Minimal width to keep element in DOM
});

// ====================================================================================
// MAIN COMPONENT DEFINITION
// ====================================================================================

/**
 * CommonDataTable Component
 *
 * @component
 * @param {Object} props - Component properties object
 * @param {Array<Object>} [props.columns=[]] - Column configuration array
 * @param {Array<Object>} [props.data=[]] - Initial table data array
 * @param {boolean} [props.searchable=true] - Enable search functionality
 * @param {string} [props.color="#2563EB"] - Primary color for UI elements
 * @param {Array<Object>} [props.formFields=[]] - Form field configuration for editing
 * @param {Function} [props.onSubmit] - Callback for form submission
 * @param {boolean} [props.showAddButton=true] - Show add new row button
 * @param {string} [props.error=null] - Error message to display
 * @param {string} [props.emptyMessage=null] - Custom message when no data
 * @param {boolean} [props.enableActions=true] - Enable action buttons (edit/delete)
 * @param {Function} [props.onDelete] - Callback for delete action
 * @param {boolean} [props.showUploadButton=false] - Show Excel upload button
 * @param {boolean} [props.showExportButton=false] - Show Excel export button
 * @param {Function} [props.onUpload] - Callback for Excel upload
 * @param {string} [props.uploadButtonLabel="Upload Template "] - Upload button text
 * @param {string} [props.exportButtonLabel="Download Template"] - Export button text
 * @param {string} [props.uploadAcceptedFormats=".xlsx, .xls, .csv"] - Accepted file formats
 * @param {Object} [props.dropdownValues={}] - Predefined dropdown values
 * @param {Function} [props.customValidation=null] - Custom validation function
 * @param {string} [props.headerColor="#2563EB"] - Header color for dialogs
 * @param {Function} [props.onDataUpload=null] - Callback for data upload
 * @param {string} [props.uploadInstructions="Upload Excel file with modified data"] - Upload instructions
 * @param {Function} [props.fetchDropdownValues=null] - Function to fetch dropdown values
 * @param {Function} [props.onAddClick=null] - Callback for add button click
 * @param {Function} [props.onEditClick] - Callback for edit button click
 * @param {string} [props.excelFileName="table_data"] - Default Excel file name
 * @returns {JSX.Element} Rendered CommonDataTable component
 */
const CommonDataTable = ({
  // Destructure all props with default values
  columns = [], // Column configuration array - defines table structure
  data = [], // Initial data array - table content
  searchable = true, // Boolean flag to enable/disable search functionality
  color = "#2563EB", // Primary color for buttons, headers, and highlights
  formFields = [], // Form field definitions for inline editing
  onSubmit, // Callback function triggered when form is submitted
  showAddButton = true, // Boolean to show/hide the add button
  error = null, // Error message string or null if no error
  emptyMessage = null, // Custom message to display when table is empty
  enableActions = true, // Boolean to enable/disable the actions column
  onDelete, // Callback function triggered when delete action is performed
  showUploadButton = false, // Boolean to show/hide Excel upload button
  showExportButton = false, // Boolean to show/hide Excel export button
  onUpload, // Callback function triggered when Excel file is uploaded
  uploadButtonLabel = "Upload Template ", // Text label for upload button
  exportButtonLabel = "Download Template", // Text label for export button
  uploadAcceptedFormats = ".xlsx, .xls, .csv", // Comma-separated list of accepted file formats
  dropdownValues = {}, // Object containing predefined dropdown values for columns
  customValidation = null, // Custom validation function for form data
  headerColor = "#2563EB", // Color for dialog headers and accents
  onDataUpload = null, // Callback function for data upload completion
  uploadInstructions = "Upload Excel file with modified data", // Instructions shown in upload dialog
  fetchDropdownValues = null, // Async function to fetch dropdown values from API
  onAddClick = null, // Callback function triggered when add button is clicked
  onEditClick, // Callback function triggered when edit button is clicked
  excelFileName = "table_data", // Default filename for exported Excel files
}) => {
  // ====================================================================================
  // STATE DECLARATIONS
  // ====================================================================================

  /**
   * @state tableData
   * @type {Array<Object>}
   * @description Holds the current table data. This is the internal state that
   * represents the rows displayed in the table. It's initialized with the
   * external data prop and can be modified through CRUD operations.
   */
  const [tableData, setTableData] = useState(data);

  /**
   * @state searchTerm
   * @type {string}
   * @description Stores the current search query entered by the user.
   * Used to filter table data based on text matching across all columns.
   */
  const [searchTerm, setSearchTerm] = useState("");

  /**
   * @state sortConfig
   * @type {Object}
   * @property {string} key - The column ID currently being sorted
   * @property {string} direction - Sort direction: "asc" or "desc"
   * @description Stores the current sort configuration for the table.
   * Determines which column is sorted and in which direction.
   */
  const [sortConfig, setSortConfig] = useState({ key: "", direction: "asc" });

  /**
   * @state page
   * @type {number}
   * @description Current page index for pagination (0-based).
   * Controls which slice of data is currently displayed.
   */
  const [page, setPage] = useState(0);

  /**
   * @state rowsPerPage
   * @type {number}
   * @constant
   * @description Number of rows to display per page.
   * Currently fixed at 10 but could be made configurable.
   */
  const [rowsPerPage] = useState(10);

  /**
   * @state editingRowIndex
   * @type {number|null}
   * @description Index of the row currently being edited.
   * null means no row is in edit mode. This is a global index
   * across all pages, not just the current page.
   */
  const [editingRowIndex, setEditingRowIndex] = useState(null);

  /**
   * @state editValues
   * @type {Object}
   * @description Stores the current values of the row being edited.
   * This object maps column IDs to their current values during editing.
   */
  const [editValues, setEditValues] = useState({});

  /**
   * @state editValuesValidate
   * @type {Object}
   * @property {string} label - Validation label for the field
   * @property {string} data - Validation data for the field
   * @description Stores validation information for form fields.
   * Used to validate user input before saving.
   */
  const [editValuesValidate, setEditValuesValidate] = useState({
    label: "",
    data: "",
  });

  /**
   * @state searchInputs
   * @type {Object}
   * @description Stores search terms for individual dropdown columns.
   * This allows each dropdown to have its own independent search filter.
   */
  const [searchInputs, setSearchInputs] = useState({});

  /**
   * @state newRowMode
   * @type {boolean}
   * @description Flag indicating whether the table is in "add new row" mode.
   * When true, shows an empty row at the bottom for adding new data.
   */
  const [newRowMode, setNewRowMode] = useState(false);

  /**
   * @state uploadDialogOpen
   * @type {boolean}
   * @description Controls the visibility of the Excel upload dialog.
   * When true, the modal dialog for uploading Excel files is displayed.
   */
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  /**
   * @state uploadedFile
   * @type {File|null}
   * @description Reference to the file selected for upload.
   * Contains metadata about the uploaded Excel file.
   */
  const [uploadedFile, setUploadedFile] = useState(null);

  /**
   * @state uploadedData
   * @type {Array<Object>}
   * @description Parsed data from the uploaded Excel file.
   * Contains the structured data ready for import into the table.
   */
  const [uploadedData, setUploadedData] = useState([]);

  /**
   * @state uploadError
   * @type {string}
   * @description Error message for upload failures.
   * Displayed in the upload dialog when file processing fails.
   */
  const [uploadError, setUploadError] = useState("");

  /**
   * @state uploading
   * @type {boolean}
   * @description Flag indicating whether a file upload is in progress.
   * When true, shows loading indicators and disables upload actions.
   */
  const [uploading, setUploading] = useState(false);

  /**
   * @state uploadSuccess
   * @type {boolean}
   * @description Flag indicating successful file upload and parsing.
   * When true, enables the confirmation button in the upload dialog.
   */
  const [uploadSuccess, setUploadSuccess] = useState(false);

  /**
   * @state previewData
   * @type {Array<Object>}
   * @description Preview of the uploaded data (first 5 rows).
   * Shown in the upload dialog to give users a preview before confirming.
   */
  const [previewData, setPreviewData] = useState([]);

  /**
   * @ref fileInputRef
   * @type {React.RefObject<HTMLInputElement>}
   * @description Reference to the hidden file input element.
   * Used to programmatically trigger file selection and reset the input.
   */
  const fileInputRef = useRef(null);

  /**
   * @state allDropdownValues
   * @type {Object}
   * @description Cache of all dropdown values fetched from API.
   * Keyed by column ID, contains arrays of dropdown options.
   */
  const [allDropdownValues, setAllDropdownValues] = useState({});

  /**
   * @state loadingDropdowns
   * @type {Object}
   * @description Loading states for dropdown value fetching.
   * Keyed by column ID, contains boolean indicating loading status.
   */
  const [loadingDropdowns, setLoadingDropdowns] = useState({});

  // ====================================================================================
  // EFFECT HOOKS
  // ====================================================================================

  /**
   * @effect Sync external data
   * @description Synchronizes the internal tableData state with the external data prop.
   * This ensures that when the parent component updates the data prop,
   * the table displays the new data.
   *
   * @listens data
   * @dependencies [data] - Re-runs when the data prop changes
   *
   * @operation
   * 1. Receives new data from parent component via props
   * 2. Updates internal tableData state to match external data
   * 3. Triggers re-render with updated data
   */
  useEffect(() => {
    setTableData(data); // Update internal state with external data
  }, [data]); // Dependency: data prop

  /**
   * @effect Fetch dropdown values
   * @description Fetches dropdown values for all columns that have dropdown sources.
   * This effect runs once on mount and whenever columns, data, or the fetch function changes.
   * It prevents duplicate API calls by caching fetched values.
   *
   * @listens columns, data, fetchDropdownValues
   * @dependencies [columns, data, fetchDropdownValues] - Re-runs when these change
   *
   * @async
   * @operation
   * 1. Checks if fetchDropdownValues function is provided
   * 2. Iterates through all columns
   * 3. For each column with dropdownSource and not already fetched:
   *    a. Sets loading state for the column
   *    b. Calls fetchDropdownValues with column ID and source
   *    c. Stores valid results or empty array on error
   *    d. Clears loading state
   * 4. Updates allDropdownValues state with fetched data
   *
   * @errorHandling
   * - Empty array on API error
   * - No fallback to table data (explicit configuration only)
   */
  useEffect(() => {
    /**
     * @function fetchAllDropdowns
     * @async
     * @description Inner async function to fetch all dropdown values
     */
    const fetchAllDropdowns = async () => {
      // Early return if no fetch function provided
      if (!fetchDropdownValues) {
        return;
      }

      // Create a copy of existing dropdown values to modify
      const newDropdownValues = { ...allDropdownValues };

      // Iterate through all columns to fetch dropdown values
      for (const col of columns) {
        // Skip numeric columns (they don't need dropdowns)
        if (col.type === "number") continue;

        // Skip if already fetched and cached (prevents duplicate API calls)
        if (newDropdownValues[col.id] && newDropdownValues[col.id].length > 0)
          continue;

        // Only fetch if column has explicit dropdown source configuration
        if (col.dropdownSource) {
          // Set loading state for this column
          setLoadingDropdowns((prev) => ({ ...prev, [col.id]: true }));

          try {
            // Fetch dropdown values using provided function
            const values = await fetchDropdownValues(
              col.id, // Column identifier
              col.dropdownSource, // Dropdown source configuration
            );

            // ✅ Store only if we get valid data from API
            if (values && Array.isArray(values) && values.length > 0) {
              // Convert all values to strings for consistency
              newDropdownValues[col.id] = values.map((v) => String(v));
            } else {
              // ❌ Don't fallback to table data - keep empty
              newDropdownValues[col.id] = []; // Empty array on invalid data
            }
          } catch (error) {
            // Handle API errors by setting empty array
            newDropdownValues[col.id] = []; // Empty array on error
          } finally {
            // Reset loading state regardless of success/failure
            setLoadingDropdowns((prev) => ({ ...prev, [col.id]: false }));
          }
        } else {
          // ❌ NO FALLBACK TO TABLE DATA
          // Only set dropdown if explicitly configured
          newDropdownValues[col.id] = []; // Empty array for unconfigured columns
        }
      }

      // Update state with all fetched dropdown values
      setAllDropdownValues(newDropdownValues);
    };

    // Execute the dropdown fetching function
    fetchAllDropdowns();
  }, [columns, data, fetchDropdownValues]); // Dependencies: columns, data, fetchDropdownValues

  // ====================================================================================
  // HELPER FUNCTIONS
  // ====================================================================================

  /**
   * @function getColumnLetter
   * @description Converts a zero-based column index to Excel column letter(s)
   *
   * @param {number} index - Zero-based column index (0 = A, 25 = Z, 26 = AA)
   * @returns {string} Excel column letter(s)
   *
   * @algorithm
   * 1. Initialize empty result string
   * 2. While index >= 0:
   *    a. Calculate current digit: index % 26 (0-25)
   *    b. Convert to letter: 65 + digit (A=65 in ASCII)
   *    c. Prepend letter to result (builds from right to left)
   *    d. Update index: Math.floor(index / 26) - 1
   * 3. Return result string
   *
   * @example
   * getColumnLetter(0)   // "A"
   * getColumnLetter(25)  // "Z"
   * getColumnLetter(26)  // "AA"
   * getColumnLetter(51)  // "AZ"
   * getColumnLetter(52)  // "BA"
   */
  const getColumnLetter = (index) => {
    let letter = ""; // Initialize empty string to build result
    while (index >= 0) {
      // Continue while index is valid
      // Convert current digit to letter and prepend to result
      letter = String.fromCharCode((index % 26) + 65) + letter;
      // Move to next digit (Excel uses base-26 with A=0, Z=25, AA=26)
      index = Math.floor(index / 26) - 1;
    }
    return letter; // Return the generated Excel column letter(s)
  };

  // ====================================================================================
  // DATA PROCESSING (useMemo hooks)
  // ====================================================================================

  /**
   * @memo filteredData
   * @type {Array<Object>}
   * @description Filters table data based on search term
   * Searches across all columns with case-insensitive substring matching
   *
   * @dependencies [tableData, searchTerm]
   * @returns {Array<Object>} Filtered data array
   *
   * @logic
   * 1. If search term is empty or whitespace only, return all data
   * 2. Otherwise, filter rows where any column value contains the search term
   * 3. Convert values to strings, handle null/undefined with nullish coalescing
   * 4. Use case-insensitive comparison
   *
   * @performance
   * - Memoized to prevent re-calculation on every render
   * - Only recalculates when tableData or searchTerm changes
   */
  const filteredData = useMemo(() => {
    // Return all data if no search term or only whitespace
    if (!searchTerm.trim()) return tableData;

    // Filter rows based on search term
    return tableData.filter((row) =>
      // Check if any column value in the row matches the search term
      Object.values(row).some(
        (val) =>
          String(val ?? "") // Convert value to string, handle null/undefined
            .toLowerCase() // Convert to lowercase for case-insensitive search
            .includes(searchTerm.toLowerCase()), // Check for substring match
      ),
    );
  }, [tableData, searchTerm]); // Dependencies: tableData, searchTerm

  /**
   * @memo sortedData
   * @type {Array<Object>}
   * @description Sorts filtered data based on sort configuration
   * Handles null values, ascending/descending order, and various data types
   *
   * @dependencies [filteredData, sortConfig]
   * @returns {Array<Object>} Sorted data array
   *
   * @logic
   * 1. If no sort key specified, return data unsorted
   * 2. Create a copy of filteredData to avoid mutating original
   * 3. Sort based on values at sortConfig.key
   * 4. Handle null/undefined values (place at beginning or end based on direction)
   * 5. Compare values with appropriate ordering for direction
   *
   * @sortingRules
   * - Null values are treated as "smallest" in ascending, "largest" in descending
   * - String comparison uses default JavaScript lexicographical ordering
   * - Numbers are compared numerically
   * - Mixed types may produce unexpected results
   */
  const sortedData = useMemo(() => {
    // Return unsorted data if no sort key is specified
    if (!sortConfig.key) return filteredData;

    // Sort the filtered data array (create copy with spread operator)
    return [...filteredData].sort((a, b) => {
      const va = a[sortConfig.key]; // Value from row A at sort key
      const vb = b[sortConfig.key]; // Value from row B at sort key

      // Handle null/undefined values with special ordering
      if (va == null && vb == null) return 0; // Both null - consider equal
      if (va == null) return sortConfig.direction === "asc" ? -1 : 1; // A null, B not null
      if (vb == null) return sortConfig.direction === "asc" ? 1 : -1; // B null, A not null

      // Compare values based on sort direction
      return va < vb
        ? sortConfig.direction === "asc"
          ? -1 // A < B, ascending: A before B
          : 1 // A < B, descending: A after B
        : va > vb
          ? sortConfig.direction === "asc"
            ? 1 // A > B, ascending: A after B
            : -1 // A > B, descending: A before B
          : 0; // Equal values
    });
  }, [filteredData, sortConfig]); // Dependencies: filteredData, sortConfig

  /**
   * @memo paginatedData
   * @type {Array<Object>}
   * @description Paginates sorted data for the current page
   * Calculates start and end indices and returns the appropriate slice
   *
   * @dependencies [sortedData, page, rowsPerPage]
   * @returns {Array<Object>} Paginated data array for current page
   *
   * @logic
   * 1. Calculate start index: page * rowsPerPage
   * 2. Calculate end index: start + rowsPerPage
   * 3. Return slice of sortedData from start to end
   *
   * @notes
   * - Uses 0-based page indexing (page 0 = first page)
   * - End index is exclusive (slice end is not included)
   * - Returns empty array if start index is beyond data length
   */
  const paginatedData = useMemo(() => {
    const start = page * rowsPerPage; // Calculate start index for current page
    return sortedData.slice(start, start + rowsPerPage); // Return slice for current page
  }, [sortedData, page, rowsPerPage]); // Dependencies: sortedData, page, rowsPerPage

  /**
   * @memo pageCount
   * @type {number}
   * @description Calculates total number of pages based on data length
   * Ensures at least 1 page even with empty data
   *
   * @dependencies [sortedData, rowsPerPage]
   * @returns {number} Total page count
   *
   * @logic
   * 1. Calculate pages: Math.ceil(sortedData.length / rowsPerPage)
   * 2. Use Math.max to ensure minimum of 1 page
   * 3. Empty data (0 items) = 1 page
   *
   * @notes
   * - Math.ceil rounds up: 15 items with 10 per page = 2 pages
   * - Math.max ensures pageCount is never 0
   */
  const pageCount = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));

  // ====================================================================================
  // EXCEL EXPORT FUNCTIONALITY
  // ====================================================================================

  /**
   * @function exportTableToExcel
   * @async
   * @description Exports table data to an Excel file with advanced features:
   * - Dropdown validation for non-numeric, editable columns
   * - Read-only column protection (gray background, locked cells)
   * - Hidden sheet for dropdown master data
   * - Worksheet protection with selective editing permissions
   * - Column width auto-adjustment
   * - Frozen header row
   * - Instructions comment
   *
   * @param {string} [fileName] - Optional custom file name (defaults to excelFileName + ".xlsx")
   * @returns {Promise<void>} Promise that resolves when export is complete
   *
   * @throws {Error} If Excel generation or file saving fails
   *
   * @steps
   * 1. Validate and prepare filename
   * 2. Create Excel workbook and worksheets
   * 3. Identify read-only and numeric columns
   * 4. Add headers with styling and protection
   * 5. Add data rows with cell protection
   * 6. Add extra rows for future editing
   * 7. Set column widths
   * 8. Create dropdown validation from API data
   * 9. Configure numeric columns (no formatting/validation)
   * 10. Protect worksheet with selective permissions
   * 11. Freeze header row and add instructions
   * 12. Generate file buffer and trigger download
   *
   * @errorHandling
   * - Catches errors and shows SweetAlert notification
   * - Falls back to default filename if invalid
   * - Ensures .xlsx extension
   */

  /**
   * @function exportTableToExcel
   * @async
   * @description Exports table data to an Excel file with dropdown validation that prevents typing
   * Includes instructions sheet with column mapping and data requirements
   */
  const exportTableToExcel = async (fileName = `${excelFileName}.xlsx`) => {
    // ✅ First check if excelFileName is valid
    const validFileName =
      typeof excelFileName === "string" && excelFileName.trim()
        ? excelFileName
        : "table_data"; // Fallback filename
    const finalFileName =
      typeof fileName === "string" ? fileName : `${validFileName}.xlsx`;

    try {
      // Create new Excel workbook
      const workbook = new ExcelJS.Workbook();

      // ====================================================================
      // INSTRUCTION SHEET (FIRST SHEET)
      // ====================================================================
      const instructionSheet = workbook.addWorksheet("Instructions");

      // // Add title
      instructionSheet.mergeCells("A1:E1");
      const titleCell = instructionSheet.getCell("A1");
      titleCell.value = "📋 QUARTERS MASTER - DATA ENTRY INSTRUCTIONS";
      titleCell.font = { bold: true, size: 16, color: { argb: "FF2563EB" } };
      titleCell.alignment = { horizontal: "center", vertical: "middle" };
      titleCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE8F0FE" },
      };
      instructionSheet.addRow([]); // Empty row

      // Section 1: Column Mapping Instructions
      instructionSheet.mergeCells("A3:E3");
      const mappingHeader = instructionSheet.getCell("A3");
      mappingHeader.value = " COLUMN MAPPING & DATA REQUIREMENTS";
      mappingHeader.font = {
        bold: true,
        size: 12,
        color: { argb: "FF2563EB" },
      };
      instructionSheet.addRow([]);

      // Create a table for column mapping
      const instructionHeaderRow = instructionSheet.addRow([
        "Column Name in Excel",
        "Field Name in System",
        "Data Type",
        "Required",
        "Allowed Values / Format",
      ]);
      instructionHeaderRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF2563EB" },
        };
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
      });

      // Add column mapping rows based on your columns
      columns.forEach((col) => {
        const isReadOnly = col.readOnly || false;
        const isNumeric = col.type === "number";
        const dropdownValues = allDropdownValues[col.id] || [];

        const allowedValues =
          dropdownValues.length > 0
            ? dropdownValues.slice(0, 5).join(", ") +
              (dropdownValues.length > 5 ? "..." : "")
            : isNumeric
              ? "Any number (0-9, decimal allowed)"
              : "Any text";

        const row = instructionSheet.addRow([
          col.label, // Excel column header
          col.id, // System field name
          isNumeric
            ? "Number"
            : dropdownValues.length > 0
              ? "Dropdown"
              : "Text",
          col.required ? "Yes" : "No",
          allowedValues,
        ]);

        // Color code rows based on type
        const cell = row.getCell(3);
        if (isNumeric) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFE3F2FD" }, // Light blue for numeric
          };
        } else if (dropdownValues.length > 0) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFE8F5E9" }, // Light green for dropdown
          };
        }
      });

      // instructionSheet.addRow([]);

      // Section 2: Important Notes
      instructionSheet.mergeCells(
        "A" +
          (instructionSheet.rowCount + 1) +
          ":E" +
          (instructionSheet.rowCount + 1),
      );
      const notesHeader = instructionSheet.getCell(
        "A" + instructionSheet.rowCount,
      );
      notesHeader.value = " IMPORTANT NOTES";
      notesHeader.font = { bold: true, color: { argb: "FFD32F2F" } };
      instructionSheet.addRow([]);

      const notes = [
        "1. Gray columns in the main sheet are READ-ONLY - DO NOT MODIFY them",
        "2. Green columns (dropdown) only allow values from the dropdown list - typing is disabled",
        "3. Blue columns (numeric) accept any number format",
        "4. Do NOT modify the 'S.No' column - it will auto-generate",
        "5. Only modify cells in Quarters Details. Instructions sheet is for reference only",
        "6. When uploading, only data from the main sheet will be processed",
        "7. Empty rows after your data will be ignored automatically",
        "8. Make sure all required fields (marked 'Yes' above) are filled",
      ];

      notes.forEach((note) => {
        instructionSheet.addRow([note]);
      });

      instructionSheet.addRow([]);

      // Set column widths for instruction sheet
      instructionSheet.columns = [
        { width: 25 }, // Column Name
        { width: 25 }, // Field Name
        { width: 15 }, // Data Type
        { width: 10 }, // Required
        { width: 40 }, // Allowed Values
      ];

      // ====================================================================
      // MAIN DATA SHEET (SECOND SHEET)
      // ====================================================================
      const worksheet = workbook.addWorksheet("Quarters Details");

      // Add a reference note at the top of Sheet1
      worksheet.mergeCells("A1:C1");
      const referenceNote = worksheet.getCell("A1");
      referenceNote.font = { italic: true, color: { argb: "FF2563EB" } };
      // referenceNote.fill = {
      //   type: "pattern",
      //   pattern: "solid",
      //   fgColor: { argb: "FFE8F0FE" },
      // };

      // Start data from row 3 (leaving 2 rows for reference note)
      const startRow = 1;

      // Add hidden worksheet for dropdown master data (very hidden state)
      const hiddenSheet = workbook.addWorksheet("DropdownMaster", {
        state: "veryHidden",
      });

      // ✅ GENERIC READ-ONLY COLUMNS DETECTION
      const readOnlyColumnIds = new Set();

      // Analyze columns to identify read-only ones
      columns.forEach((col) => {
        // Method 1: Check for explicit readOnly property
        if (col.readOnly === true) {
          readOnlyColumnIds.add(col.id);
        }

        // Method 2: Check by column type patterns
        if (
          col.type === "id" ||
          col.type === "timestamp" ||
          col.type === "createdAt" ||
          col.type === "updatedAt"
        ) {
          readOnlyColumnIds.add(col.id);
        }

        // Method 3: Check by column name patterns
        const readOnlyPatterns = [
          "_id$",
          "^id$",
          "uuid",
          "created",
          "modified",
          "timestamp",
        ];
        const isReadOnlyByName = readOnlyPatterns.some((pattern) =>
          new RegExp(pattern, "i").test(col.id),
        );

        if (isReadOnlyByName && !col.editable) {
          readOnlyColumnIds.add(col.id);
        }
      });

      // HEADER ROW - Add column headers with styling (at startRow)
      const dataHeaderRow = worksheet.addRow(columns.map((col) => col.label));
      dataHeaderRow.eachCell((cell, colNumber) => {
        const columnId = columns[colNumber - 1]?.id;
        const isReadOnly = readOnlyColumnIds.has(columnId);

        cell.font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
          ...(isReadOnly && { italic: true }),
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: isReadOnly
              ? "FF4B5563" // Gray for read-only
              : color.replace("#", "FF") || "FF2563EB", // Primary color
          },
        };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = {
          top: { style: "thin", color: { argb: "FF000000" } },
          bottom: { style: "thin", color: { argb: "FF000000" } },
          left: { style: "thin", color: { argb: "FF000000" } },
          right: { style: "thin", color: { argb: "FF000000" } },
        };

        if (isReadOnly) {
          cell.protection = { locked: true };
        }
      });

      // DATA ROWS - Add actual table data
      sortedData.forEach((row) => {
        const dataRow = worksheet.addRow(
          columns.map((col) => row[col.id] ?? ""),
        );
        dataRow.eachCell((cell, colNumber) => {
          const columnId = columns[colNumber - 1]?.id;
          const isReadOnly = readOnlyColumnIds.has(columnId);

          cell.protection = {
            locked: isReadOnly,
          };

          if (isReadOnly) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF3F4F6" },
            };
            cell.font = {
              ...cell.font,
              color: { argb: "FF6B7280" },
            };
          }

          cell.alignment = { vertical: "middle" };
          cell.border = {
            top: { style: "thin", color: { argb: "FFCCCCCC" } },
            bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
            left: { style: "thin", color: { argb: "FFCCCCCC" } },
            right: { style: "thin", color: { argb: "FFCCCCCC" } },
          };
        });
      });

      // ADD EXTRA ROWS FOR EDITING
      const MAX_ROWS = Math.max(500, sortedData.length + 50);
      for (let i = sortedData.length; i < MAX_ROWS; i++) {
        const emptyRow = worksheet.addRow(columns.map(() => ""));
        emptyRow.eachCell((cell, colNumber) => {
          const columnId = columns[colNumber - 1]?.id;
          const isReadOnly = readOnlyColumnIds.has(columnId);

          cell.protection = {
            locked: isReadOnly,
          };

          if (isReadOnly) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF3F4F6" },
            };
          }

          cell.border = {
            top: { style: "thin", color: { argb: "FFCCCCCC" } },
            bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
            left: { style: "thin", color: { argb: "FFCCCCCC" } },
            right: { style: "thin", color: { argb: "FFCCCCCC" } },
          };
        });
      }

      // SET COLUMN WIDTHS
      columns.forEach((col, index) => {
        const column = worksheet.getColumn(index + 1);
        column.width = Math.max(col.label.length + 5, 20); // Increased width for better visibility
      });

      // ✅ IDENTIFY NUMERIC COLUMNS
      const numericColumnIds = new Set();

      columns.forEach((col) => {
        if (col.type === "number") {
          numericColumnIds.add(col.id);
        }
      });

      if (sortedData.length > 0) {
        columns.forEach((col) => {
          if (numericColumnIds.has(col.id)) return;

          const isNumericColumn = sortedData.every((row) => {
            const value = row[col.id];
            if (value === undefined || value === null || value === "")
              return true;
            return !isNaN(Number(value));
          });

          if (isNumericColumn) {
            numericColumnIds.add(col.id);
          }
        });
      }

      // ✅ CREATE DROPDOWN LISTS
      //       let hiddenColIndex = 1;
      //       columns.forEach((col, colIndex) => {
      //         // Skip numeric columns
      //         if (numericColumnIds.has(col.id)) return;

      //         // Skip read-only columns
      //         if (readOnlyColumnIds.has(col.id)) return;

      //         // Get API dropdown values
      //         const apiDropdownValues = allDropdownValues[col.id];

      //         // Skip if no dropdown values available
      //         if (!apiDropdownValues || apiDropdownValues.length === 0) {
      //           return;
      //         }

      //         // Add dropdown values to hidden sheet
      //         hiddenSheet.getCell(1, hiddenColIndex).value = col.label;
      //         apiDropdownValues.forEach((item, rowIndex) => {
      //           hiddenSheet.getCell(rowIndex + 2, hiddenColIndex).value = item;
      //         });

      //         // Get Excel column letter for this column
      //         const columnLetter = getColumnLetter(colIndex);

      //         // Define validation range in hidden sheet
      //         const validationRange = `DropdownMaster!$${getColumnLetter(
      //           hiddenColIndex - 1,
      //         )}$2:$${getColumnLetter(hiddenColIndex - 1)}$${
      //           (apiDropdownValues?.length || 1) + 1
      //         }`;

      //         // Apply dropdown validation (from row 2 because row 1 is header)
      //         // worksheet.dataValidations.add(
      //         //   `${columnLetter}${startRow + 1}:${columnLetter}${MAX_ROWS + startRow}`,
      //         //   {
      //         //     type: "list",
      //         //     allowBlank: true,
      //         //     formulae: [validationRange],
      //         //     showDropDown: true,
      //         //     allowBlank: true,
      //         //     showErrorMessage: true,
      //         //     errorStyle: "stop",
      //         //     errorTitle: "Invalid Entry",
      //         //     error:
      //         //       "Please select a value from the dropdown list. Manual typing is not allowed.",
      //         //     showInputMessage: true,
      //         //   },
      //         // );
      // worksheet.dataValidations.add(
      //   `${columnLetter}${startRow}:${columnLetter}${MAX_ROWS + startRow - 1}`, // Start from row 3
      //   {
      //     type: "list",
      //     allowBlank: true,
      //     formulae: [validationRange],
      //     showDropDown: true,
      //     allowBlank: true,
      //     showErrorMessage: true,
      //     errorStyle: "stop",
      //     errorTitle: "Invalid Entry",
      //     error: "Please select a value from the dropdown list. Manual typing is not allowed.",
      //     showInputMessage: true,
      //   },
      // );
      //         hiddenColIndex++;
      //       });
      // ✅ CREATE DROPDOWN LISTS
      let hiddenColIndex = 1;
      columns.forEach((col, colIndex) => {
        // Skip numeric columns
        if (numericColumnIds.has(col.id)) return;

        // Skip read-only columns
        if (readOnlyColumnIds.has(col.id)) return;

        // Get API dropdown values
        const apiDropdownValues = allDropdownValues[col.id];

        // Skip if no dropdown values available
        if (!apiDropdownValues || apiDropdownValues.length === 0) {
          return;
        }

        // Add dropdown values to hidden sheet
        hiddenSheet.getCell(1, hiddenColIndex).value = col.label;
        apiDropdownValues.forEach((item, rowIndex) => {
          hiddenSheet.getCell(rowIndex + 2, hiddenColIndex).value = item;
        });

        // Get Excel column letter for this column
        const columnLetter = getColumnLetter(colIndex);

        // Define validation range in hidden sheet
        const validationRange = `DropdownMaster!$${getColumnLetter(
          hiddenColIndex - 1,
        )}$2:$${getColumnLetter(hiddenColIndex - 1)}$${
          (apiDropdownValues?.length || 1) + 1
        }`;

        // 🔥 FIXED: Apply dropdown validation from row 3 (startRow) onward
        worksheet.dataValidations.add(
          `${columnLetter}${startRow}:${columnLetter}${MAX_ROWS + startRow - 1}`,
          {
            type: "list",
            allowBlank: true,
            formulae: [validationRange],
            showDropDown: true,
            allowBlank: true,
            showErrorMessage: true,
            errorStyle: "stop",
            errorTitle: "Invalid Entry",
            error:
              "Please select a value from the dropdown list. Manual typing is not allowed.",
            showInputMessage: true,
          },
        );

        hiddenColIndex++;
      });
      // ✅ NUMERIC COLUMNS: Allow free typing
      columns.forEach((col, colIndex) => {
        if (numericColumnIds.has(col.id)) {
          const column = worksheet.getColumn(colIndex + 1);
          column.numFmt = "General";
        }
      });

      // ✅ PROTECT THE WORKSHEET
      worksheet.protect("", {
        selectLockedCells: true,
        selectUnlockedCells: true,
        formatCells: false,
        formatColumns: false,
        formatRows: false,
        insertColumns: false,
        insertRows: true,
        insertHyperlinks: false,
        deleteColumns: false,
        deleteRows: true,
        sort: false,
        autoFilter: false,
        pivotTables: false,
        editObjects: true,
        editScenarios: false,
      });

      // FREEZE HEADER ROW
      worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: startRow }];

      // ADD INSTRUCTIONS COMMENT
      const instructionCell = worksheet.getCell(`A${startRow}`);
      if (!instructionCell.note) {
        instructionCell.note =
          "Gray columns are read-only. Dropdown columns only allow selection from the list - typing is disabled. Refer to 'Instructions' sheet for details.";
      }

      // Set the first sheet as active when opening
      workbook.views = [
        {
          x: 0,
          y: 0,
          width: 10000,
          height: 20000,
          firstSheet: 0,
          activeTab: 0,
          visibility: "visible",
        },
      ];

      // DOWNLOAD THE FILE
      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(
        new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        finalFileName,
      );
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Export Failed",
        text: `Error exporting Excel: ${error.message}`,
      });
    }
  };
  /**
   * @function handleFileSelect
   * @description Handles file selection for Excel upload
   * Parses the selected Excel/CSV file, validates data, and prepares for upload
   *
   * @param {Event} event - File input change event
   * @listens onChange - Triggered when user selects a file
   *
   * @steps
   * 1. Get selected file from event
   * 2. Set upload states (loading, reset errors)
   * 3. Create FileReader to read file as array buffer
   * 4. Parse Excel file using XLSX library
   * 5. Convert to JSON array with headers
   * 6. Map column headers to column IDs
   * 7. Process rows into structured data
   * 8. Validate data (custom validation if provided)
   * 9. Set upload success state with preview
   *
   * @errorHandling
   * - Empty file validation
   * - File parsing errors
   * - Data validation errors
   * - Custom validation errors
   */

  /**
   * @function handleFileSelect
   * @description Handles file selection for Excel upload
   * Parses the selected Excel/CSV file, validates data, and prepares for upload
   * Stops processing when the first completely empty row is encountered
   *
   * @param {Event} event - File input change event
   * @listens onChange - Triggered when user selects a file
   *
   * @steps
   * 1. Get selected file from event
   * 2. Set upload states (loading, reset errors)
   * 3. Create FileReader to read file as array buffer
   * 4. Parse Excel file using XLSX library
   * 5. Convert to JSON array with headers
   * 6. Map column headers to column IDs
   * 7. Process rows into structured data UNTIL FIRST EMPTY ROW
   * 8. Validate data (custom validation if provided)
   * 9. Set upload success state with preview
   *
   * @emptyRowDetection
   * - A row is considered empty if ALL cells in that row are empty/whitespace
   * - The "S.No" column is excluded from empty check since it might be auto-filled
   * - Processing stops at the first empty row encountered
   */
  /**
/**
 * @function handleFileSelect
 * @description Handles file selection for Excel upload
 * Parses the selected Excel/CSV file, validates data, and prepares for upload
 * Stops processing when the first completely empty row is encountered
 *
 * @param {Event} event - File input change event
 */
  const handleFileSelect = (event) => {
    const file = event.target.files[0]; // Get the first selected file
    if (!file) return; // Early return if no file selected

    // Reset upload state for new file
    setUploadedFile(file);
    setUploadError("");
    setUploading(true);
    setUploadSuccess(false);

    const reader = new FileReader(); // Create file reader for async file reading

    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result); // Convert ArrayBuffer to Uint8Array
        const workbook = XLSX.read(data, { type: "array" }); // Parse Excel file

        // 🔥 FIX: Find the data sheet (skip Instructions sheet)
        let dataSheetName = workbook.SheetNames[0]; // Default to first sheet

        // Try to find a sheet that's likely to contain data
        for (const sheetName of workbook.SheetNames) {
          // Skip sheets that are likely instructions/readme sheets
          if (
            !sheetName.toLowerCase().includes("instruction") &&
            !sheetName.toLowerCase().includes("readme") &&
            !sheetName.toLowerCase().includes("help")
          ) {
            dataSheetName = sheetName;
            break;
          }
        }

        const worksheet = workbook.Sheets[dataSheetName]; // Get the data sheet

        // Convert worksheet to JSON array format
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1, // Use array format (each row is an array)
          defval: "", // Default value for empty cells
          blankrows: false, // Skip blank rows
        });

        // Validate file has data
        if (jsonData.length === 0) {
          setUploadError("File is empty or has no data");
          setUploading(false);
          return;
        }

        // 🔥 FIX: Find the actual header row (skip any leading empty rows or reference notes)
        let headerRowIndex = -1;
        let dataStartRowIndex = -1;

        // Look for the first row that contains column headers
        for (let i = 0; i < Math.min(10, jsonData.length); i++) {
          const row = jsonData[i];

          // Check if this row has meaningful headers (at least 2 non-empty cells)
          const nonEmptyCells = row.filter(
            (cell) =>
              cell !== undefined && cell !== null && String(cell).trim() !== "",
          ).length;

          // If we find a row with multiple non-empty cells, it's likely the header row
          if (nonEmptyCells >= 3) {
            headerRowIndex = i;
            dataStartRowIndex = i + 1;
            break;
          }
        }

        // If we couldn't find a proper header row, default to first row
        if (headerRowIndex === -1) {
          headerRowIndex = 0;
          dataStartRowIndex = 1;
        }

        // Get headers from the identified header row and clean them
        const headers = jsonData[headerRowIndex].map((h) =>
          String(h || "").trim(),
        );

        // Filter out any empty headers
        const validHeaders = headers.filter((h) => h !== "");

        if (validHeaders.length === 0) {
          setUploadError("No valid column headers found in the file");
          setUploading(false);
          return;
        }

        // Get data rows starting from the identified data start row
        const rows = jsonData.slice(dataStartRowIndex);

        // Map Excel headers to column IDs using column labels
        const columnMap = {};
        columns.forEach((col) => {
          columnMap[col.label] = col.id; // Map label to column ID
        });

        // Process rows into structured data objects
        const processedData = [];
        let foundEmptyRow = false; // Flag to track if we've encountered an empty row

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];

          // Skip if row is not an array (shouldn't happen, but just in case)
          if (!Array.isArray(row)) continue;

          // Check if this is a completely empty row
          let isEmptyRow = true;

          // Check each cell in the row
          for (let j = 0; j < headers.length; j++) {
            const header = headers[j];

            // Skip empty headers
            if (!header) continue;

            // Skip S.No column in empty check (it might be auto-filled by Excel)
            if (header === "S.No") continue;

            const cellValue = row[j];

            // Check if cell has meaningful data
            if (
              cellValue !== undefined &&
              cellValue !== null &&
              String(cellValue).trim() !== ""
            ) {
              isEmptyRow = false;
              break; // Found non-empty cell, not an empty row
            }
          }

          // If we found an empty row, stop processing further rows
          if (isEmptyRow) {
            foundEmptyRow = true;
            break; // Stop processing more rows
          }

          // Process non-empty row
          const rowData = {};
          let hasData = false; // Track if row has any non-empty data

          headers.forEach((header, colIndex) => {
            if (header && columnMap[header]) {
              let value = row[colIndex];

              // Handle different data types
              if (value === undefined || value === null) {
                value = ""; // Convert null/undefined to empty string
              }

              // Convert to string and trim whitespace
              value = String(value).trim();

              rowData[columnMap[header]] = value; // Map to column ID

              // Check if cell has data (ignore S.No column and empty strings)
              if (value !== "" && header !== "S.No") {
                hasData = true; // Mark row as having data
              }
            }
          });

          // Only add row if it has data (excluding S.No column)
          if (hasData) {
            processedData.push(rowData);
          }
        }

        // Log warning if we stopped due to empty row but more data exists after
        if (foundEmptyRow && rows.length > processedData.length + 1) {
        }

        // Validate processed data
        if (processedData.length === 0) {
          setUploadError("No valid data found in the file");
          setUploading(false);
          return;
        }

        // Run custom validation if provided
        if (customValidation) {
          const validationResult = customValidation(
            processedData,
            data,
            columns,
            allDropdownValues,
          );

          if (validationResult.errors && validationResult.errors.length > 0) {
            const errorMessages = validationResult.errors
              .slice(0, 5) // Show first 5 errors to avoid overwhelming user
              .map((err) => `Row ${err.row}: ${err.message}`)
              .join("<br/>");

            setUploadError(
              `Validation errors found:<br/>${errorMessages}${
                validationResult.errors.length > 5
                  ? `<br/>...and ${
                      validationResult.errors.length - 5
                    } more errors`
                  : ""
              }`,
            );

            if (!validationResult.valid) {
              setUploading(false);
              return;
            }
          }
        }

        // Set successful upload state
        setUploadedData(processedData);
        setPreviewData(processedData.slice(0, 5)); // Preview first 5 rows
        setUploadSuccess(true);
        setUploading(false);
      } catch (error) {
        setUploadError(`Error processing file: ${error.message}`);
        setUploading(false);
      }
    };

    reader.readAsArrayBuffer(file); // Read file as array buffer (for binary Excel files)
  };
  /**
   * @function handleUploadConfirm
   * @description Confirms and processes the uploaded Excel data
   * Either calls parent handler or adds data to local table
   *
   * @steps
   * 1. Validate uploaded data exists
   * 2. Call parent handler if provided (onDataUpload or onUpload)
   * 3. Default behavior: add to local table state
   * 4. Show success notification
   * 5. Close and reset upload dialog
   *
   * @errorHandling
   * - No data validation
   * - Parent handler errors are not caught here (should be handled by parent)
   */
  const handleUploadConfirm = () => {
    if (uploadedData.length === 0) {
      setUploadError("No data to upload");
      return;
    }

    // Call parent handler if provided (prefer onDataUpload, fallback to onUpload)
    if (onDataUpload) {
      onDataUpload(uploadedData);
    } else if (onUpload) {
      onUpload(uploadedData);
    } else {
      // Default behavior - add to table state
      setTableData((prev) => [...prev, ...uploadedData]);

      // Show success notification
      Swal.fire({
        icon: "success",
        title: "Upload Successful",
        text: `${uploadedData.length} records uploaded successfully`,
        timer: 2000,
        showConfirmButton: false,
      });
    }

    // Close and reset dialog
    handleUploadCancel();
  };

  /**
   * @function handleUploadCancel
   * @description Cancels the upload process and resets all upload state
   *
   * @steps
   * 1. Close upload dialog
   * 2. Reset all upload-related state variables
   * 3. Reset file input element value
   *
   * @cleanup
   * - Resets dialog visibility
   * - Clears file reference
   * - Clears uploaded data
   * - Clears errors and success states
   * - Clears preview data
   * - Resets file input for re-selection
   */
  const handleUploadCancel = () => {
    setUploadDialogOpen(false);
    setUploadedFile(null);
    setUploadedData([]);
    setUploadError("");
    setUploadSuccess(false);
    setPreviewData([]);

    // Reset file input element to allow re-selecting the same file
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /**
   * @function openUploadDialog
   * @description Opens the upload dialog modal
   * Simple wrapper to set uploadDialogOpen state to true
   */
  const openUploadDialog = () => {
    setUploadDialogOpen(true);
  };

  // ====================================================================================
  // TABLE OPERATIONS (CRUD)
  // ====================================================================================

  /**
   * @function handleAddClick
   * @description Handles add button click event
   * Either calls parent handler or shows info message
   *
   * @logic
   * 1. If parent provided onAddClick callback, call it
   * 2. Otherwise, show informational SweetAlert
   *
   * @notes
   * - Allows parent component to override add behavior
   * - Default message informs user that add is handled externally
   */
  const handleAddClick = () => {
    if (onAddClick) {
      // If parent provided callback, call it (parent handles add logic)
      onAddClick();
    } else {
      // Default behavior (show message)
      Swal.fire({
        icon: "info",
        title: "Add Function",
        text: "Add functionality is handled externally",
        timer: 1500,
        showConfirmButton: false,
      });
    }
  };

  /**
   * @function handleSaveEdit
   * @callback
   * @description Saves edited row data with validation
   * Updates local table data and shows success notification
   * Memoized with useCallback to prevent unnecessary re-renders
   *
   * @param {Object} editedData - The edited row data
   * @param {number|null} index - Row index being edited (null for new rows)
   * @returns {boolean} True if save successful, false if validation failed
   *
   * @steps
   * 1. Validate edited data using funValidate
   * 2. If validation fails, show warning and return false
   * 3. If index is null/undefined: add as new row
   * 4. Otherwise: update existing row at index
   * 5. Update tableData state accordingly
   * 6. Reset editing state (newRowMode or editingRowIndex)
   * 7. Show success notification
   * 8. Clear search inputs
   * 9. Return true for success
   *
   * @memoization
   * - Wrapped in useCallback with empty dependency array
   * - Stable function reference for child components
   * - Prevents unnecessary re-renders of table rows
   */
  const handleSaveEdit = useCallback((editedData, index) => {
    // Validate before saving
    const validation = funValidate(editedData);
    if (!validation) {
      Swal.fire({
        title: "Validation Failed",
        text: "Please fill all required fields",
        icon: "warning",
      });
      return false;
    }

    // Update local table data immediately
    if (index === null || index === undefined) {
      // Add new row
      setTableData((prev) => [...prev, editedData]);
      setNewRowMode(false);
      Swal.fire({
        title: "Success!",
        text: "New row added successfully",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } else {
      // Update existing row
      setTableData((prev) => {
        const newData = [...prev];
        newData[index] = editedData;
        return newData;
      });
      setEditingRowIndex(null);
      Swal.fire({
        title: "Success!",
        text: "Row updated successfully",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    }

    setSearchInputs({}); // Clear search inputs
    return true;
  }, []); // Empty dependency array - stable function reference

  /**
   * @function handleDelete
   * @description Deletes a row from the table
   *
   * @param {number} globalIndex - Global index of row to delete (across all pages)
   *
   * @steps
   * 1. Filter out the row at globalIndex from tableData
   * 2. Update tableData state
   * 3. Call parent onDelete callback if provided
   *
   * @notes
   * - Uses global index (across all data), not page index
   * - Parent callback receives the global index for external handling
   */
  const handleDelete = (globalIndex) => {
    setTableData((prev) => prev.filter((_, idx) => idx !== globalIndex));
    if (onDelete) onDelete(globalIndex); // Call parent handler if provided
  };

  /**
   * @function handleOpenAddRow
   * @description Opens add new row mode with empty form
   * Initializes editValues with empty values based on form field types
   *
   * @steps
   * 1. Set newRowMode to true (shows add row form)
   * 2. Clear any existing edit mode (setEditingRowIndex to null)
   * 3. Create empty row object based on form field definitions
   * 4. Initialize editValues with empty values ([] for multiSelect, "" for others)
   * 5. Set editValuesValidate with field labels for validation
   * 6. Clear search inputs
   */
 /**
 * @function handleOpenAddRow
 * @description Opens add new row mode with empty form
 * Initializes editValues with empty values based on form field types
 */
const handleOpenAddRow = () => {
  setNewRowMode(true);
  setEditingRowIndex(null);

  // Create empty row based on form field definitions
  const emptyRow = {};
  formFields.forEach((f) => {
    // Initialize based on field type
    if (f.type === "multiSelect") {
      emptyRow[f.id] = []; // Multi-select gets empty array
    } else {
      emptyRow[f.id] = ""; // 🔥 FIX: Always use empty string, not 0 or null
    }
  });
  setEditValues(emptyRow);
  // Set validation structure with field IDs and labels
  setEditValuesValidate(
    formFields.map((item) => ({
      id: item.id,
      label: item.label,
    })),
  );
  setSearchInputs({}); // Clear search inputs
};

  /**
   * @function handleSort
   * @description Handles table column sorting
   * Toggles between ascending, descending, and no sort
   *
   * @param {string} colId - Column ID to sort by
   *
   * @logic
   * 1. If already sorting by this column, toggle direction
   * 2. If sorting by different column, start ascending sort on new column
   * 3. If clicking already sorted column with asc direction, switch to desc
   * 4. If clicking already sorted column with desc direction, clear sort
   *
   * @stateUpdate
   * - Updates sortConfig state
   * - Triggers sortedData recomputation via useMemo
   */
  const handleSort = (colId) => {
    setSortConfig((prev) => ({
      key: colId,
      direction:
        prev.key === colId && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // ====================================================================================
  // TABLE CONFIGURATION
  // ====================================================================================

  /**
   * @constant tableColumns
   * @type {Array<Object>}
   * @description Complete table column configuration including serial number
   * Combines the S.No column with user-defined columns
   *
   * @structure
   * [
   *   { id: 'sno', label: 'S.No', width: 80, sortable: false },
   *   ...columns (user-defined)
   * ]
   *
   * @notes
   * - S.No column is always first and not sortable
   * - Width 80px provides enough space for 3-digit numbers
   * - sortable: false prevents sorting on serial numbers
   */
  const tableColumns = [
    { id: "sno", label: "S.No", width: 80, sortable: false }, // Serial number column
    ...columns, // Spread user-defined columns
  ];

  // ====================================================================================
  // INPUT RENDERING FUNCTIONS
  // ====================================================================================

  /**
   * @function renderInput
   * @description Renders appropriate input component based on field type
   * Dynamically selects input component (TextField, SearchableSelect, MultiSearchableSelect)
   *
   * @param {Object} field - Field configuration object
   * @param {any} value - Current field value
   * @param {string} colId - Column ID
   * @returns {JSX.Element|null} Appropriate input component or null for S.No
   *
   * @inputTypes
   * 1. "singleSelect" -> SearchableSelect component
   * 2. "multiSelect" -> MultiSearchableSelect component
   * 3. Default -> TextField component
   *
   * @fallback
   * - If field is undefined, renders generic TextField
   * - Returns null for S.No column (no input needed)
   *
   * @styling
   * - Consistent height (54px) for all input types
   * - Shrink label for better UX
   */
  // const renderInput = (field, value, colId) => {
  //   // S.No column doesn't need input (calculated automatically)
  //   if (colId === "sno") return null;

  //   // Check if field exists before accessing properties
  //   if (!field) {
  //     // Fallback to text field if no field configuration
  //     return (
  //       <TextField
  //         size="small" // Small variant for compact form
  //         fullWidth // Take full width of table cell
  //         label={colId} // Use column ID as label
  //         value={value || ""} // Current value or empty string
  //         onChange={(e) =>
  //           setEditValues((prev) => ({
  //             ...prev,
  //             [colId]: e.target.value, // Update single field
  //           }))
  //         }
  //         InputLabelProps={{ shrink: true }} // Always shrink label (Material-UI)
  //         sx={{
  //           "& .MuiInputBase-root": { height: 54 }, // Consistent height
  //         }}
  //       />
  //     );
  //   }

  //   // Single select dropdown (SearchableSelect component)
  //   if (field.type === "singleSelect") {
  //     return (
  //       // <SearchableSelect
  //       //   label={field.label} // Field label for dropdown
  //       //   value={value || ""} // Current selected value
  //       //   items={field.options || []} // Dropdown options array
  //       //   getValueKey={(item) => item.value} // Function to extract value key
  //       //   getDisplayLabel={(item) => item.label} // Function to extract display label
  //       //   searchText={searchInputs[colId] || ""} // Search term for this dropdown
  //       //   onSearchChange={(txt) =>
  //       //     setSearchInputs((prev) => ({
  //       //       ...prev,
  //       //       [colId]: txt, // Update search for this column
  //       //     }))
  //       //   }
  //       //   onSelect={(val) =>
  //       //     setEditValues((prev) => ({
  //       //       ...prev,
  //       //       [colId]: val, // Update selected value
  //       //     }))
  //       //   }
  //       //   onClear={() =>
  //       //     setEditValues((prev) => ({
  //       //       ...prev,
  //       //       [colId]: "", // Clear selection
  //       //     }))
  //       //   }
  //       // />
  //       <SearchableSelect
  //         label={field.label} // Field label for dropdown
  //         value={value || ""} // Current selected value
  //         items={field.options || []} // Dropdown options array
  //         getValueKey={(item) => item.value} // Function to extract value key
  //         getDisplayLabel={(item) => item.label} // Function to extract display label
  //         searchText={searchInputs[colId] || ""} // Search term for this dropdown
  //         onSearchChange={(txt) =>
  //           setSearchInputs((prev) => ({
  //             ...prev,
  //             [colId]: txt, // Update search for this column
  //           }))
  //         }
  //         onSelect={(val) =>
  //           setEditValues((prev) => ({
  //             ...prev,
  //             [colId]: val, // Update selected value
  //           }))
  //         }
  //         onClear={() =>
  //           setEditValues((prev) => ({
  //             ...prev,
  //             [colId]: "", // Clear selection
  //           }))
  //         }
  //         // NEW PROPS FOR SELECTION-ONLY BEHAVIOR
  //         disableSearch={true} // Disable the search input to prevent typing
  //         allowCustomInput={false} // Don't allow custom input, only selection from dropdown
  //         // If you still want search but not custom input, you can set:
  //         // disableSearch={false} but ensure allowCustomInput={false}
  //       />
  //     );
  //   }

  //   // Multi-select dropdown (MultiSearchableSelect component)
  //   if (field.type === "multiSelect") {
  //     // Convert value to array (handle string, array, or null)
  //     const selected = Array.isArray(value) ? value : [];
  //     // Get full option objects for selected values
  //     const selectedOptionObjects = (field.options || []).filter((opt) =>
  //       selected.includes(opt.value),
  //     );

  //     return (
  //       <MultiSearchableSelect
  //         label={field.label}
  //         items={field.options || []}
  //         selectedItems={selectedOptionObjects} // Selected items as objects
  //         searchText={searchInputs[colId] || ""}
  //         getValueKey={(item) => item.value}
  //         getDisplayLabel={(item) => item.label}
  //         getCheckedStatus={(item) => selected.includes(item.value)} // Check if item is selected
  //         onSearchChange={(txt) =>
  //           setSearchInputs((prev) => ({
  //             ...prev,
  //             [colId]: txt,
  //           }))
  //         }
  //         onToggle={(item, isChecked) => {
  //           setEditValues((prev) => {
  //             const current = Array.isArray(prev[colId]) ? prev[colId] : [];
  //             const updated = isChecked
  //               ? current.filter((v) => v !== item.value) // Remove if checked (deselecting)
  //               : [...current, item.value]; // Add if unchecked (selecting)
  //             return { ...prev, [colId]: updated };
  //           });
  //         }}
  //         clearBtn={false} // Don't show clear button in multi-select
  //       />
  //     );
  //   }

  //   // Default: Text field for text, number, or unknown types
  //   return (
  //     <TextField
  //       size="small"
  //       fullWidth
  //       label={field.label || colId} // Use field label or column ID
  //       value={value || ""}
  //       onChange={(e) =>
  //         setEditValues((prev) => ({
  //           ...prev,
  //           [colId]: e.target.value,
  //         }))
  //       }
  //       InputLabelProps={{ shrink: true }}
  //       sx={{
  //         "& .MuiInputBase-root": { height: 54 }, // Consistent height
  //       }}
  //     />
  //   );
  // };

  // ====================================================================================
  // VALIDATION FUNCTIONS
  // ====================================================================================
/**
 * @function renderInput
 * @description Renders appropriate input component based on field type
 * Dynamically selects input component (TextField, SearchableSelect, MultiSearchableSelect)
 *
 * @param {Object} field - Field configuration object
 * @param {any} value - Current field value
 * @param {string} colId - Column ID
 * @returns {JSX.Element|null} Appropriate input component or null for S.No
 */
const renderInput = (field, value, colId) => {
  // S.No column doesn't need input (calculated automatically)
  if (colId === "sno") return null;

  // Check if field exists before accessing properties
  if (!field) {
    // 🔥 FIX: Always convert value to string to preserve leading zeros
    const stringValue = value != null ? String(value) : "";
    
    return (
      <TextField
        size="small" // Small variant for compact form
        fullWidth // Take full width of table cell
        label={colId} // Use column ID as label
        value={stringValue} // Use string value to preserve leading zeros
        onChange={(e) =>
          setEditValues((prev) => ({
            ...prev,
            [colId]: e.target.value, // Keep as string, don't convert to number
          }))
        }
        InputLabelProps={{ shrink: true }} // Always shrink label (Material-UI)
        sx={{
          "& .MuiInputBase-root": { height: 54 }, // Consistent height
        }}
        // 🔥 FIX: Ensure input type is text, not number
        type="text"
        // If you want to allow only numbers but preserve leading zeros, use pattern instead
        // inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
      />
    );
  }

  // Single select dropdown (SearchableSelect component)
  if (field.type === "singleSelect") {
    return (
      <SearchableSelect
        label={field.label} // Field label for dropdown
        value={value || ""} // Current selected value
        items={field.options || []} // Dropdown options array
        getValueKey={(item) => item.value} // Function to extract value key
        getDisplayLabel={(item) => item.label} // Function to extract display label
        searchText={searchInputs[colId] || ""} // Search term for this dropdown
        onSearchChange={(txt) =>
          setSearchInputs((prev) => ({
            ...prev,
            [colId]: txt, // Update search for this column
          }))
        }
        onSelect={(val) =>
          setEditValues((prev) => ({
            ...prev,
            [colId]: val, // Update selected value
          }))
        }
        onClear={() =>
          setEditValues((prev) => ({
            ...prev,
            [colId]: "", // Clear selection
          }))
        }
        // NEW PROPS FOR SELECTION-ONLY BEHAVIOR
        disableSearch={true} // Disable the search input to prevent typing
        allowCustomInput={false} // Don't allow custom input, only selection from dropdown
      />
    );
  }

  // Multi-select dropdown (MultiSearchableSelect component)
  if (field.type === "multiSelect") {
    // Convert value to array (handle string, array, or null)
    const selected = Array.isArray(value) ? value : [];
    // Get full option objects for selected values
    const selectedOptionObjects = (field.options || []).filter((opt) =>
      selected.includes(opt.value),
    );

    return (
      <MultiSearchableSelect
        label={field.label}
        items={field.options || []}
        selectedItems={selectedOptionObjects} // Selected items as objects
        searchText={searchInputs[colId] || ""}
        getValueKey={(item) => item.value}
        getDisplayLabel={(item) => item.label}
        getCheckedStatus={(item) => selected.includes(item.value)} // Check if item is selected
        onSearchChange={(txt) =>
          setSearchInputs((prev) => ({
            ...prev,
            [colId]: txt,
          }))
        }
        onToggle={(item, isChecked) => {
          setEditValues((prev) => {
            const current = Array.isArray(prev[colId]) ? prev[colId] : [];
            const updated = isChecked
              ? current.filter((v) => v !== item.value) // Remove if checked (deselecting)
              : [...current, item.value]; // Add if unchecked (selecting)
            return { ...prev, [colId]: updated };
          });
        }}
        clearBtn={false} // Don't show clear button in multi-select
      />
    );
  }

  // 🔥 FIX: For all other field types (including text), always use string value
  const stringValue = value != null ? String(value) : "";

  // Default: Text field for text, number, or unknown types
  return (
    <TextField
      size="small"
      fullWidth
      label={field.label || colId} // Use field label or column ID
      value={stringValue} // Use string value to preserve leading zeros
      onChange={(e) =>
        setEditValues((prev) => ({
          ...prev,
          [colId]: e.target.value, // Keep as string
        }))
      }
      InputLabelProps={{ shrink: true }}
      sx={{
        "& .MuiInputBase-root": { height: 54 }, // Consistent height
      }}
      // 🔥 FIX: Explicitly set type to "text" to prevent numeric conversion
      type="text"
      // If you need numeric keyboard on mobile but still want to preserve leading zeros:
      // inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
    />
  );
};
  /**
   * @function getLabelById
   * @description Gets label for a field by ID
   * Falls back to column ID if label not found
   * Used for validation error messages
   *
   * @param {string} id - Field ID to look up
   * @returns {string} Field label or ID if label not found
   *
   * @lookupOrder
   * 1. Check editValuesValidate array (for fields being edited)
   * 2. Check formFields array (for configured form fields)
   * 3. Fallback to the ID itself
   *
   * @example
   * getLabelById('firstName') // 'First Name'
   * getLabelById('unknownId') // 'unknownId' (fallback)
   */
  const getLabelById = (id) => {
    // Check editValuesValidate array first (contains validation info)
    if (editValuesValidate && Array.isArray(editValuesValidate)) {
      const item = editValuesValidate.find((obj) => obj.id === id);
      return item ? item.label : id;
    }

    // Fallback to formFields configuration
    const field = formFields.find((f) => f.id === id);
    return field ? field.label : id;
  };

  /**
   * @function funValidate
   * @description Validates edit values for required fields
   * Checks that all required fields have non-empty values
   *
   * @param {Object} editValues - Values to validate (key-value pairs)
   * @returns {boolean} True if validation passes, false otherwise
   *
   * @validationRules
   * 1. Skip S.No field (always valid)
   * 2. String fields: must not be empty after trimming
   * 3. Array fields (multi-select): must not be empty array
   * 4. Other types: no validation (considered valid)
   *
   * @errorHandling
   * - Shows SweetAlert with field label in error message
   * - Returns false on first validation failure (short-circuit)
   *
   * @example
   * funValidate({name: 'John', category: ''}) // false, shows "Category is required"
   * funValidate({name: 'John', tags: []}) // false, shows "Tags is required"
   */
  const funValidate = (editValues) => {
    // Iterate through all fields in editValues
    for (const key in editValues) {
      if (key === "sno") continue; // Skip serial number field

      const value = editValues[key];
      const label = getLabelById(key); // Get user-friendly label for error message

      // Validate string fields (must not be empty after trimming)
      if (typeof value === "string" && value.trim() === "") {
        Swal.fire({
          title: "Failed to add",
          text: `${label} is required`,
          icon: "warning",
        });
        return false;
      }

      // Validate array fields (multi-select must have at least one selection)
      if (Array.isArray(value) && value.length === 0) {
        Swal.fire({
          title: "Failed to add",
          text: `${label} is required`,
          icon: "warning",
        });
        return false;
      }
    }
    return true; // All validations passed
  };

  // ====================================================================================
  // RENDER LOGIC
  // ====================================================================================

  /**
   * @constant hasData
   * @type {boolean}
   * @description Determines if table should show data or empty state
   * True if table has data OR is in new row mode (showing add form)
   *
   * @logic
   * - tableData.length > 0: Has existing data
   * - newRowMode: Adding new data (shows empty form row)
   *
   * @usage
   * Controls conditional rendering of table vs. empty state message
   */
  const hasData = tableData.length > 0 || newRowMode;

  // ====================================================================================
  // JSX RENDER
  // ====================================================================================

  return (
    <>
      {/* Hidden file input for upload (controlled by button click) */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: "none" }}
        accept={uploadAcceptedFormats}
        onChange={handleFileSelect}
      />

      {/* HEADER SECTION: Search and Action Buttons */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
      >
        {/* Search field (conditionally rendered) */}
        {searchable && (
          <TextField
            size="small"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ width: 240 }}
          />
        )}

        {/* Action buttons container */}
        <Stack direction="row" spacing={1}>
          {/* Export to Excel button (conditionally rendered) */}
          {showExportButton && (
            <Tooltip title="Download Template">
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={exportTableToExcel}
                sx={{
                  borderColor: color,
                  color: color,
                }}
              >
                {exportButtonLabel}
              </Button>
            </Tooltip>
          )}

          {/* Upload Excel button (conditionally rendered) */}
          {showUploadButton && (
            <Tooltip title="Upload Excel file">
              <Button
                variant="outlined"
                startIcon={<UploadFile />}
                onClick={openUploadDialog}
                sx={{
                  borderColor: color,
                  color: color,
                }}
              >
                {uploadButtonLabel}
              </Button>
            </Tooltip>
          )}

          {/* Add new row button (conditionally rendered) */}
          {showAddButton && (
            <AddButton color={color} onClick={handleAddClick}>
              Add
            </AddButton>
          )}
        </Stack>
      </Box>

      {/* MAIN TABLE SECTION OR EMPTY STATE */}
      {hasData ? (
        <>
          {/* TABLE CONTAINER with border and scroll */}
          <TableContainer
            sx={{
              border: "1px solid #E5E7EB", // Light gray border
              borderRadius: 3, // Rounded corners
              overflow: "auto", // Enable horizontal scroll if needed
            }}
          >
            {/* TABLE with fixed layout and sticky header */}
            <Table stickyHeader sx={{ tableLayout: "fixed", width: "100%" }}>
              {/* TABLE HEADER */}
              <TableHead>
                <TableRow>
                  {/* Render all column headers */}
                  {tableColumns.map((col) => (
                    <TableCell
                      key={col.id}
                      sx={{
                        backgroundColor: color, // Header background color
                        color: "#fff", // White text
                        fontWeight: 700, // Bold font
                        width: col.width || "auto", // Custom or auto width
                        textAlign: col.id === "sno" ? "center" : "center", // Center alignment
                      }}
                    >
                      {col.sortable !== false ? (
                        // Sortable header with TableSortLabel
                        <TableSortLabel
                          active={sortConfig.key === col.id}
                          direction={sortConfig.direction}
                          onClick={() => handleSort(col.id)}
                          sx={{ color: "#fff !important" }} // Force white color
                        >
                          {col.label}
                        </TableSortLabel>
                      ) : (
                        // Non-sortable header (e.g., S.No)
                        col.label
                      )}
                    </TableCell>
                  ))}

                  {/* ACTIONS COLUMN HEADER (conditionally rendered) */}
                  {/* {enableActions && (
                    <TableCell
                      align="center"
                      sx={{
                        backgroundColor: color,
                        color: "#fff",
                        fontWeight: 700,
                        width: 120, // Fixed width for actions column
                      }}
                    >
                      Actions
                    </TableCell>
                  )} */}
                  {enableActions && (
                    <TableCell
                      align="center"
                      sx={{
                        backgroundColor: color,
                        color: "#fff",
                        fontWeight: 700,
                        width: 120, // Fixed width for actions column
                        position: "sticky", // Add sticky positioning
                        right: 0, // Stick to the right
                        zIndex: 11, // Higher z-index to stay above other cells
                        boxShadow: "-6px 0 8px -4px rgba(0,0,0,0.2)", // Left shadow for depth
                        borderLeft: "1px solid rgba(255,255,255,0.3)",
                      }}
                    >
                      Actions
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>

              {/* TABLE BODY with data rows */}
              <TableBody>
                {/* Render paginated data rows */}
                {paginatedData.map((row, index) => {
                  // Calculate global index (across all pages)
                  const globalIndex = page * rowsPerPage + index;

                  return (
                    <TableRow key={globalIndex} hover>
                      {/* SERIAL NUMBER CELL (always first) */}
                      <TableCell align="center">{globalIndex + 1}</TableCell>

                      {/* DATA CELLS for each column */}
                      {columns.map((col) => {
                        // Find field configuration for this column
                        const field = formFields.find((f) => f.id === col.id);

                        // Determine field type (from formFields or columns config)
                        const colType =
                          col.type || (field ? field.type : "text");

                        // Create field configuration object with type
                        const fieldWithType = field
                          ? field
                          : {
                              id: col.id,
                              label: col.label,
                              type: colType,
                            };

                        return (
                          <TableCell key={col.id}>
                            {/* Conditional rendering: edit mode or view mode */}
                            {editingRowIndex === globalIndex
                              ? // EDIT MODE: Render input component
                                renderInput(
                                  fieldWithType,
                                  editValues[col.id],
                                  col.id,
                                )
                              : // VIEW MODE: Display value (or "-" for null/undefined)
                                (row[col.id] ?? "-")}
                          </TableCell>
                        );
                      })}

                      {/* ACTIONS CELL (conditionally rendered) */}
                      {enableActions && (
                        <TableCell
                          align="center"
                          sx={{
                            position: "sticky", // Make it sticky
                            right: 0, // Stick to the right
                            backgroundColor: "#fff",
                            zIndex: 10, // Stays above other cells when scrolling
                            boxShadow: "-6px 0 8px -4px rgba(0,0,0,0.15)",
                            borderLeft: "1px solid #e0e0e0",
                            width: 120, // Fixed width for consistency
                          }}
                        >
                          {editingRowIndex === globalIndex ? (
                            // EDIT MODE ACTIONS: Save and Cancel
                            <>
                              <IconButton
                                size="small"
                                onClick={() => {
                                  handleSaveEdit(editValues, globalIndex);
                                }}
                              >
                                <Save fontSize="small" />
                              </IconButton>

                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  setEditingRowIndex(null);
                                  setSearchInputs({}); // Clear search inputs
                                }}
                              >
                                <Clear fontSize="small" />
                              </IconButton>
                            </>
                          ) : (
                            // VIEW MODE ACTIONS: Edit and Delete
                            <>
                              <IconButton
                                size="small"
                                onClick={() => {
                                  // Check if parent provided onEditClick handler
                                  if (onEditClick) {
                                    // Pass row data and index to parent for external handling
                                    onEditClick(globalIndex, row);
                                  } else {
                                    // DEFAULT: Edit within table (internal handling)
                                    setEditingRowIndex(globalIndex);
                                    const fixed = { ...row };
                                    // Process multi-select values (convert string to array if needed)
                                    formFields.forEach((field) => {
                                      if (field.type === "multiSelect") {
                                        const val = row[field.id];
                                        if (typeof val === "string") {
                                          // Convert comma-separated string to array
                                          fixed[field.id] = val
                                            ? val
                                                .split(",")
                                                .map((v) => v.trim())
                                            : [];
                                        }
                                        if (val == null) {
                                          fixed[field.id] = [];
                                        }
                                      }
                                    });
                                    setEditValues(fixed);
                                  }
                                }}
                              >
                                <Edit fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDelete(globalIndex)}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}

                {/* NEW ROW FORM (when in add mode) */}
                {newRowMode && (
                  <TableRow>
                    {columns.map((col) => {
                      const field = formFields.find((f) => f.id === col.id);
                      // Determine field type
                      const colType = col.type || (field ? field.type : "text");
                      const fieldWithType = field
                        ? field
                        : {
                            id: col.id,
                            label: col.label,
                            type: colType,
                          };

                      return (
                        <TableCell key={col.id}>
                          {renderInput(
                            fieldWithType,
                            editValues[col.id],
                            col.id,
                          )}
                        </TableCell>
                      );
                    })}
                    {/* ACTIONS FOR NEW ROW: Save and Cancel */}
                    {enableActions && (
                      <TableCell
                        align="center"
                        sx={{
                          position: "sticky", // Make it sticky
                          right: 0, // Stick to the right
                          backgroundColor: "#fff",
                          zIndex: 10, // Stays above other cells when scrolling
                          boxShadow: "-6px 0 8px -4px rgba(0,0,0,0.15)",
                          borderLeft: "1px solid #e0e0e0",
                          width: 120, // Fixed width for consistency
                        }}
                      >
                        <IconButton
                          size="small"
                          onClick={() => {
                            const validation = funValidate(editValues);
                            if (validation) {
                              onSubmit(editValues, null); // Call parent onSubmit
                              setNewRowMode(false);
                              setSearchInputs({});
                            }
                          }}
                        >
                          <Save fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setNewRowMode(false)}
                        >
                          <Clear fontSize="small" />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* PAGINATION CONTROLS (only if there's data) */}
          {tableData.length > 0 && sortedData.length > 0 && (
            <Box display="flex" justifyContent="space-between" mt={2}>
              {/* PAGE INFO: "1-10 of 100" */}
              <Typography variant="body2" color="textSecondary">
                {`${page * rowsPerPage + 1}–${Math.min(
                  sortedData.length,
                  (page + 1) * rowsPerPage,
                )} of ${sortedData.length}`}
              </Typography>

              {/* PAGINATION BUTTONS */}
              <Box display="flex" gap={1}>
                {/* First Page Button */}
                <IconButton
                  onClick={() => setPage(0)}
                  disabled={page === 0}
                  size="small"
                >
                  <FirstPage />
                </IconButton>

                {/* Previous Page Button */}
                <IconButton
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  size="small"
                >
                  <ChevronLeft />
                </IconButton>

                {/* Next Page Button */}
                <IconButton
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={page >= pageCount - 1}
                  size="small"
                >
                  <ChevronRight />
                </IconButton>

                {/* Last Page Button */}
                <IconButton
                  onClick={() => setPage(pageCount - 1)}
                  disabled={page >= pageCount - 1}
                  size="small"
                >
                  <LastPage />
                </IconButton>
              </Box>
            </Box>
          )}

          {/* UPLOAD DIALOG (only rendered when uploadDialogOpen is true) */}
        </>
      ) : (
        // EMPTY STATE (no data and not in add mode)
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            py: 10,
            border: "1px solid #E5E7EB",
            borderRadius: 3,
            backgroundColor: "#f9fafb",
          }}
        >
          <ErrorOutline
            sx={{
              fontSize: 80,
              color: "#94A3B8",
              mb: 2,
            }}
          />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            {error || emptyMessage || "No Data Available"}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {showUploadButton
              ? "Upload an Excel file or use Add button to create records"
              : "Use the Add button to create new records"}
          </Typography>
        </Box>
      )}

      {/* DUPLICATE UPLOAD DIALOG (always rendered, controlled by uploadDialogOpen) 
          This ensures the dialog works even when table has no data */}
      <Dialog
        open={uploadDialogOpen}
        onClose={handleUploadCancel}
        //sx={{  color: "#fff" }}
      >
        <DialogTitle sx={{ backgroundColor: headerColor, color: "#fff" }}>
          <Box display="flex" alignItems="center" gap={1}>
            <CloudUpload />
            <Typography variant="h6">Upload Modified Excel File</Typography>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="body1" paragraph>
            {uploadInstructions}
          </Typography>

          <Typography variant="body2" color="text.secondary" paragraph>
            Upload the Excel file that you downloaded and modified. Make sure to
            use the dropdowns for non-numeric columns.
          </Typography>

          {/* File upload area (same as above) */}
          <Box
            sx={{
              border: "2px dashed",
              borderColor: uploadedFile ? "success.main" : "grey.400",
              borderRadius: 2,
              p: 3,
              textAlign: "center",
              backgroundColor: uploadedFile ? "success.lightest" : "grey.50",
              mb: 2,
            }}
          >
            {uploading ? (
              <Box>
                <LinearProgress sx={{ mb: 2 }} />
                <Typography>Processing file...</Typography>
              </Box>
            ) : uploadedFile ? (
              <Box>
                <Typography variant="body1" color="success.main" gutterBottom>
                  ✓ File selected: {uploadedFile.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Size: {(uploadedFile.size / 1024).toFixed(2)} KB
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Records found: {uploadedData.length}
                </Typography>
              </Box>
            ) : (
              <Box>
                <CloudUpload sx={{ fontSize: 48, color: "grey.500", mb: 1 }} />
                <Typography variant="body1" gutterBottom>
                  Drag & drop your Excel file here or click to browse
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Supported formats: .xlsx, .xls, .csv
                </Typography>
              </Box>
            )}

            <Button
              variant="contained"
              component="label"
              disabled={uploading}
              sx={{ mt: 2 }}
            >
              {uploadedFile ? "Change File" : "Browse Files"}
              <VisuallyHiddenInput
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
              />
            </Button>
          </Box>

          {/* Error message */}
          {uploadError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <div dangerouslySetInnerHTML={{ __html: uploadError }} />
            </Alert>
          )}

          {/* Success message */}
          {uploadSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              File loaded successfully! Found {uploadedData.length} records.
              {previewData.length > 0 && (
                <>
                  <br />
                  <Typography variant="caption">
                    First {Math.min(5, previewData.length)} records will be
                    added.
                  </Typography>
                </>
              )}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleUploadCancel} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleUploadConfirm}
            variant="contained"
            disabled={!uploadSuccess}
            sx={{ backgroundColor: headerColor }}
          >
            Upload Data
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

// ====================================================================================
// EXPORT
// ====================================================================================

/**
 * @exports CommonDataTable
 * @default
 * @description Default export of the CommonDataTable component
 *
 * @module CommonDataTable
 * @type {React.Component}
 */
export default CommonDataTable;
