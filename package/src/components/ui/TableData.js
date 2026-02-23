/**
 * @fileoverview CommonDataTable Component
 * @module CommonDataTable
 * 
 * @description
 * -------------------------------------------------------------------------
 * UNIVERSAL DATA GRID WITH RICH INTERACTION
 * -------------------------------------------------------------------------
 * A highly reusable and responsive data table built on Material-UI. It provides 
 * a consistent interface for displaying lists, supporting full-text search, 
 * multi-column sorting, and custom pagination.
 * 
 * Key Functional Features:
 * 1. Data Sanitization:
 *    Automatically filters out completely empty rows (rows where all values 
 *    are null or empty strings) to maintain grid cleanliness.
 * 
 * 2. Full-Text Search:
 *    Implements a global search filter that scans every field in every row 
 *    for a substring match, updating the view in real-time.
 * 
 * 3. Intelligent Sorting:
 *    Supports ascending and descending sorts across all columns. It includes 
 *    logic to handle null/undefined values, ensuring they consistently 
 *    appear at the bottom or top depending on the sort direction.
 * 
 * 4. Sticky Actions Column:
 *    Specifically engineered for wide tables. The "Actions" column is 
 *    locked to the right side of the container, remaining visible even 
 *    when the user scrolls horizontally through many data columns.
 * 
 * 5. Soft-Delete Awareness:
 *    Detects the `is_deleted` flag on records. Instead of hiding the row, 
 *    it provides visual feedback ("MARKED FOR DELETION") to the user, 
 *    aligning with the system's "Batch Save" persistence strategy.
 * 
 * @author Rakshana
 * @version 1.1.0
 */

import React, {
  useState,
  useMemo,
} from "react";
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
  Paper,
} from "@mui/material";
import {
  FirstPage,
  LastPage,
  ChevronLeft,
  ChevronRight,
  ErrorOutline,
  Edit,
  Delete,
} from "@mui/icons-material";
import DependentSectionCard from "src/components/ui/TopColorCard";
import { AddButton } from "src/components/ui/Button";

/* ==============================================================================
 * MAIN COMPONENT: CommonDataTable
 * ============================================================================== */

/**
 * @param {Array} columns - Column definitions. Each item needs {id, label} and optional {width, minWidth, render}.
 * @param {Array} data - The array of objects to display.
 * @param {boolean} searchable - Toggles the search input visibility.
 * @param {string} color - The primary theme color for headers and scrollbars.
 * @param {function} onAdd - Callback function for the "Add" button.
 * @param {boolean} showAddButton - Toggles the "Add" button visibility.
 * @param {string} error - Optional error message to display in the empty state.
 * @param {string} emptyMessage - Custom text to show when no records are found.
 * @param {boolean} enableActions - Enables the Edit/Delete column.
 * @param {function} onEdit - Callback receiving (row, index).
 * @param {function} onDelete - Callback receiving (index).
 */
