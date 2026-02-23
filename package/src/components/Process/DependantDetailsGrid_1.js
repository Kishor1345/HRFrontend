
/**
 * @fileoverview DependantDetailsGrid component for managing employee dependant information in NOC forms.
 * Features: auto-population from master data, single-row addition, inline deletion, auto-save on changes,
 * and relationship/age auto-population based on selected dependant. Supports read-only mode for approvers.
 * @module DependentDetailsGrid
 * @author Rovita
 * @date 19/11/2025
 * @version 1.0.0
 */

import React, { useState, useEffect } from "react";
import Cookies from "js-cookie";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  TextField,
  Button,
  Typography,
  MenuItem,
  CircularProgress,
  Alert,
} from "@mui/material";

import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import { HostName } from "src/assets/host/Host";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

/**
 * Helper function to calculate age from date of birth
 * @param {string} dob - Date of birth in DD-MM-YYYY or YYYY-MM-DD format
 * @returns {string} Calculated age or empty string if invalid
 */
const calculateAgeFromDOB = (dob) => {
  if (!dob) return "";

  try {
    let birthDate;

    // Handle DD-MM-YYYY format (common from API)
    if (dob.includes("-")) {
      const parts = dob.split("-");
      if (parts.length === 3 && parts[0].length === 2) {
        // DD-MM-YYYY format
        birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      } else {
        birthDate = new Date(dob);
      }
    } else {
      birthDate = new Date(dob);
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    // Adjust age if birthday hasn't occurred yet this year
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age.toString();
  } catch {
    return "";
  }
};

/**
 * DependantDetailsGrid component for managing employee dependants
 * Features:
 * - Auto-populates from master data
 * - Single row addition per click
 * - No action column (inline delete only)
 * - Auto-save on changes
 * @param {Object} props - Component props
 * @param {string} props.token - Authentication token
 * @param {string} props.P_id - Process ID
 * @param {string} props.employeeid - Employee ID
 * @param {Array} props.dependants - Initial dependants array
 * @param {Function} props.onChange - Callback when data changes
 * @param {boolean} props.readOnly - Read-only mode flag
 */
const DependantDetailsGrid = ({ token, P_id, employeeid, dependants = [], onChange, readOnly = false }) => {
  // State for all rows (existing + new)
  const [rows, setRows] = useState([]);

  // Loading state for API calls
  const [loading, setLoading] = useState(false);

  // Error state for displaying errors
  const [error, setError] = useState(null);

  // Master list of dependants from API
  const [dependantMaster, setDependantMaster] = useState([]);

  // Available relationship options from master data
  const [relationshipOptions, setRelationshipOptions] = useState([]);

  // Track new rows being added
  const [newRows, setNewRows] = useState([]);

  /**
   * Get JWT token from cookies
   * @returns {string} JWT token or empty string
   */
  const getJwtToken = () => {
    return Cookies.get("HRToken") || "";
  };

  /**
   * Initialize rows from props when component mounts or dependants change
   * Converts API data format to component format
   */
  useEffect(() => {
    if (Array.isArray(dependants)) {
      const formattedRows = dependants.map((d, index) => ({
        id: `existing-${index}-${Date.now()}`,
        name: d.name || "",
        relationship: d.relationship || "",
        age: d.age || "",
        dependent_dob: d.dependent_dob || "",
        isFromMaster: false
      }));
      setRows(formattedRows);
    }
  }, [dependants]);

  /**
   * Fetch dependant master list from API on component mount
   * Gets all dependants associated with the employee
   */
  useEffect(() => {
    if (token && P_id && employeeid && employeeid.trim() !== "") {
      fetchDependantMaster();
    } else {
    }
  }, [token, P_id, employeeid]);

  /**
   * Fetch dependant master data from API
   * Handles both encrypted and non-encrypted responses
   */
  const fetchDependantMaster = async () => {
    setLoading(true);
    setError(null);

    try {
      const jwtToken = getJwtToken();

      const rawPayload = {
        token: token || "HRFGVJISOVp1fncC",
        P_id: P_id,
        employeeid: employeeid
      };

      let response;
      let data;

      // Try with encryption first
      try {
        const encryptedPayload = await encryptPayloadForGo(rawPayload);
        response = await fetch(`${HostName}/EmployeeDependentDetails`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": jwtToken ? `Bearer ${jwtToken}` : "",
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (response.ok) {
          const encryptedResponse = await response.json();
          if (encryptedResponse.Data) {
            const decryptedData = await decryptData(encryptedResponse.Data);
            data = typeof decryptedData === 'string' ? JSON.parse(decryptedData) : decryptedData;
          } else {
            data = encryptedResponse;
          }
        }
      } catch (error1) {
        // Fallback to non-encrypted approach
        response = await fetch(`${HostName}/EmployeeDependentDetails`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(rawPayload),
        });

        if (response.ok) {
          data = await response.json();
        }
      }

      if (!response || !response.ok) {
        throw new Error(`HTTP error! status: ${response?.status}`);
      }

      // Process the response data based on different API response structures
      let dependentsData = [];

      if (data && data.Status === 200 && data.Data && data.Data.dependents) {
        dependentsData = data.Data.dependents;
      } else if (data && data.dependents) {
        dependentsData = data.dependents;
      } else if (data && data.Data && Array.isArray(data.Data)) {
        dependentsData = data.Data;
      } else if (data && Array.isArray(data)) {
        dependentsData = data;
      } else {
        console.warn("⚠️ No dependant master data found in response");
      }

      // Format and calculate age for each dependent
      const formattedDependants = dependentsData.map(dependant => ({
        id: `master-${Date.now()}-${Math.random()}`,
        name: dependant.dependent_name || "",
        relationship: dependant.dependent_relationship || "",
        age: dependant.dependent_age || calculateAgeFromDOB(dependant.dependent_dob),
        dependent_dob: dependant.dependent_dob || "",
        dependent_age: dependant.dependent_age || "",
        dependent_relationship: dependant.dependent_relationship || "",
        isCurrentlyDependent: dependant.is_currently_dependent || "YES",
        isFromMaster: true
      }));

      setDependantMaster(formattedDependants);

      // Extract unique relationship values for dropdown
      const relList = Array.from(
        new Set(
          formattedDependants
            .map(d => d.relationship)
            .filter(r => r && r.trim() !== "")
        )
      );

      setRelationshipOptions(relList);

    } catch (err) {
      console.error("❌ Error fetching dependant master list:", err);
      setError("Failed to fetch dependant master list: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Add a single empty row when "Add Dependant" is clicked
   * Only adds one row per click
   */
  const handleAddRow = () => {
    if (readOnly) return;

    const newRow = {
      id: `new-${Date.now()}-${Math.random()}`,
      name: "",
      relationship: "",
      age: "",
      dependent_dob: "",
      isFromMaster: false
    };

    // Add the new row to newRows array
    setNewRows(prev => [...prev, newRow]);

    // Auto-save immediately
    autoSave([...rows, ...newRows, newRow]);
  };

  /**
   * Delete a row by ID
   * @param {string} rowId - ID of the row to delete
   * @param {boolean} isNewRow - Whether it's a new row (not saved yet)
   */
  const handleDelete = (rowId, isNewRow = false) => {
    if (readOnly) return;

    if (isNewRow) {
      // Remove from new rows
      const updatedNewRows = newRows.filter(row => row.id !== rowId);
      setNewRows(updatedNewRows);

      // Auto-save after deletion
      autoSave([...rows, ...updatedNewRows]);
    } else {
      // Remove from existing rows
      const updatedRows = rows.filter(row => row.id !== rowId);
      setRows(updatedRows);

      // Auto-save after deletion
      autoSave([...updatedRows, ...newRows]);
    }
  };

  /**
   * Get available dependant names for dropdown
   * Filters out already selected dependants (except current row)
   * @param {string} currentRowId - ID of current row being edited
   * @returns {Array} Filtered list of available dependants
   */
  const getAvailableDependantNames = (currentRowId) => {
    // Get all selected names except the current row
    const selectedNames = [
      ...rows.filter(r => r.name.trim()),
      ...newRows.filter(r => r.name.trim() && r.id !== currentRowId)
    ].map(r => r.name.trim().toLowerCase());

    // Filter master list to show only unselected dependants
    return dependantMaster.filter(d =>
      d.name &&
      d.name.trim() &&
      !selectedNames.includes(d.name.trim().toLowerCase())
    );
  };

  /**
   * Auto-save function that triggers parent onChange callback
   * Converts rows to API format and sends to parent
   * @param {Array} updatedRows - Updated rows array
   */
  const autoSave = (updatedRows) => {
    const apiFormatted = updatedRows
      .filter(row => row.name.trim()) // Only include rows with names
      .map(row => ({
        name: row.name,
        relationship: row.relationship,
        age: row.age,
        dependent_dob: row.dependent_dob
      }));

    onChange(apiFormatted);
  };

  /**
   * Handle name selection from dropdown
   * Auto-populates relationship and age from master data
   * Auto-saves after selection
   * @param {string} rowId - ID of the row being edited
   * @param {string} selectedName - Selected dependant name
   * @param {boolean} isNewRow - Whether it's a new row
   */
  const handleNameSelect = (rowId, selectedName, isNewRow = false) => {
    if (readOnly) return;

    // Find the selected dependant in master list
    const selectedDependant = dependantMaster.find(d =>
      d.name && d.name.trim().toLowerCase() === selectedName.trim().toLowerCase()
    );

    let updatedData;

    if (selectedDependant) {
      // Auto-populate all fields from master data
      updatedData = {
        name: selectedDependant.name || selectedName,
        relationship: selectedDependant.relationship || selectedDependant.dependent_relationship || "",
        age: selectedDependant.age || selectedDependant.dependent_age || "",
        dependent_dob: selectedDependant.dependent_dob || "",
        isFromMaster: true
      };

      // Calculate age if not provided but DOB is available
      if (!updatedData.age && updatedData.dependent_dob) {
        updatedData.age = calculateAgeFromDOB(updatedData.dependent_dob);
      }
    } else {
      // New name entered - just update the name
      updatedData = { name: selectedName, isFromMaster: false };
    }

    if (isNewRow) {
      // Update new row
      const updatedNewRows = newRows.map(row =>
        row.id === rowId ? { ...row, ...updatedData } : row
      );
      setNewRows(updatedNewRows);

      // Auto-save after selection
      autoSave([...rows, ...updatedNewRows]);
    } else {
      // Update existing row
      const updatedRows = rows.map(row =>
        row.id === rowId ? { ...row, ...updatedData } : row
      );
      setRows(updatedRows);

      // Auto-save after selection
      autoSave([...updatedRows, ...newRows]);
    }
  };

  /**
   * Handle relationship change
   * Auto-saves after change
   * @param {string} rowId - ID of the row being edited
   * @param {string} value - New relationship value
   * @param {boolean} isNewRow - Whether it's a new row
   */
  const handleRelationshipChange = (rowId, value, isNewRow = false) => {
    if (readOnly) return;

    if (isNewRow) {
      const updatedNewRows = newRows.map(row =>
        row.id === rowId ? { ...row, relationship: value } : row
      );
      setNewRows(updatedNewRows);

      // Auto-save
      autoSave([...rows, ...updatedNewRows]);
    } else {
      const updatedRows = rows.map(row =>
        row.id === rowId ? { ...row, relationship: value } : row
      );
      setRows(updatedRows);

      // Auto-save
      autoSave([...updatedRows, ...newRows]);
    }
  };

  /**
   * Handle age change
   * Auto-saves after change
   * @param {string} rowId - ID of the row being edited
   * @param {string} value - New age value
   * @param {boolean} isNewRow - Whether it's a new row
   */
  const handleAgeChange = (rowId, value, isNewRow = false) => {
    if (readOnly) return;

    if (isNewRow) {
      const updatedNewRows = newRows.map(row =>
        row.id === rowId ? { ...row, age: value } : row
      );
      setNewRows(updatedNewRows);

      // Auto-save
      autoSave([...rows, ...updatedNewRows]);
    } else {
      const updatedRows = rows.map(row =>
        row.id === rowId ? { ...row, age: value } : row
      );
      setRows(updatedRows);

      // Auto-save
      autoSave([...updatedRows, ...newRows]);
    }
  };

  /**
   * Handle manual name input (for typing new names)
   * Auto-saves after change
   * @param {string} rowId - ID of the row being edited
   * @param {string} value - New name value
   * @param {boolean} isNewRow - Whether it's a new row
   */
  const handleNameInput = (rowId, value, isNewRow = false) => {
    if (readOnly) return;

    if (isNewRow) {
      const updatedNewRows = newRows.map(row =>
        row.id === rowId ? { ...row, name: value, isFromMaster: false } : row
      );
      setNewRows(updatedNewRows);

      // Auto-save
      autoSave([...rows, ...updatedNewRows]);
    } else {
      const updatedRows = rows.map(row =>
        row.id === rowId ? { ...row, name: value, isFromMaster: false } : row
      );
      setRows(updatedRows);

      // Auto-save
      autoSave([...updatedRows, ...newRows]);
    }
  };

  return (
    <Box>
      <Box sx={{ marginLeft: '15px', display: 'flex', minWidth: "700px", justifyContent: 'space-between', mt: -1 }}>
        <h3 style={sectionHeadingStyle}>Dependant Details</h3>

        {/* Add button - adds one row per click */}
        {!readOnly && (
          <Button
            variant="contained"
            startIcon={<AddCircleOutlineIcon />}
            onClick={handleAddRow}
            disabled={loading}
            sx={{
              textTransform: "none",
              backgroundColor: "#1976d2",
              "&:hover": {
                backgroundColor: "#1565c0",
              },
              height: '40px',
              mt: 1
            }}
          >
            Add Dependant
          </Button>
        )}
      </Box>

      {/* Loading indicator */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Loading dependant details...</Typography>
        </Box>
      )}

      {/* Error display */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Main table for all rows */}
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: "#1976d2" }}>
              <TableCell sx={{ color: "#fff", width: "40%" }}>Name*</TableCell>
              <TableCell sx={{ color: "#fff", width: "40%" }}>Relationship</TableCell>
              <TableCell sx={{ color: "#fff", width: "20%" }}>Age</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {/* Show message when no rows exist */}
            {rows.length === 0 && newRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
                  <Typography color="textSecondary">
                    {readOnly
                      ? "No dependants found."
                      : "No dependants added yet. Click 'Add Dependant' to add new dependants."}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              <>
                {/* Render existing saved rows */}
                {rows.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {!readOnly ? (
                          <>
                            <TextField
                              select
                              fullWidth
                              size="small"
                              value={row.name}
                              onChange={(e) => handleNameSelect(row.id, e.target.value, false)}
                              disabled={loading}
                              SelectProps={{
                                displayEmpty: true,
                                renderValue: (selected) => selected || "Select Dependant"
                              }}
                            >
                              <MenuItem value="">Select Dependant</MenuItem>
                              {getAvailableDependantNames(row.id).map((dependant, index) => (
                                <MenuItem key={dependant.id || index} value={dependant.name}>
                                  {dependant.name}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              sx={{ flex: 1 }}
                              size="small"
                              value={row.name}
                              onChange={(e) => handleNameInput(row.id, e.target.value, false)}
                              placeholder="Or type name..."
                              disabled={loading}
                            />
                          </>
                        ) : (
                          <Typography>{row.name || "—"}</Typography>
                        )}
                      </Box>
                    </TableCell>

                    {/* RELATIONSHIP FIELD - Always read-only */}
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        value={row.relationship || ""}
                        InputProps={{
                          readOnly: true, // Make it read-only
                        }}
                        placeholder="—"
                      />
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {!readOnly ? (
                          <TextField
                            fullWidth
                            size="small"
                            type="number"
                            value={row.age}
                            onChange={(e) => handleAgeChange(row.id, e.target.value, false)}
                            placeholder="Age"
                            InputProps={{ inputProps: { min: 0, max: 120, readOnly: true, } }}
                          />
                        ) : (
                          <Typography>{row.age || "—"}</Typography>
                        )}

                        {!readOnly && (
                          <IconButton
                            color="error"
                            onClick={() => handleDelete(row.id, false)}
                            size="small"
                            sx={{ ml: 1 }}
                          >
                            <DeleteIcon />
                          </IconButton>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Render new rows being added */}
                {newRows.map((row) => (
                  <TableRow key={row.id} hover sx={{ backgroundColor: 'white' }}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TextField
                          select
                          fullWidth
                          size="small"
                          value={row.name}
                          onChange={(e) => handleNameSelect(row.id, e.target.value, true)}
                          disabled={loading}
                          SelectProps={{
                            displayEmpty: true,
                            renderValue: (selected) => selected || "Select Dependant"
                          }}
                        >
                          <MenuItem value="">Select Dependant</MenuItem>
                          {getAvailableDependantNames(row.id).map((dependant, index) => (
                            <MenuItem key={dependant.id || index} value={dependant.name}>
                              {dependant.name}
                            </MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          sx={{ flex: 1 }}
                          size="small"
                          value={row.name}
                          onChange={(e) => handleNameInput(row.id, e.target.value, true)}
                          placeholder="Or type name..."
                          disabled={loading}
                        />
                      </Box>
                    </TableCell>

                    {/* RELATIONSHIP FIELD for new rows - Also read-only */}
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        value={row.relationship || ""}
                        InputProps={{
                          readOnly: true, // Make it read-only
                        }}
                        placeholder="—"
                      />
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          value={row.age}
                          onChange={(e) => handleAgeChange(row.id, e.target.value, true)}
                          placeholder="Age"
                          InputProps={{ inputProps: { min: 0, max: 120, readOnly: true, } }}
                        />

                        <IconButton
                          color="error"
                          onClick={() => handleDelete(row.id, true)}
                          size="small"
                          sx={{ ml: 1 }}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

// Section heading styles
const sectionHeadingStyle = {
  marginBottom: "16px",
  fontSize: "18px",
  fontWeight: "600",
  color: "#374151",
};

export default DependantDetailsGrid;