/**
 * @fileoverview Common Data Table Component with Excel Export
 * @module TableWithExcel
 * 
 * @description
 * A highly reusable and feature-rich data table component built with Material-UI.
 * Provides advanced functionality including searching, sorting, pagination, keyboard navigation,
 * cell selection, and Excel export capabilities. Designed for displaying tabular data with
 * extensive user interaction features.
 * 
 * Key Features:
 * - Search filtering with real-time results
 * - Column sorting with visual indicators
 * - Configurable pagination with page size options
 * - Keyboard navigation (arrow keys) for cell selection
 * - Visual cell selection with focus highlighting
 * - Excel export functionality with custom file naming
 * - Customizable header colors and styling
 * - Responsive design with scrollable table
 * - Tooltips and accessibility features
 * 
 * Component Props:
 * - columns: Array of column configuration objects
 * - data: Array of data objects to display
 * - title: Optional table title
 * - searchable: Enable/disable search functionality
 * - exportExcel: Enable/disable Excel export
 * - excelFileName: Custom filename for Excel export
 * - headerColor: Custom color for table header
 * 
 * Usage Example:
 * ```jsx
 * <TableWithExcel
 *   columns={columns}
 *   data={data}
 *   title="Employee Records"
 *   searchable={true}
 *   exportExcel={true}
 *   excelFileName="employees"
 *   headerColor="#2563EB"
 * />
 * ```
 * 
 * Keyboard Navigation:
 * - Arrow Up/Down: Navigate between rows
 * - Arrow Left/Right: Navigate between columns
 * - Enter: Activate selected cell (customizable)
 * 
 * Excel Export:
 * - Exports entire sorted/filtered dataset
 * - Maintains column order from configuration
 * - Handles null/undefined values gracefully
 * - Stringifies objects and arrays for readability
 * 
 * @author
 * Dinesh Ram G
 * 
 * @version 1.0.0
 * @since 23-12-2025
 */

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  TextField,
  TableSortLabel,
  IconButton,
  Button,
  Tooltip,
  MenuItem,
} from "@mui/material";
import {
  FirstPage,
  LastPage,
  ChevronLeft,
  ChevronRight,
  Download as DownloadIcon,
} from "@mui/icons-material";

import * as XLSX from "xlsx";
import DependentSectionCard from "src/components/ui/TopColorCard";

/**
 * TableWithExcel Component
 * 
 * @param {Object} props - Component properties
 * @param {Array<Object>} props.columns - Column configuration array
 * @param {Array<Object>} props.data - Data to display in the table
 * @param {string} [props.title] - Optional table title
 * @param {boolean} [props.searchable=true] - Enable search functionality
 * @param {boolean} [props.exportExcel=false] - Enable Excel export
 * @param {string} [props.excelFileName] - Custom filename for Excel export
 * @param {string} [props.headerColor="#2563EB"] - Color for table header
 * @returns {JSX.Element} Reusable data table component
 */