const CommonDataTable = ({
  columns = [],
  data = [],
  searchable = true,
  color = "#F97316",
  onAdd,
  showAddButton = true,
  error = null,
  emptyMessage = null,
  enableActions = false,
  onEdit,
  onDelete,
}) => {
  // --- State: UI and Navigation ---
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "", direction: "asc" });
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;

  /**
   * Logic Stage 1: Data Cleaning
   * Removes rows that are effectively empty (no content in any key).
   */
  const tableData = useMemo(() => {
    if (!Array.isArray(data)) return [];

    return data.filter((row) => {
      return Object.values(row).some((value) => {
        return String(value ?? "").trim() !== "";
      });
    });
  }, [data]);

  /**
   * Logic Stage 2: Global Search Filtering
   * Scans all columns for the current search term.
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
   * Logic Stage 3: Multi-type Sorting
   * Sorts strings, numbers, and handles null/undefined values safely.
   */
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    return [...filteredData].sort((a, b) => {
      const va = a[sortConfig.key];
      const vb = b[sortConfig.key];
      
      // Null handling: Ensure nulls appear predictably at the end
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
   * Logic Stage 4: Pagination Slice
   * Isolates only the rows belonging to the current visible page.
   */
  const paginatedData = useMemo(() => {
    const start = page * rowsPerPage;
    return sortedData.slice(start, start + rowsPerPage);
  }, [sortedData, page]);

  const pageCount = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));

  const handleSort = (colId) => {
    setSortConfig((prev) => ({
      key: colId,
      direction:
        prev.key === colId && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleDelete = (globalIndex) => {
    if (onDelete) onDelete(globalIndex);
  };

  const shouldShowHeader =
    paginatedData.length > 0 ||
    (tableData.length > 0 && paginatedData.length === 0);

  const totalColumns = columns.length + (enableActions ? 1 : 0);

  return (
    <DependentSectionCard color={color}>
      
      {/* --- Section: Header Controls --- */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
        gap={2}
        flexWrap="wrap"
      >
        {searchable && (
          <TextField
            size="small"
            placeholder="Search across all fields..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0); // Reset to first page on new search
            }}
            sx={{ width: { xs: "100%", sm: 300 } }}
          />
        )}

        {showAddButton && (
          <AddButton onClick={onAdd} color={color}>
            Add New Entry
          </AddButton>
        )}
      </Box>

      {/* --- Section: Grid Container --- */}
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          overflow: "visible",
          border: "1px solid #E5E7EB",
          borderRadius: 3,
        }}
      >
        <TableContainer
          sx={{
            overflowX: "auto",
            overflowY: "visible",
            // Themed Scrollbars
            "&::-webkit-scrollbar": { height: 14, WebkitAppearance: "none" },
            "&::-webkit-scrollbar-track": { background: "#f1f1f1", borderRadius: 8, margin: "0 8px" },
            "&::-webkit-scrollbar-thumb": { background: color, borderRadius: 8, border: "2px solid #f1f1f1" },
            "&::-webkit-scrollbar-thumb:hover": { background: "#c2410c" },
            scrollbarWidth: "thin",
            scrollbarColor: `${color} #f1f1f1`,
          }}
        >
          <Table stickyHeader sx={{ minWidth: 1200 }}>
            {shouldShowHeader && (
              <TableHead>
                <TableRow>
                  {columns.map((col) => (
                    <TableCell
                      key={col.id}
                      sx={{
                        fontWeight: 700,
                        color: "#fff",
                        backgroundColor: color,
                        whiteSpace: "nowrap",
                        width: col.width || "auto",
                        minWidth: col.minWidth || (col.width ? "auto" : 130),
                      }}
                    >
                      <TableSortLabel
                        active={sortConfig.key === col.id}
                        direction={sortConfig.direction}
                        onClick={() => handleSort(col.id)}
                        sx={{
                          color: "#fff !important",
                          "& .MuiTableSortLabel-icon": { color: "#fff !important" },
                          "&:hover": { color: "#fff" },
                        }}
                      >
                        {col.label}
                      </TableSortLabel>
                    </TableCell>
                  ))}
                  
                  {/* Sticky Logic: Header Action Cell */}
                  {enableActions && (
                    <TableCell
                      align="center"
                      sx={{
                        fontWeight: 700,
                        color: "#fff",
                        backgroundColor: color,
                        position: "sticky",
                        right: 0,
                        zIndex: 11,
                        boxShadow: "-6px 0 8px -4px rgba(0,0,0,0.2)",
                        minWidth: 110,
                        borderLeft: "1px solid rgba(255,255,255,0.3)",
                      }}
                    >
                      Actions
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
            )}

            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((row, index) => {
                  const globalIndex = page * rowsPerPage + index;
                  return (
                    <TableRow key={globalIndex} hover>
                      {columns.map((col) => (
                        <TableCell
                          key={col.id}
                          sx={{
                            whiteSpace: "nowrap",
                            width: col.width || "auto",
                            minWidth: col.minWidth || (col.width ? "auto" : 130),
                          }}
                        >
                          {col.render
                            ? col.render(row, globalIndex)
                            : row[col.id] ?? "-"}
                        </TableCell>
                      ))}

                      {/* Sticky Logic: Body Action Cell */}
                      {enableActions && (
                        <TableCell
                          align="center"
                          sx={{
                            position: "sticky",
                            right: 0,
                            backgroundColor: "#fff",
                            zIndex: 10,
                            boxShadow: "-6px 0 8px -4px rgba(0,0,0,0.15)",
                            borderLeft: "1px solid #e0e0e0",
                            py: 1.5,
                          }}
                        >
                          {!row.is_deleted ? (
                            <>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  onEdit && onEdit(row, globalIndex)
                                }
                                sx={{ mr: 0.5 }}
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
                          ) : (
                            /* Logic: Soft-Delete Indicator */
                            <Typography
                              variant="caption"
                              sx={{
                                color: "error.main",
                                fontWeight: "bold",
                                letterSpacing: '0.5px'
                              }}
                            >
                              MARKED FOR DELETION
                            </Typography>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              ) : (
                /* State: No Results Found */
                <TableRow>
                  <TableCell
                    colSpan={totalColumns}
                    align="center"
                    sx={{ py: 8 }}
                  >
                    <ErrorOutline
                      sx={{ fontSize: 56, color: "#94A3B8", mb: 2 }}
                    />
                    <Typography variant="h6" color="text.secondary">
                      {error || emptyMessage || "No Data Available"}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* --- Section: Pagination Footer --- */}
      {sortedData.length > rowsPerPage && (
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mt={2}
          px={1}
        >
          <Typography variant="body2" color="text.secondary">
            {`Showing ${page * rowsPerPage + 1}–${Math.min(
              (page + 1) * rowsPerPage,
              sortedData.length
            )} of ${sortedData.length} records`}
          </Typography>

          <Box display="flex" gap={0.5}>
            <IconButton onClick={() => setPage(0)} disabled={page === 0}>
              <FirstPage />
            </IconButton>
            <IconButton
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              <ChevronLeft />
            </IconButton>
            <IconButton
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={page >= pageCount - 1}
            >
              <ChevronRight />
            </IconButton>
            <IconButton
              onClick={() => setPage(pageCount - 1)}
              disabled={page >= pageCount - 1}
            >
              <LastPage />
            </IconButton>
          </Box>
        </Box>
      )}
    </DependentSectionCard>
  );
};

export default CommonDataTable;