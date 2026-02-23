/**
 * @fileoverview Common Data Table with Inline Editing and CRUD Operations
 * @module TableDataWithEditDelete
 * 
 * @description
 * A highly interactive and editable data table component built with Material-UI.
 * Provides comprehensive CRUD (Create, Read, Update, Delete) operations with inline editing,
 * search, sorting, pagination, and various input types including multi-select dropdowns.
 * Designed for managing dynamic datasets with complex form interactions.
 * 
 * Key Features:
 * - Inline editing for rows with save/cancel functionality
 * - Add new rows with form validation
 * - Delete rows with confirmation
 * - Support for multiple input types: text, single-select, multi-select
 * - Search filtering with real-time results
 * - Column sorting with visual indicators
 * - Configurable pagination
 * - Loading skeletons for better UX
 * - Form validation with user-friendly error messages
 * - Customizable actions column
 * 
 * Component Props:
 * - columns: Array of column configuration objects
 * - data: Array of data objects to display
 * - searchable: Enable/disable search functionality
 * - color: Theme color for header and buttons
 * - formFields: Form field configuration for edit/add operations
 * - onSubmit: Callback for saving new/edited rows
 * - showAddButton: Show/hide add button
 * - error: Custom error message
 * - emptyMessage: Custom empty state message
 * - enableActions: Enable/disable action buttons column
 * - onDelete: Callback for row deletion
 * 
 * Usage Example:
 * ```jsx
 * <TableDataWithEditDelete
 *   columns={columns}
 *   data={data}
 *   searchable={true}
 *   color="#2563EB"
 *   formFields={formFields}
 *   onSubmit={handleSubmit}
 *   showAddButton={true}
 *   enableActions={true}
 *   onDelete={handleDelete}
 * />
 * ```
 * 
 * Input Types Supported:
 * - text: Standard text field
 * - singleSelect: Searchable single select dropdown
 * - multiSelect: Searchable multi-select with checkboxes
 * - multiSelectWithoutCheckbox: Multi-select with Material-UI native component
 * 
 * @author
 * Dinesh Ram
 * 
 * @version 1.0.0
 * @since 15-01-2026
 */

import React, { useState, useEffect, useMemo } from "react";
import {
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
    TextField,
    TableSortLabel,
    IconButton,
    MenuItem,
} from "@mui/material";
import {
    FirstPage,
    LastPage,
    ChevronLeft,
    ChevronRight,
    ErrorOutline,
    Edit,
    Delete, Save, Clear
} from "@mui/icons-material";
import { AddButton } from "src/components/ui/Button";
import Swal from "sweetalert2";
import SearchableSelect from "./SearchableSelect";
import MultiSearchableSelect from "./MultiSearchableSelect";
import { Skeleton } from "@mui/material";

/**
 * TableDataWithEditDelete Component with Inline Editing
 * 
 * @param {Object} props - Component properties
 * @param {Array<Object>} props.columns - Column configuration array
 * @param {Array<Object>} props.data - Data to display in the table
 * @param {boolean} [props.searchable=true] - Enable search functionality
 * @param {string} [props.color="#2563EB"] - Theme color for UI elements
 * @param {Array<Object>} [props.formFields=[]] - Form field configurations for editing
 * @param {Function} [props.onSubmit] - Callback for saving new/edited rows
 * @param {boolean} [props.showAddButton=true] - Show/hide add button
 * @param {string} [props.error] - Custom error message
 * @param {string} [props.emptyMessage] - Custom empty state message
 * @param {boolean} [props.enableActions=true] - Enable action buttons column
 * @param {Function} [props.onDelete] - Callback for row deletion
 * @returns {JSX.Element} Interactive data table with inline editing
 */