const TableWithExcel = ({
  columns = [],
  data = [],
  title,
  searchable = true,
  exportExcel = false,
  excelFileName,
  headerColor = "#2563EB",
}) => {
  /* ------------------------------------------------------------------
   * State Management
   * ------------------------------------------------------------------ */
  
  /** @type {[string, Function]} Search term for filtering data */
  const [searchTerm, setSearchTerm] = useState("");
  
  /** @type {[Object, Function]} Sort configuration (key and direction) */
  const [sortConfig, setSortConfig] = useState({ key: "", direction: "asc" });
  
  /** @type {[number, Function]} Current page index (0-based) */
  const [page, setPage] = useState(0);
  
  /** @type {[number, Function]} Number of rows per page */
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  /** @type {[number|null, Function]} Global index of selected row in sortedData */
  const [selectedRow, setSelectedRow] = useState(null);
  
  /** @type {[number, Function]} Index of selected column */
  const [selectedCol, setSelectedCol] = useState(0);
  
  /** @type {React.RefObject} Reference to table container for scrolling */
  const tableContainerRef = useRef(null);

  /* ------------------------------------------------------------------
   * Derived Data Computations (Memoized)
   * ------------------------------------------------------------------ */
  
  /**
   * Filtered data based on search term
   * @type {Array<Object>}
   */
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return data;
    return data.filter((row) =>
      Object.values(row).some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      )
    );
  }, [data, searchTerm]);

  /**
   * Sorted data based on sort configuration
   * @type {Array<Object>}
   */
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    const arr = [...filteredData];
    arr.sort((a, b) => {
      const va = a[sortConfig.key];
      const vb = b[sortConfig.key];
      if (va == null && vb == null) return 0;
      if (va == null) return sortConfig.direction === "asc" ? -1 : 1;
      if (vb == null) return sortConfig.direction === "asc" ? 1 : -1;
      if (va < vb) return sortConfig.direction === "asc" ? -1 : 1;
      if (va > vb) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
    return arr;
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

  /* ------------------------------------------------------------------
   * Effects for Selection and Navigation
   * ------------------------------------------------------------------ */
  
  /**
   * Effect to adjust page when selected row changes
   * Ensures selected row is visible in current page
   */
  useEffect(() => {
    if (selectedRow === null) return;
    const newPage = Math.floor(selectedRow / rowsPerPage);
    if (newPage !== page) setPage(newPage);
  }, [selectedRow, rowsPerPage, page]);

  /**
   * Effect to scroll selected cell into view
   */
  useEffect(() => {
    if (selectedRow === null || selectedCol === null) return;
    const selector = `[data-cell='${selectedRow}-${selectedCol}']`;
    const el = document.querySelector(selector);
    if (el && tableContainerRef.current) {
      // scroll parent container so the element is visible
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedRow, selectedCol, page, rowsPerPage]);

  /* ------------------------------------------------------------------
   * Event Handlers
   * ------------------------------------------------------------------ */
  
  /**
   * Handles column sorting
   * 
   * @param {string} colId - Column ID to sort by
   */
  const handleSort = (colId) => {
    setSortConfig((prev) => ({
      key: colId,
      direction:
        prev.key === colId && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  /**
   * Keyboard navigation handler for cell selection
   * 
   * @param {KeyboardEvent} e - Keyboard event
   */
  const handleKeyDown = useCallback(
    (e) => {
      if (!sortedData.length || columns.length === 0) return;

      // If nothing selected yet, initialize to first visible cell
      const totalRows = sortedData.length;
      const totalCols = columns.length;

      // use current selected values; if null, set defaults
      const curRow = selectedRow === null ? 0 : selectedRow;
      const curCol = selectedCol === null ? 0 : selectedCol;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = Math.min(curRow + 1, totalRows - 1);
        setSelectedRow(next);
        // keep same column index if possible
        setSelectedCol((prev) => Math.min(prev ?? 0, totalCols - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevRow = Math.max(curRow - 1, 0);
        setSelectedRow(prevRow);
        setSelectedCol((prev) => Math.min(prev ?? 0, totalCols - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const nextCol = Math.min(curCol + 1, totalCols - 1);
        setSelectedCol(nextCol);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prevCol = Math.max(curCol - 1, 0);
        setSelectedCol(prevCol);
      } else if (e.key === "Enter") {
        // optional: you can handle Enter to do something with selected cell/row
        // console.log('Enter pressed on', curRow, curCol, sortedData[curRow])
      }
    },
    [sortedData, columns.length, selectedRow, selectedCol]
  );

  /**
   * Effect to add/remove keyboard event listener
   */
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  /* ------------------------------------------------------------------
   * Excel Export Functionality
   * ------------------------------------------------------------------ */
  
  /**
   * Exports table data to Excel file
   * 
   * @param {string} [fileName] - Custom filename for the Excel file
   */
  const exportTableToExcel = (fileName = excelFileName + ".xlsx") => {
    if (sortedData.length === 0) return;

    const wb = XLSX.utils.book_new();

    // Build rows as array-of-arrays so column order in Excel matches `columns` array order
    const headerLabels = columns.map((c) => c.label || c.id);
    const headerKeys = columns.map((c) => c.id);

    const rowsAoA = [];
    // first row: header labels
    rowsAoA.push(headerLabels);

    // following rows: data mapped in the same column order
    sortedData.forEach((row) => {
      const rowArr = headerKeys.map((key) => {
        // prefer raw value from row by key; fallback to empty string
        const val = row[key];
        // if value is an object/array, stringify it
        if (val == null) return "";
        if (typeof val === "object") return JSON.stringify(val);
        return String(val);
      });
      rowsAoA.push(rowArr);
    });

    const ws = XLSX.utils.aoa_to_sheet(rowsAoA);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, fileName);
  };

  /* ------------------------------------------------------------------
   * Main Component Render
   * ------------------------------------------------------------------ */
  
  return (
    <DependentSectionCard
      headerColor={headerColor}
      color={headerColor}
    >
      {/* Table Header Section */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
        gap={2}
      >
        {/* Left Section: Title and Search */}
        <Box display="flex" alignItems="center" gap={1}>
          {title && (
            <Typography variant="h6" fontWeight={600}>
              {title}
            </Typography>
          )}

          {searchable && (
            <TextField
              size="small"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(0);
              }}
              sx={{
                width: { xs: "100%", sm: 260 },
                borderRadius: 1,
                borderColor: "black",
              }}
            />
          )}
        </Box>
        
        {/* Right Section: Excel Export */}
        <Box>
          {exportExcel && (
            <Tooltip
              title="Excel Download"
              arrow
              componentsProps={{
                tooltip: {
                  sx: {
                    backgroundColor: "#1a365d",
                    fontSize: "12px",
                    fontWeight: "500",
                    padding: "7px 7px",
                    borderRadius: "25px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                  },
                },
                arrow: {
                  sx: {
                    color: "#1a365d",
                  },
                },
              }}
            >
              <Box
                sx={{
                  cursor: "pointer",
                  backgroundColor: `${headerColor}20`,
                  px: 1,
                  borderRadius: "30%",
                  border: `1px solid ${headerColor}30`,
                }}
              >
                <DownloadIcon
                  sx={{ color: headerColor, mt: 1 }}
                  onClick={() => exportTableToExcel()}
                />
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>

      {/* Table Container with Scrollable Area */}
      <TableContainer
        ref={tableContainerRef}
        sx={{
          border: "1px solid #E5E7EB",
          borderRadius: 3,
          maxHeight: "auto",
          overflow: "auto",
          /* Force scrollbar visibility */
          scrollbarWidth: "auto", // Firefox
          scrollbarColor: "#c1c1c1 transparent",

          "&::-webkit-scrollbar": {
            height: "8px",
            width: "8px",
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#b5b5b5",
            borderRadius: "8px",
          },
          "&::-webkit-scrollbar-track": {
            backgroundColor: "transparent",
          },
        }}
      >
        {/* Main Table */}
        <Table stickyHeader id="common-table-dom">
          {/* Table Header with Sortable Columns */}
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.align || "left"}
                  sx={{
                    fontWeight: 700,
                    color: "#fff",
                    backgroundColor: headerColor,
                    textTransform: "uppercase",
                    whitespace: "normal",
                    lineheight: "1.2",
                    overflow: "visible",
                  }}
                  sortDirection={
                    sortConfig.key === col.id ? sortConfig.direction : false
                  }
                >
                  <TableSortLabel
                    active={sortConfig.key === col.id}
                    direction={sortConfig.direction}
                    onClick={() => handleSort(col.id)}
                    sx={{
                      color: "inherit !important",
                      "&.Mui-active": { color: "inherit" },
                      "& .MuiTableSortLabel-icon": { color: "#fff !important" },
                    }}
                  >
                    {col.label}
                  </TableSortLabel>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          {/* Table Body with Data Rows */}
          <TableBody>
            {paginatedData.length > 0 ? (
              paginatedData.map((row, index) => {
                const globalIndex = page * rowsPerPage + index;
                const isRowSelected = selectedRow === globalIndex;

                return (
                  <TableRow
                    key={globalIndex}
                    hover
                    data-row={globalIndex}
                    selected={isRowSelected}
                    onClick={() => {
                      setSelectedRow(globalIndex);
                      setSelectedCol(0);
                    }}
                    sx={{
                      cursor: "pointer",
                      transition: "all 0.15s",
                      backgroundColor: isRowSelected
                        ? "rgba(37,99,235,0.06)"
                        : "inherit",
                    }}
                  >
                    {columns.map((col, colIndex) => {
                      const isCellSelected =
                        selectedRow === globalIndex && selectedCol === colIndex;

                      return (
                        <TableCell
                          key={col.id}
                          align={col.align || "left"}
                          data-cell={`${globalIndex}-${colIndex}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRow(globalIndex);
                            setSelectedCol(colIndex);
                          }}
                          sx={{
                            borderBottom: "1px solid #E5E7EB", // only horizontal lines
                            borderRight: "none", // remove vertical lines
                            borderLeft: "none",
                            //navigation border
                            outline: isCellSelected
                              ? `1px solid ${headerColor}`
                              : "none",
                            outlineOffset: isCellSelected ? "-2px" : "0px",
                          }}
                        >
                          {col.render
                            ? col.render(row, globalIndex)
                            : row[col.id] ?? "-"}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  align="center"
                  sx={{ py: 4 }}
                >
                  <Typography color="text.secondary">
                    No data available
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Footer: Pagination Controls */}
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        mt={2}
        gap={1}
        sx={{ pt: 2 }}
      >
        {/* Left Section: Rows per page selector */}
        <Box display="flex" alignItems="center" gap={1}>
          <Typography variant="body2" color="text.secondary">
            Show:
          </Typography>

          <TextField
            select
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setPage(0);
            }}
            size="small"
            sx={{ width: 80 }}
          >
            {[5, 10, 25, 50, 100].map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </TextField>

          <Typography variant="body2" color="text.secondary">
            entries
          </Typography>
        </Box>

        {/* Center Section: Results counter */}
        <Box display="flex" alignItems="center" gap={1}>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontWeight: 500 }}
          >
            {sortedData.length === 0
              ? "0–0 of 0"
              : `${page * rowsPerPage + 1}–${Math.min(
                (page + 1) * rowsPerPage,
                sortedData.length
              )} of ${sortedData.length}`}
          </Typography>
        </Box>

        {/* Right Section: Pagination buttons */}
        <Box display="flex" alignItems="center" gap={1.2}>
          {/* First Page Button */}
          <Tooltip title="First Page">
            <span>
              <IconButton
                onClick={() => setPage(0)}
                disabled={page === 0}
                size="small"
                sx={{
                  backgroundColor: page === 0 ? "#F1F5F9" : "#EFF6FF",
                  color: page === 0 ? "#94A3B8" : "#2563EB",
                }}
              >
                <FirstPage fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {/* Previous Page Button */}
          <Tooltip title="Previous Page">
            <span>
              <IconButton
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                size="small"
                sx={{
                  backgroundColor: page === 0 ? "#F1F5F9" : "#EFF6FF",
                  color: page === 0 ? "#94A3B8" : "#2563EB",
                }}
              >
                <ChevronLeft fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {/* Page Number Buttons (window around current page) */}
          {Array.from({ length: pageCount }, (_, i) => i)
            .slice(Math.max(0, page - 2), Math.min(pageCount, page + 3))
            .map((num) => (
              <Button
                key={num}
                size="small"
                onClick={() => setPage(num)}
                variant="outlined"
                sx={{
                  minWidth: 36,
                  px: 1,
                  fontSize: "0.875rem",
                  textTransform: "none",
                  fontWeight: num === page ? 700 : 400,
                  borderColor: headerColor,
                  color: num === page ? "#fff" : headerColor,
                  backgroundColor: num === page ? headerColor : "#fff",
                  "&:hover": {
                    backgroundColor:
                      num === page ? headerColor : "rgba(37,99,235,0.1)",
                    borderColor: headerColor,
                  },
                }}
              >
                {num + 1}
              </Button>
            ))}

          {/* Next Page Button */}
          <Tooltip title="Next Page">
            <span>
              <IconButton
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={page >= pageCount - 1}
                size="small"
                sx={{
                  backgroundColor:
                    page >= pageCount - 1 ? "#F1F5F9" : "#EFF6FF",
                  color: page >= pageCount - 1 ? "#94A3B8" : "#2563EB",
                }}
              >
                <ChevronRight fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {/* Last Page Button */}
          <Tooltip title="Last Page">
            <span>
              <IconButton
                onClick={() => setPage(pageCount - 1)}
                disabled={page >= pageCount - 1}
                size="small"
                sx={{
                  backgroundColor:
                    page >= pageCount - 1 ? "#F1F5F9" : "#EFF6FF",
                  color: page >= pageCount - 1 ? "#94A3B8" : "#2563EB",
                }}
              >
                <LastPage fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
    </DependentSectionCard>
  );
};

export default TableWithExcel;