const TableDataWithEditDelete = ({
    columns = [],
    data = [],
    searchable = true,
    color = "#2563EB",

    formFields = [],
    onSubmit,

    showAddButton = true,
    error = null,
    emptyMessage = null,
    enableActions = true,
    onDelete,
}) => {
    /* ------------------------------------------------------------------
     * State Management
     * ------------------------------------------------------------------ */
    
    /** @type {[Array<Object>, Function]} Local table data state */
    const [tableData, setTableData] = useState(data);
    
    /** @type {[string, Function]} Search term for filtering */
    const [searchTerm, setSearchTerm] = useState("");
    
    /** @type {[Object, Function]} Sort configuration (key and direction) */
    const [sortConfig, setSortConfig] = useState({ key: "", direction: "asc" });
    
    /** @type {[number, Function]} Current page index (0-based) */
    const [page, setPage] = useState(0);
    
    /** @type {[number, Function]} Number of rows per page (fixed) */
    const [rowsPerPage] = useState(10);
    
    /** @type {[number|null, Function]} Index of row currently being edited */
    const [editingRowIndex, setEditingRowIndex] = useState(null);
    
    /** @type {[boolean, Function]} Flag indicating new row mode */
    const [newRowMode, setNewRowMode] = useState(false);
    
    /** @type {[Object, Function]} Values for the currently edited row */
    const [editValues, setEditValues] = useState({});
    
    /** @type {[Array<Object>, Function]} Field validation configuration */
    const [editValuesValidate, setEditValuesValidate] = useState({
        label: "",
        data: ""
    });
    
    /** @type {[Object, Function]} Search inputs for select components */
    const [searchInputs, setSearchInputs] = useState({});
    
    /** @type {[boolean, Function]} Loading state for skeleton display */
    const [loading, setLoading] = useState(true);

    /* ------------------------------------------------------------------
     * Effects for Data Synchronization
     * ------------------------------------------------------------------ */
    
    /**
     * Effect to sync external data with local state
     */
    useEffect(() => {
        setTableData(data);
        setTimeout(() => {
            setLoading(false);
        }, 1500)
    }, [data]);

    /* ------------------------------------------------------------------
     * Derived Data Computations (Memoized)
     * ------------------------------------------------------------------ */
    
    /**
     * Filtered data based on search term
     * @type {Array<Object>}
     */
    const filteredData = useMemo(() => {
        if (!searchTerm.trim()) return tableData;

        return tableData.filter((row) =>
            Object.values(row).some((val) =>
                String(val ?? "")
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
            )
        );
    }, [tableData, searchTerm]);

    /**
     * Sorted data based on sort configuration
     * @type {Array<Object>}
     */
    const sortedData = useMemo(() => {
        if (!sortConfig.key) return filteredData;

        return [...filteredData].sort((a, b) => {
            const va = a[sortConfig.key];
            const vb = b[sortConfig.key];

            if (va == null && vb == null) return 0;
            if (va == null) return sortConfig.direction === "asc" ? -1 : 1;
            if (vb == null) return sortConfig.direction === "asc" ? 1 : -1;

            return va < vb
                ? sortConfig.direction === "asc" ? -1 : 1
                : va > vb
                    ? sortConfig.direction === "asc" ? 1 : -1
                    : 0;
        });
    }, [filteredData, sortConfig]);

    /**
     * Paginated data slice for current page
     * @type {Array<Object>}
     */
    const paginatedData = useMemo(() => {
        const start = page * rowsPerPage;
        return sortedData.slice(start, start + rowsPerPage);
    }, [sortedData, page, rowsPerPage]);

    /**
     * Total number of pages based on data and rows per page
     * @type {number}
     */
    const pageCount = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));
    
    /**
     * Total number of columns including actions column
     * @type {number}
     */
    const totalColumns = columns.length + (enableActions ? 1 : 0);

    /* ------------------------------------------------------------------
     * Action Handlers
     * ------------------------------------------------------------------ */
    
    /**
     * Handles row deletion
     * 
     * @param {number} globalIndex - Global index of row to delete
     */
    const handleDelete = (globalIndex) => {
        // Update local table
        setTableData(prev => prev.filter((_, idx) => idx !== globalIndex));

        // Also update parent data
        if (onDelete) onDelete(globalIndex);
    };

    /**
     * Opens add new row mode
     */
    const handleOpenAddRow = () => {
        setNewRowMode(true);
        setEditingRowIndex(null);   // ✅ already present (good)

        const emptyRow = {};
        formFields.forEach((f) => {
            emptyRow[f.id] = f.type === "multiSelect" ? [] : "";
        });

        setEditValues(emptyRow);
        setEditValuesValidate(
            formFields.map(item => ({
                id: item.id,
                label: item.label
            }))
        );

        setSearchInputs({});
    };

    /**
     * Handles column sorting
     * 
     * @param {string} colId - Column ID to sort by
     */
    const handleSort = (colId) => {
        setSortConfig((prev) => ({
            key: colId,
            direction:
                prev.key === colId && prev.direction === "asc"
                    ? "desc"
                    : "asc",
        }));
    };

    /* ------------------------------------------------------------------
     * Helper Functions
     * ------------------------------------------------------------------ */
    
    /**
     * Gets the display label for a field by ID
     * 
     * @param {string} id - Field ID
     * @returns {string} Field label
     */
    const getLabelById = (id) => {
        if (Array.isArray(editValuesValidate)) {
            const item = editValuesValidate.find(obj => obj.id === id);
            return item ? item.label : id;
        }
        return id;
    };

    /**
     * Validates edit values before submission
     * 
     * @param {Object} editValues - Values to validate
     * @returns {boolean} Validation result
     */
    const funValidate = (editValues) => {
        for (const key in editValues) {
            const value = editValues[key];

            const label = getLabelById(key);
            // Case 1: Text fields (empty string)
            if (typeof value === "string" && value.trim() === "") {
                Swal.fire({
                    title: "Failed to add",
                    text: `${label} is required`,
                    icon: "warning",
                });
                return false;
            }

            // Case 2: Multi-select fields (empty array)
            if (Array.isArray(value) && value.length === 0) {
                Swal.fire({
                    title: "Failed to add",
                    text: `${label} is required`,
                    icon: "warning",
                });
                return false;
            }
        }
        return true;
    };

    /**
     * Converts field value to display format
     * 
     * @param {*} value - Field value
     * @param {Object} field - Field configuration
     * @returns {string} Display value
     */
    const getDisplayValue = (value, field) => {
        if (field.type === "singleSelect") {
            const option = field.options.find(opt => opt.value === value);
            return option ? option.label : value;
        }
        if (field.type === "multiSelect") {
            if (!value) return "-";
            const ids = typeof value === "string" ? value.split(",").map(v => v.trim()) : value;
            const labels = ids.map(id => {
                const option = field.options.find(opt => opt.value === id);
                return option ? option.label : id;
            });
            return labels.join(", ");
        }
        if (field.type === "multiSelectWithoutCheckbox") {
            if (!value) return "-";

            const ids =
                typeof value === "string"
                    ? value.split(",").map(v => v.trim())
                    : Array.isArray(value)
                        ? value
                        : [];

            const labels = ids.map(id => {
                const option = field.options.find(opt => opt.value === String(id));
                return option ? option.label : id;
            });

            return labels.join(", ");
        }

        return value ?? "-";
    };

    /* ------------------------------------------------------------------
     * Input Component Rendering
     * ------------------------------------------------------------------ */
    
    /**
     * Renders appropriate input component based on field type
     * 
     * @param {Object} field - Field configuration
     * @param {*} value - Current field value
     * @param {string} colId - Column ID
     * @returns {JSX.Element} Input component
     */
    const renderInput = (field, value, colId) => {
        // SINGLE SELECT
        if (field.type === "singleSelect") {
            return (
                <SearchableSelect
                    label={field.label}
                    value={editValues[colId] || ""}
                    items={field.options}
                    getValueKey={(item) => item.value}
                    getDisplayLabel={(item) => item.label}
                    searchText={searchInputs[colId] || ""}
                    onSearchChange={(txt) =>
                        setSearchInputs(prev => ({
                            ...prev,
                            [colId]: txt,
                        }))
                    }
                    onSelect={(val) =>
                        setEditValues(prev => ({
                            ...prev,
                            [colId]: val,
                        }))
                    }
                    onClear={() =>
                        setEditValues(prev => ({
                            ...prev,
                            [colId]: "",
                        }))
                    }
                />
            );
        }

        // MULTI SELECT
        if (field.type === "multiSelect") {
            const selected = Array.isArray(value) ? value : [];
            const selectedOptionObjects = field.options.filter(opt =>
                selected.includes(opt.value)
            );

            return (
                <MultiSearchableSelect
                    label={field.label}
                    items={field.options}
                    selectedItems={selectedOptionObjects}
                    searchText={searchInputs[colId] || ""}
                    getValueKey={(item) => item.value}
                    getDisplayLabel={(item) => item.label}
                    getCheckedStatus={(item) => selected.includes(item.value)}
                    onSearchChange={(txt) =>
                        setSearchInputs(prev => ({
                            ...prev,
                            [colId]: txt,
                        }))
                    }
                    onToggle={(item, isChecked) => {
                        setEditValues(prev => {
                            const current = Array.isArray(prev[colId]) ? prev[colId] : [];
                            const updated = isChecked
                                ? current.filter(v => v !== item.value)
                                : [...current, item.value];
                            return { ...prev, [colId]: updated };
                        });
                    }}
                    clearBtn={false}
                />
            );
        }

        // MULTI SELECT WITHOUT CHECKBOX (PLAIN MUI)
        if (field.type === "multiSelectWithoutCheckbox") {
            const selectedValues = Array.isArray(value) ? value : [];

            return (
                <TextField
                    select
                    fullWidth
                    size="small"
                    label={field.label}
                    InputLabelProps={{
                        sx: {
                            top: "6px",            // 👈 move label up/down
                        },
                    }}
                    SelectProps={{
                        multiple: true,
                        value: selectedValues,
                        onChange: (e) => {
                            setEditValues(prev => ({
                                ...prev,
                                [colId]: e.target.value,
                            }));
                        },
                        renderValue: (selected) => (
                            <Box
                                sx={{
                                    maxHeight: 60,
                                    overflowY: "auto",
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: 0.5,
                                }}
                            >
                                {selected.map((val) => {
                                    const opt = field.options.find(o => o.value === val);
                                    return opt ? opt.label : val;
                                }).join(", ")}
                            </Box>
                        ),
                        MenuProps: {
                            PaperProps: {
                                sx: {
                                    maxHeight: 220,
                                },
                            },
                        },
                    }}
                    sx={{
                        maxWidth: 300,
                        "& .MuiInputBase-root": {
                            height: 54,   // custom height
                        }
                    }}
                >
                    {field.options.map((option) => (
                        <MenuItem key={option.value} value={option.value} sx={{
                            "&.Mui-selected": {
                                backgroundColor: "#c6e6fc", // light blue
                                color: "#0369A1",
                            },
                            "&.Mui-selected:hover": {
                                backgroundColor: "#BAE6FD",
                            },
                        }}>
                            {option.label}
                        </MenuItem>
                    ))}
                </TextField>
            );
        }


        // TEXT FIELD
        return (
            <TextField
                size="small"
                fullWidth
                label={getLabelById(colId)}       // ⬅️ Floating label added
                value={value || ""}
                onChange={(e) =>
                    setEditValues(prev => ({
                        ...prev,
                        [colId]: e.target.value,
                    }))
                }
                InputLabelProps={{
                    shrink: true,    // ⬅️ Ensures label stays floating when you customize height
                }}
                sx={{
                    "& .MuiInputBase-root": {
                        height: 54,   // custom height
                    }
                }}
            />
        );
    };

    /**
     * Renders skeleton rows for loading state
     * 
     * @returns {JSX.Element[]} Array of skeleton row elements
     */
    const renderSkeletonRows = () => {
        
        return Array.from({ length: 2 }).map((_, index) => (
            <TableRow key={`skeleton-${index}`}>
                {columns.map((col) => (
                    <TableCell key={col.id}>
                        <Skeleton
                            variant="rectangular"
                            height={36}
                            animation="wave"
                            sx={{ borderRadius: 2}}
                        />
                    </TableCell>
                ))}

                {enableActions && (
                    <>
                        <TableCell align="center">
                            <Skeleton
                                variant="circular"
                                width={32}
                                height={32}
                                animation="wave"
                            />
                        </TableCell>
                    </>
                )}
            </TableRow>
        ));
    };

    /* ------------------------------------------------------------------
     * Main Component Render
     * ------------------------------------------------------------------ */
    
    return (
        <>
            {/* HEADER SECTION */}
            <Box display="flex" justifyContent="space-between" mb={2}>
                {/* Search Field */}
                {searchable && (
                    <TextField
                        size="small"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        sx={{ width: 240 }}
                    />
                )}

                {/* Add Button */}
                {showAddButton && (
                    <AddButton color={color} onClick={handleOpenAddRow}>
                        Add
                    </AddButton>
                )}
            </Box>

            {/* TABLE CONTAINER */}
            <TableContainer
                sx={{
                    border: "1px solid #E5E7EB",
                    borderRadius: 3,
                    overflow: "auto",
                }}
            >
                <Table stickyHeader sx={{ tableLayout: "fixed", width: "100%" }}>
                    {/* TABLE HEADER */}
                    <TableHead>
                        <TableRow>
                            {columns.map((col) => (
                                <TableCell
                                    key={col.id}
                                    sx={{
                                        backgroundColor: color,
                                        color: "#fff",
                                        fontWeight: 700,
                                    }}
                                    align="center"
                                >
                                    <TableSortLabel
                                        active={sortConfig.key === col.id}
                                        direction={sortConfig.direction}
                                        onClick={() => handleSort(col.id)}
                                        sx={{ color: "#fff !important" }}
                                    >
                                        {col.label}
                                    </TableSortLabel>
                                </TableCell>
                            ))}

                            {/* Actions Column Header */}
                            {enableActions && (
                                <TableCell
                                    align="center"
                                    sx={{
                                        backgroundColor: color,
                                        color: "#fff",
                                        fontWeight: 700,
                                    }}
                                >
                                    Actions
                                </TableCell>
                            )}
                        </TableRow>
                    </TableHead>

                    {/* TABLE BODY */}
                    <TableBody>
                        {/* LOADING SKELETONS */}
                        {loading ? (
                            renderSkeletonRows()
                        ) : paginatedData.length > 0 ? (
                            // NORMAL DATA ROWS
                            paginatedData.map((row, index) => {
                                const globalIndex =
                                    page * rowsPerPage + index;

                                return (
                                    <TableRow key={globalIndex} hover>
                                        {columns.map((col) => {
                                            const field = formFields.find(
                                                (f) => f.id === col.id
                                            );

                                            return (
                                                <TableCell key={col.id} >
                                                    {editingRowIndex ===
                                                        globalIndex ? (
                                                        // EDIT MODE: Render input
                                                        renderInput(
                                                            field,
                                                            editValues[col.id],
                                                            col.id
                                                        )
                                                    ) : (
                                                        // VIEW MODE: Display value
                                                        field
                                                            ? getDisplayValue(row[col.id], field)
                                                            : row[col.id] ?? "-"
                                                    )}
                                                </TableCell>
                                            );
                                        })}

                                        {/* ACTIONS CELL */}
                                        <TableCell align="center">
                                            {editingRowIndex ===
                                                globalIndex ? (
                                                // EDIT MODE ACTIONS: Save and Cancel
                                                <>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => {
                                                            const validation = funValidate(editValues)
                                                            if (validation) {
                                                                onSubmit(editValues, globalIndex);
                                                                setEditingRowIndex(null);
                                                                setSearchInputs({});   // ✅ ADD THIS
                                                            }
                                                        }}
                                                    >
                                                        <Save fontSize="small" />
                                                    </IconButton>

                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() => {
                                                            setEditingRowIndex(null);
                                                            setSearchInputs({});   // ✅ ADD THIS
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
                                                            setNewRowMode(false);
                                                            setEditingRowIndex(
                                                                globalIndex
                                                            );

                                                            // FIX: convert string → array for multiSelect
                                                            const fixed = {
                                                                ...row,
                                                            };

                                                            formFields.forEach((field) => {
                                                                if (
                                                                    field.type === "multiSelect" ||
                                                                    field.type === "multiSelectWithoutCheckbox"
                                                                ) {
                                                                    const val = row[field.id];

                                                                    if (typeof val === "string") {
                                                                        fixed[field.id] = val
                                                                            ? val.split(",").map(v => v.trim())
                                                                            : [];
                                                                    }

                                                                    // safety
                                                                    if (val == null) {
                                                                        fixed[field.id] = [];
                                                                    }
                                                                }
                                                            });

                                                            setEditValues(fixed);
                                                        }}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>

                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() =>
                                                            handleDelete(
                                                                globalIndex
                                                            )
                                                        }
                                                    >
                                                        <Delete fontSize="small" />
                                                    </IconButton>
                                                </>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        ) : newRowMode ? (
                            null  // Hide empty state when adding new row
                        ) : (
                            // EMPTY STATE
                            <TableRow>
                                <TableCell
                                    colSpan={totalColumns}
                                    align="center"
                                    sx={{ py: 6 }}
                                >
                                    <ErrorOutline
                                        sx={{
                                            fontSize: 48,
                                            color: "#94A3B8",
                                        }}
                                    />
                                    <Typography variant="h6" mt={1}>
                                        {error ||
                                            emptyMessage ||
                                            "No Data Available"}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}

                        {/* INLINE ADD ROW FORM */}
                        {newRowMode && (
                            <TableRow>
                                {columns.map((col) => {
                                    const field = formFields.find(
                                        (f) => f.id === col.id
                                    );

                                    return (
                                        <TableCell key={col.id}>
                                            {field
                                                ? renderInput(
                                                    field,
                                                    editValues[col.id],
                                                    col.id
                                                )
                                                : "-"}
                                        </TableCell>
                                    );
                                })}
                                <TableCell align="center">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            const validation = funValidate(editValues)
                                            if (validation) {
                                                onSubmit(editValues, null);
                                                setNewRowMode(false);
                                                setSearchInputs({});   // ✅ ADD THIS
                                            }
                                        }}
                                    >
                                        <Save fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => setNewRowMode(false)}>
                                        <Clear fontSize="small" />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* PAGINATION CONTROLS */}
            <Box
                display="flex"
                justifyContent="space-between"
                mt={2}
            >
                {/* RESULTS COUNTER */}
                <Typography variant="body2">
                    {sortedData.length === 0
                        ? "0–0 of 0"
                        : `${page * rowsPerPage + 1}–${Math.min(
                            sortedData.length,
                            (page + 1) * rowsPerPage
                        )} of ${sortedData.length}`}
                </Typography>

                {/* PAGINATION BUTTONS */}
                <Box display="flex" gap={1}>
                    {/* First Page Button */}
                    <IconButton
                        onClick={() => setPage(0)}
                        disabled={page === 0}
                    >
                        <FirstPage />
                    </IconButton>

                    {/* Previous Page Button */}
                    <IconButton
                        onClick={() =>
                            setPage((p) => Math.max(0, p - 1))
                        }
                        disabled={page === 0}
                    >
                        <ChevronLeft />
                    </IconButton>

                    {/* Next Page Button */}
                    <IconButton
                        onClick={() =>
                            setPage((p) =>
                                Math.min(pageCount - 1, p + 1)
                            )
                        }
                        disabled={page >= pageCount - 1}
                    >
                        <ChevronRight />
                    </IconButton>

                    {/* Last Page Button */}
                    <IconButton
                        onClick={() =>
                            setPage(pageCount - 1)
                        }
                        disabled={page >= pageCount - 1}
                    >
                        <LastPage />
                    </IconButton>
                </Box>
            </Box>
        </>
    );
};

export default TableDataWithEditDelete;