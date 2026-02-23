// // // // /**
// // // //  * @fileoverview DependantDetailsGrid component for managing employee dependant information in NOC forms.
// // // //  * Features: auto-population from master data, single-row addition, inline deletion, auto-save on changes,
// // // //  * and relationship auto-population based on selected dependant. Supports read-only mode for approvers.
// // // //  * @module DependentDetailsGrid
// // // //  * @author Rovita
// // // //  * @date 19/11/2025
// // // //  * @version 1.3.0
// // // //  */

// // // // import React, { useState, useEffect, useRef } from "react";
// // // // import Cookies from "js-cookie";
// // // // import {
// // // //   Box,
// // // //   Table,
// // // //   TableBody,
// // // //   TableCell,
// // // //   TableContainer,
// // // //   TableHead,
// // // //   TableRow,
// // // //   Paper,
// // // //   IconButton,
// // // //   TextField,
// // // //   Button,
// // // //   Typography,
// // // //   CircularProgress,
// // // //   Alert,
// // // // } from "@mui/material";
// // // // import Autocomplete from "@mui/material/Autocomplete";

// // // // import DeleteIcon from "@mui/icons-material/Delete";
// // // // import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
// // // // import { HostName } from "src/assets/host/Host";
// // // // import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// // // // const calculateAgeFromDOB = (dob) => {
// // // //   if (!dob) return "";
// // // //   try {
// // // //     let birthDate;
// // // //     if (dob.includes("-")) {
// // // //       const parts = dob.split("-");
// // // //       if (parts.length === 3 && parts[0].length === 2) {
// // // //         birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
// // // //       } else {
// // // //         birthDate = new Date(dob);
// // // //       }
// // // //     } else {
// // // //       birthDate = new Date(dob);
// // // //     }
// // // //     const today = new Date();
// // // //     let age = today.getFullYear() - birthDate.getFullYear();
// // // //     const monthDiff = today.getMonth() - birthDate.getMonth();
// // // //     if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
// // // //       age--;
// // // //     }
// // // //     return age.toString();
// // // //   } catch {
// // // //     return "";
// // // //   }
// // // // };

// // // // const DependantDetailsGrid = ({
// // // //   token,
// // // //   P_id,
// // // //   employeeid,
// // // //   dependants = [],
// // // //   onChange,
// // // //   readOnly = false,
// // // // }) => {
// // // //   const [rows, setRows] = useState([]);
// // // //   const [loading, setLoading] = useState(false);
// // // //   const [error, setError] = useState(null);
// // // //   const [dependantMaster, setDependantMaster] = useState([]);
// // // //   const [newRows, setNewRows] = useState([]);

// // // //   // ─── KEY FIX ────────────────────────────────────────────────────────────────
// // // //   // Only seed `rows` from the `dependants` prop ONE time (first non-empty value).
// // // //   //
// // // //   // The bug: autoSave → onChange → parent setState → new `dependants` array
// // // //   // reference → this effect fires again → rows are re-created from the prop
// // // //   // while newRows still exists → the just-added dependant appears TWICE
// // // //   // (once rebuilt from prop in `rows`, once still in `newRows`).
// // // //   //
// // // //   // The fix: a ref flag that permanently locks after the first successful seed.
// // // //   const initializedRef = useRef(false);

// // // //   const getJwtToken = () => Cookies.get("HRToken") || "";

// // // //   // ─── Init rows from props (ONCE only) ───────────────────────────────────────
// // // //   useEffect(() => {
// // // //     if (initializedRef.current) return;           // already seeded — ignore prop changes
// // // //     if (!Array.isArray(dependants) || dependants.length === 0) return; // nothing to seed yet

// // // //     initializedRef.current = true;                // lock permanently

// // // //     const formattedRows = dependants.map((d, index) => ({
// // // //       id: `existing-${index}-${Date.now()}`,
// // // //       name: d.name || "",
// // // //       relationship: d.relationship || "",
// // // //       age: d.age || "",
// // // //       dependent_dob: d.dependent_dob || "",
// // // //       isFromMaster: false,
// // // //     }));
// // // //     setRows(formattedRows);
// // // //   }, [dependants]);

// // // //   // ─── Fetch master on mount ───────────────────────────────────────────────────
// // // //   useEffect(() => {
// // // //     if (token && P_id && employeeid && employeeid.trim() !== "") {
// // // //       fetchDependantMaster();
// // // //     }
// // // //   }, [token, P_id, employeeid]);

// // // //   // ─── API ─────────────────────────────────────────────────────────────────────
// // // //   const fetchDependantMaster = async () => {
// // // //     setLoading(true);
// // // //     setError(null);
// // // //     try {
// // // //       const jwtToken = getJwtToken();
// // // //       const rawPayload = { token: token || "HRFGVJISOVp1fncC", P_id, employeeid };

// // // //       let response;
// // // //       let data;

// // // //       try {
// // // //         const encryptedPayload = await encryptPayloadForGo(rawPayload);
// // // //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// // // //           method: "POST",
// // // //           headers: {
// // // //             "Content-Type": "application/json",
// // // //             Authorization: jwtToken ? `Bearer ${jwtToken}` : "",
// // // //           },
// // // //           body: JSON.stringify({ Data: encryptedPayload }),
// // // //         });
// // // //         if (response.ok) {
// // // //           const encryptedResponse = await response.json();
// // // //           if (encryptedResponse.Data) {
// // // //             const decryptedData = await decryptData(encryptedResponse.Data);
// // // //             data = typeof decryptedData === "string" ? JSON.parse(decryptedData) : decryptedData;
// // // //           } else {
// // // //             data = encryptedResponse;
// // // //           }
// // // //         }
// // // //       } catch {
// // // //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// // // //           method: "POST",
// // // //           headers: { "Content-Type": "application/json" },
// // // //           body: JSON.stringify(rawPayload),
// // // //         });
// // // //         if (response.ok) data = await response.json();
// // // //       }

// // // //       if (!response || !response.ok) {
// // // //         throw new Error(`HTTP error! status: ${response?.status}`);
// // // //       }

// // // //       let dependentsData = [];
// // // //       if (data?.Status === 200 && data?.Data?.dependents) {
// // // //         dependentsData = data.Data.dependents;
// // // //       } else if (data?.dependents) {
// // // //         dependentsData = data.dependents;
// // // //       } else if (data?.Data && Array.isArray(data.Data)) {
// // // //         dependentsData = data.Data;
// // // //       } else if (Array.isArray(data)) {
// // // //         dependentsData = data;
// // // //       }

// // // //       const formattedDependants = dependentsData.map((dependant) => ({
// // // //         id: `master-${Date.now()}-${Math.random()}`,
// // // //         name: dependant.dependent_name || "",
// // // //         relationship: dependant.dependent_relationship || "",
// // // //         age: dependant.dependent_age || calculateAgeFromDOB(dependant.dependent_dob),
// // // //         dependent_dob: dependant.dependent_dob || "",
// // // //         dependent_age: dependant.dependent_age || "",
// // // //         dependent_relationship: dependant.dependent_relationship || "",
// // // //         isCurrentlyDependent: dependant.is_currently_dependent || "YES",
// // // //         isFromMaster: true,
// // // //       }));

// // // //       setDependantMaster(formattedDependants);
// // // //     } catch (err) {
// // // //       console.error("Error fetching dependant master list:", err);
// // // //       setError("Failed to fetch dependant master list: " + err.message);
// // // //     } finally {
// // // //       setLoading(false);
// // // //     }
// // // //   };

// // // //   // ─── Add / Delete ─────────────────────────────────────────────────────────────
// // // //   const handleAddRow = () => {
// // // //     if (readOnly) return;
// // // //     const newRow = {
// // // //       id: `new-${Date.now()}-${Math.random()}`,
// // // //       name: "",
// // // //       relationship: "",
// // // //       age: "",
// // // //       dependent_dob: "",
// // // //       isFromMaster: false,
// // // //     };
// // // //     setNewRows((prev) => [...prev, newRow]);
// // // //     autoSave([...rows, ...newRows, newRow]);
// // // //   };

// // // //   const handleDelete = (rowId, isNewRow = false) => {
// // // //     if (readOnly) return;
// // // //     if (isNewRow) {
// // // //       const updated = newRows.filter((r) => r.id !== rowId);
// // // //       setNewRows(updated);
// // // //       autoSave([...rows, ...updated]);
// // // //     } else {
// // // //       const updated = rows.filter((r) => r.id !== rowId);
// // // //       setRows(updated);
// // // //       autoSave([...updated, ...newRows]);
// // // //     }
// // // //   };

// // // //   // ─── Available options (exclude already-selected names) ──────────────────────
// // // //   const getAvailableOptions = (currentRowId) => {
// // // //     const selectedNames = [
// // // //       ...rows.filter((r) => r.name.trim()),
// // // //       ...newRows.filter((r) => r.name.trim() && r.id !== currentRowId),
// // // //     ].map((r) => r.name.trim().toLowerCase());

// // // //     return dependantMaster
// // // //       .filter(
// // // //         (d) =>
// // // //           d.name &&
// // // //           d.name.trim() &&
// // // //           !selectedNames.includes(d.name.trim().toLowerCase())
// // // //       )
// // // //       .map((d) => ({ label: d.name, value: d.name, masterData: d }));
// // // //   };

// // // //   // ─── Auto-save ───────────────────────────────────────────────────────────────
// // // //   const autoSave = (updatedRows) => {
// // // //     const apiFormatted = updatedRows
// // // //       .filter((row) => row.name.trim())
// // // //       .map((row) => ({
// // // //         name: row.name,
// // // //         relationship: row.relationship,
// // // //         age: row.age,
// // // //         dependent_dob: row.dependent_dob,
// // // //       }));
// // // //     onChange(apiFormatted);
// // // //   };

// // // //   // ─── Name change handler ──────────────────────────────────────────────────────
// // // //   const handleNameChange = (rowId, newValue, isNewRow = false) => {
// // // //     if (readOnly) return;

// // // //     let updatedData;

// // // //     if (newValue && typeof newValue === "object" && newValue.masterData) {
// // // //       // Selected from dropdown → auto-populate all fields
// // // //       const md = newValue.masterData;
// // // //       updatedData = {
// // // //         name: md.name,
// // // //         relationship: md.relationship || md.dependent_relationship || "",
// // // //         age: md.age || md.dependent_age || "",
// // // //         dependent_dob: md.dependent_dob || "",
// // // //         isFromMaster: true,
// // // //       };
// // // //       if (!updatedData.age && updatedData.dependent_dob) {
// // // //         updatedData.age = calculateAgeFromDOB(updatedData.dependent_dob);
// // // //       }
// // // //     } else {
// // // //       // Free-typed text or cleared
// // // //       const typedName = typeof newValue === "string" ? newValue : (newValue?.label ?? "");
// // // //       updatedData = {
// // // //         name: typedName,
// // // //         relationship: "",
// // // //         age: "",
// // // //         dependent_dob: "",
// // // //         isFromMaster: false,
// // // //       };
// // // //     }

// // // //     if (isNewRow) {
// // // //       const updated = newRows.map((r) =>
// // // //         r.id === rowId ? { ...r, ...updatedData } : r
// // // //       );
// // // //       setNewRows(updated);
// // // //       autoSave([...rows, ...updated]);
// // // //     } else {
// // // //       const updated = rows.map((r) =>
// // // //         r.id === rowId ? { ...r, ...updatedData } : r
// // // //       );
// // // //       setRows(updated);
// // // //       autoSave([...updated, ...newRows]);
// // // //     }
// // // //   };

// // // //   // ─── Single unified Name cell ─────────────────────────────────────────────────
// // // //   const renderNameCell = (row, isNewRow) => {
// // // //     if (readOnly) {
// // // //       return <Typography>{row.name || "—"}</Typography>;
// // // //     }

// // // //     const options = getAvailableOptions(row.id);
// // // //     // If the name matches a master entry, use the full option object so
// // // //     // Autocomplete shows it as "selected" rather than a plain string.
// // // //     const currentOption =
// // // //       options.find((o) => o.value === row.name) ??
// // // //       (row.name ? row.name : null);

// // // //     return (
// // // //       <Autocomplete
// // // //         freeSolo
// // // //         options={options}
// // // //         value={currentOption}
// // // //         disabled={loading}
// // // //         onChange={(_, newValue) => handleNameChange(row.id, newValue, isNewRow)}
// // // //         onInputChange={(_, inputValue, reason) => {
// // // //           // Only fire on actual typing ("input"), not on programmatic resets ("reset")
// // // //           if (reason === "input") {
// // // //             handleNameChange(row.id, inputValue, isNewRow);
// // // //           }
// // // //         }}
// // // //         getOptionLabel={(option) =>
// // // //           typeof option === "string" ? option : option.label ?? ""
// // // //         }
// // // //         isOptionEqualToValue={(option, value) =>
// // // //           typeof value === "string"
// // // //             ? option.value === value
// // // //             : option.value === value?.value
// // // //         }
// // // //         renderInput={(params) => (
// // // //           <TextField
// // // //             {...params}
// // // //             size="small"
// // // //             placeholder="Select or type name..."
// // // //             fullWidth
// // // //           />
// // // //         )}
// // // //         ListboxProps={{ style: { maxHeight: "200px" } }}
// // // //         size="small"
// // // //         fullWidth
// // // //       />
// // // //     );
// // // //   };

// // // //   // ─── Render ───────────────────────────────────────────────────────────────────
// // // //   return (
// // // //     <Box>
// // // //       <Box
// // // //         sx={{
// // // //           marginLeft: "15px",
// // // //           display: "flex",
// // // //           minWidth: "700px",
// // // //           justifyContent: "space-between",
// // // //           mt: -1,
// // // //         }}
// // // //       >
// // // //         <h3 style={sectionHeadingStyle}>Dependant Details</h3>

// // // //         {!readOnly && (
// // // //           <Button
// // // //             variant="contained"
// // // //             startIcon={<AddCircleOutlineIcon />}
// // // //             onClick={handleAddRow}
// // // //             disabled={loading}
// // // //             sx={{
// // // //               textTransform: "none",
// // // //               backgroundColor: "#1976d2",
// // // //               "&:hover": { backgroundColor: "#1565c0" },
// // // //               height: "40px",
// // // //               mt: 1,
// // // //             }}
// // // //           >
// // // //             Add Dependant
// // // //           </Button>
// // // //         )}
// // // //       </Box>

// // // //       {loading && (
// // // //         <Box sx={{ display: "flex", justifyContent: "center", my: 2 }}>
// // // //           <CircularProgress />
// // // //           <Typography sx={{ ml: 2 }}>Loading dependant details...</Typography>
// // // //         </Box>
// // // //       )}

// // // //       {error && (
// // // //         <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
// // // //           {error}
// // // //         </Alert>
// // // //       )}

// // // //       <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
// // // //         <Table size="small">
// // // //           <TableHead>
// // // //             <TableRow sx={{ bgcolor: "#1976d2" }}>
// // // //               <TableCell sx={{ color: "#fff", width: "45%" }}>Name*</TableCell>
// // // //               <TableCell sx={{ color: "#fff", width: "45%" }}>Relationship</TableCell>
// // // //               <TableCell sx={{ color: "#fff", width: "10%", textAlign: "center" }}>
// // // //                 Action
// // // //               </TableCell>
// // // //             </TableRow>
// // // //           </TableHead>

// // // //           <TableBody>
// // // //             {rows.length === 0 && newRows.length === 0 ? (
// // // //               <TableRow>
// // // //                 <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
// // // //                   <Typography color="textSecondary">
// // // //                     {readOnly
// // // //                       ? "No dependants found."
// // // //                       : "No dependants added yet. Click 'Add Dependant' to add."}
// // // //                   </Typography>
// // // //                 </TableCell>
// // // //               </TableRow>
// // // //             ) : (
// // // //               <>
// // // //                 {rows.map((row) => (
// // // //                   <TableRow key={row.id} hover>
// // // //                     <TableCell>{renderNameCell(row, false)}</TableCell>
// // // //                     <TableCell>
// // // //                       <TextField
// // // //                         fullWidth
// // // //                         size="small"
// // // //                         value={row.relationship || ""}
// // // //                         InputProps={{ readOnly: true }}
// // // //                         placeholder="—"
// // // //                       />
// // // //                     </TableCell>
// // // //                     <TableCell align="center">
// // // //                       {!readOnly ? (
// // // //                         <IconButton
// // // //                           color="error"
// // // //                           onClick={() => handleDelete(row.id, false)}
// // // //                           size="small"
// // // //                         >
// // // //                           <DeleteIcon />
// // // //                         </IconButton>
// // // //                       ) : (
// // // //                         <Typography variant="caption" color="textSecondary">—</Typography>
// // // //                       )}
// // // //                     </TableCell>
// // // //                   </TableRow>
// // // //                 ))}

// // // //                 {newRows.map((row) => (
// // // //                   <TableRow key={row.id} hover sx={{ backgroundColor: "white" }}>
// // // //                     <TableCell>{renderNameCell(row, true)}</TableCell>
// // // //                     <TableCell>
// // // //                       <TextField
// // // //                         fullWidth
// // // //                         size="small"
// // // //                         value={row.relationship || ""}
// // // //                         InputProps={{ readOnly: true }}
// // // //                         placeholder="—"
// // // //                       />
// // // //                     </TableCell>
// // // //                     <TableCell align="center">
// // // //                       <IconButton
// // // //                         color="error"
// // // //                         onClick={() => handleDelete(row.id, true)}
// // // //                         size="small"
// // // //                       >
// // // //                         <DeleteIcon />
// // // //                       </IconButton>
// // // //                     </TableCell>
// // // //                   </TableRow>
// // // //                 ))}
// // // //               </>
// // // //             )}
// // // //           </TableBody>
// // // //         </Table>
// // // //       </TableContainer>
// // // //     </Box>
// // // //   );
// // // // };

// // // // const sectionHeadingStyle = {
// // // //   marginBottom: "16px",
// // // //   fontSize: "18px",
// // // //   fontWeight: "600",
// // // //   color: "#374151",
// // // // };

// // // // export default DependantDetailsGrid;


// // // /**
// // //  * @fileoverview DependantDetailsGrid component for managing employee dependant information.
// // //  * Fixed: 'Add Dependant' button not working because empty rows were being filtered out.
// // //  * @module DependentDetailsGrid
// // //  * @version 1.4.0
// // //  */

// // // import React, { useState, useEffect } from "react";
// // // import Cookies from "js-cookie";
// // // import {
// // //   Box,
// // //   Table,
// // //   TableBody,
// // //   TableCell,
// // //   TableContainer,
// // //   TableHead,
// // //   TableRow,
// // //   Paper,
// // //   IconButton,
// // //   TextField,
// // //   Button,
// // //   Typography,
// // //   CircularProgress,
// // //   Alert,
// // //   Autocomplete,
// // // } from "@mui/material";

// // // import DeleteIcon from "@mui/icons-material/Delete";
// // // import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
// // // import { HostName } from "src/assets/host/Host";
// // // import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// // // const calculateAgeFromDOB = (dob) => {
// // //   if (!dob) return "";
// // //   try {
// // //     let birthDate;
// // //     if (dob.includes("-")) {
// // //       const parts = dob.split("-");
// // //       if (parts.length === 3 && parts[0].length === 2) {
// // //         birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
// // //       } else {
// // //         birthDate = new Date(dob);
// // //       }
// // //     } else {
// // //       birthDate = new Date(dob);
// // //     }
// // //     const today = new Date();
// // //     let age = today.getFullYear() - birthDate.getFullYear();
// // //     const monthDiff = today.getMonth() - birthDate.getMonth();
// // //     if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
// // //       age--;
// // //     }
// // //     return age.toString();
// // //   } catch {
// // //     return "";
// // //   }
// // // };

// // // const DependantDetailsGrid = ({ token, P_id, employeeid, dependants = [], onChange, readOnly = false }) => {
// // //   const [rows, setRows] = useState([]);
// // //   const [loading, setLoading] = useState(false);
// // //   const [error, setError] = useState(null);
// // //   const [dependantMaster, setDependantMaster] = useState([]);

// // //   const getJwtToken = () => Cookies.get("HRToken") || "";

// // //   // Sync state with Props
// // //   useEffect(() => {
// // //     if (Array.isArray(dependants)) {
// // //       setRows((prevRows) => {
// // //         // Map incoming props to rows
// // //         return dependants.map((d, index) => {
// // //           // Attempt to preserve existing IDs to prevent focus loss during re-renders
// // //           const existingRow = prevRows[index];
// // //           // If we have an existing row at this index, keep its ID. Otherwise generate new.
// // //           const rowId = existingRow ? existingRow.id : `row-${index}-${Date.now()}`;

// // //           return {
// // //             id: rowId,
// // //             name: d.name || "",
// // //             relationship: d.relationship || "",
// // //             age: d.age || "",
// // //             dependent_dob: d.dependent_dob || "",
// // //             isFromMaster: existingRow ? existingRow.isFromMaster : false
// // //           };
// // //         });
// // //       });
// // //     }
// // //   }, [dependants]);

// // //   // Fetch Master Data
// // //   useEffect(() => {
// // //     if (token && P_id && employeeid && employeeid.trim() !== "") {
// // //       fetchDependantMaster();
// // //     }
// // //   }, [token, P_id, employeeid]);

// // //   const fetchDependantMaster = async () => {
// // //     setLoading(true);
// // //     setError(null);
// // //     try {
// // //       const jwtToken = getJwtToken();
// // //       const rawPayload = {
// // //         token: token || "HRFGVJISOVp1fncC",
// // //         P_id: P_id,
// // //         employeeid: employeeid
// // //       };

// // //       let response;
// // //       let data;

// // //       try {
// // //         const encryptedPayload = await encryptPayloadForGo(rawPayload);
// // //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// // //           method: "POST",
// // //           headers: {
// // //             "Content-Type": "application/json",
// // //             "Authorization": jwtToken ? `Bearer ${jwtToken}` : "",
// // //           },
// // //           body: JSON.stringify({ Data: encryptedPayload }),
// // //         });

// // //         if (response.ok) {
// // //           const encryptedResponse = await response.json();
// // //           if (encryptedResponse.Data) {
// // //             const decryptedData = await decryptData(encryptedResponse.Data);
// // //             data = typeof decryptedData === 'string' ? JSON.parse(decryptedData) : decryptedData;
// // //           } else {
// // //             data = encryptedResponse;
// // //           }
// // //         }
// // //       } catch (error1) {
// // //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// // //           method: "POST",
// // //           headers: { "Content-Type": "application/json" },
// // //           body: JSON.stringify(rawPayload),
// // //         });
// // //         if (response.ok) data = await response.json();
// // //       }

// // //       if (!response || !response.ok) throw new Error(`HTTP error! status: ${response?.status}`);

// // //       let dependentsData = [];
// // //       if (data && data.Status === 200 && data.Data && data.Data.dependents) {
// // //         dependentsData = data.Data.dependents;
// // //       } else if (data && data.dependents) {
// // //         dependentsData = data.dependents;
// // //       } else if (data && data.Data && Array.isArray(data.Data)) {
// // //         dependentsData = data.Data;
// // //       } else if (data && Array.isArray(data)) {
// // //         dependentsData = data;
// // //       }

// // //       const formattedDependants = dependentsData.map(dependant => ({
// // //         id: `master-${Date.now()}-${Math.random()}`,
// // //         name: dependant.dependent_name || "",
// // //         relationship: dependant.dependent_relationship || "",
// // //         age: dependant.dependent_age || calculateAgeFromDOB(dependant.dependent_dob),
// // //         dependent_dob: dependant.dependent_dob || "",
// // //         isFromMaster: true
// // //       }));

// // //       setDependantMaster(formattedDependants);
// // //     } catch (err) {
// // //       console.error("Error fetching dependant master list:", err);
// // //       setError("Failed to fetch dependant master list: " + err.message);
// // //     } finally {
// // //       setLoading(false);
// // //     }
// // //   };

// // //   const autoSave = (updatedRows) => {
// // //     // FIX: Do not filter out empty names here. 
// // //     // We must send the empty row to the parent so it persists in the state.
// // //     const apiFormatted = updatedRows.map(row => ({
// // //         name: row.name,
// // //         relationship: row.relationship,
// // //         age: row.age,
// // //         dependent_dob: row.dependent_dob
// // //     }));
// // //     onChange(apiFormatted);
// // //   };

// // //   const handleAddRow = () => {
// // //     if (readOnly) return;
    
// // //     const newRow = {
// // //       id: `new-${Date.now()}-${Math.random()}`,
// // //       name: "",
// // //       relationship: "",
// // //       age: "",
// // //       dependent_dob: "",
// // //       isFromMaster: false
// // //     };
    
// // //     const updatedRows = [...rows, newRow];
// // //     setRows(updatedRows);
// // //     autoSave(updatedRows);
// // //   };

// // //   const handleDelete = (rowId) => {
// // //     if (readOnly) return;
// // //     const updatedRows = rows.filter(row => row.id !== rowId);
// // //     setRows(updatedRows);
// // //     autoSave(updatedRows);
// // //   };

// // //   const getAvailableDependantNames = (currentRowId) => {
// // //     const selectedNames = rows
// // //       .filter(r => r.name.trim() && r.id !== currentRowId)
// // //       .map(r => r.name.trim().toLowerCase());

// // //     return dependantMaster.filter(d =>
// // //       d.name && d.name.trim() && !selectedNames.includes(d.name.trim().toLowerCase())
// // //     );
// // //   };

// // //   const updateRowData = (rowId, newData) => {
// // //     const updatedRows = rows.map(row =>
// // //       row.id === rowId ? { ...row, ...newData } : row
// // //     );
// // //     setRows(updatedRows);
// // //     autoSave(updatedRows);
// // //   };

// // //   const handleNameSelect = (rowId, selectedName) => {
// // //     if (readOnly) return;

// // //     const selectedDependant = dependantMaster.find(d =>
// // //       d.name && d.name.trim().toLowerCase() === selectedName.trim().toLowerCase()
// // //     );

// // //     let updatedData;
// // //     if (selectedDependant) {
// // //       updatedData = {
// // //         name: selectedDependant.name || selectedName,
// // //         relationship: selectedDependant.relationship || "",
// // //         age: selectedDependant.age || "",
// // //         dependent_dob: selectedDependant.dependent_dob || "",
// // //         isFromMaster: true
// // //       };
// // //       if (!updatedData.age && updatedData.dependent_dob) {
// // //         updatedData.age = calculateAgeFromDOB(updatedData.dependent_dob);
// // //       }
// // //     } else {
// // //       updatedData = { name: selectedName, isFromMaster: false };
// // //     }

// // //     updateRowData(rowId, updatedData);
// // //   };

// // //   const handleNameInput = (rowId, value) => {
// // //     if (readOnly) return;
// // //     updateRowData(rowId, { name: value, isFromMaster: false });
// // //   };

// // //   return (
// // //     <Box>
// // //       <Box sx={{ marginLeft: '15px', display: 'flex', minWidth: "700px", justifyContent: 'space-between', mt: -1 }}>
// // //         <h3 style={sectionHeadingStyle}>Dependant Details</h3>
// // //         {!readOnly && (
// // //           <Button
// // //             variant="contained"
// // //             startIcon={<AddCircleOutlineIcon />}
// // //             onClick={handleAddRow}
// // //             disabled={loading}
// // //             sx={{
// // //               textTransform: "none",
// // //               backgroundColor: "#1976d2",
// // //               "&:hover": { backgroundColor: "#1565c0" },
// // //               height: '40px',
// // //               mt: 1
// // //             }}
// // //           >
// // //             Add Dependant
// // //           </Button>
// // //         )}
// // //       </Box>

// // //       {loading && (
// // //         <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
// // //           <CircularProgress />
// // //           <Typography sx={{ ml: 2 }}>Loading dependant details...</Typography>
// // //         </Box>
// // //       )}

// // //       {error && (
// // //         <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
// // //           {error}
// // //         </Alert>
// // //       )}

// // //       <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
// // //         <Table size="small">
// // //           <TableHead>
// // //             <TableRow sx={{ bgcolor: "#1976d2" }}>
// // //               <TableCell sx={{ color: "#fff", width: "45%" }}>Name*</TableCell>
// // //               <TableCell sx={{ color: "#fff", width: "45%" }}>Relationship</TableCell>
// // //               <TableCell sx={{ color: "#fff", width: "10%", textAlign: "center" }}>Action</TableCell>
// // //             </TableRow>
// // //           </TableHead>

// // //           <TableBody>
// // //             {rows.length === 0 ? (
// // //               <TableRow>
// // //                 <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
// // //                   <Typography color="textSecondary">
// // //                     {readOnly
// // //                       ? "No dependants found."
// // //                       : "No dependants added yet. Click 'Add Dependant' to add new dependants."}
// // //                   </Typography>
// // //                 </TableCell>
// // //               </TableRow>
// // //             ) : (
// // //               rows.map((row) => (
// // //                 <TableRow key={row.id} hover>
// // //                   <TableCell>
// // //                     {!readOnly ? (
// // //                       <Autocomplete
// // //                         freeSolo
// // //                         fullWidth
// // //                         size="small"
// // //                         options={getAvailableDependantNames(row.id)}
// // //                         getOptionLabel={(option) => (typeof option === "string" ? option : option.name)}
// // //                         value={row.name}
// // //                         onChange={(event, newValue) => {
// // //                           const nameValue = typeof newValue === "string" ? newValue : newValue?.name || "";
// // //                           handleNameSelect(row.id, nameValue);
// // //                         }}
// // //                         onInputChange={(event, newInputValue, reason) => {
// // //                            if (reason === 'input') {
// // //                               handleNameInput(row.id, newInputValue);
// // //                            }
// // //                         }}
// // //                         renderInput={(params) => (
// // //                           <TextField 
// // //                             {...params} 
// // //                             placeholder="Select or type name" 
// // //                             disabled={loading}
// // //                           />
// // //                         )}
// // //                       />
// // //                     ) : (
// // //                       <Typography>{row.name || "—"}</Typography>
// // //                     )}
// // //                   </TableCell>

// // //                   <TableCell>
// // //                     <TextField
// // //                       fullWidth
// // //                       size="small"
// // //                       value={row.relationship || ""}
// // //                       InputProps={{ readOnly: true }}
// // //                       placeholder="—"
// // //                     />
// // //                   </TableCell>

// // //                   <TableCell align="center">
// // //                     {!readOnly ? (
// // //                       <IconButton color="error" onClick={() => handleDelete(row.id)} size="small">
// // //                         <DeleteIcon />
// // //                       </IconButton>
// // //                     ) : (
// // //                       <Typography variant="caption" color="textSecondary">—</Typography>
// // //                     )}
// // //                   </TableCell>
// // //                 </TableRow>
// // //               ))
// // //             )}
// // //           </TableBody>
// // //         </Table>
// // //       </TableContainer>
// // //     </Box>
// // //   );
// // // };

// // // const sectionHeadingStyle = {
// // //   marginBottom: "16px",
// // //   fontSize: "18px",
// // //   fontWeight: "600",
// // //   color: "#374151",
// // // };

// // // export default DependantDetailsGrid;


// // /**
// //  * @fileoverview DependantDetailsGrid component for managing employee dependant information.
// //  * Version 1.5.0: Enhanced stability for empty initial states and "Add Dependant" persistence.
// //  */

// // import React, { useState, useEffect, useRef } from "react";
// // import Cookies from "js-cookie";
// // import {
// //   Box,
// //   Table,
// //   TableBody,
// //   TableCell,
// //   TableContainer,
// //   TableHead,
// //   TableRow,
// //   Paper,
// //   IconButton,
// //   TextField,
// //   Button,
// //   Typography,
// //   CircularProgress,
// //   Alert,
// //   Autocomplete,
// // } from "@mui/material";

// // import DeleteIcon from "@mui/icons-material/Delete";
// // import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
// // import { HostName } from "src/assets/host/Host";
// // import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// // const calculateAgeFromDOB = (dob) => {
// //   if (!dob) return "";
// //   try {
// //     let birthDate;
// //     if (dob.includes("-")) {
// //       const parts = dob.split("-");
// //       if (parts.length === 3 && parts[0].length === 2) {
// //         birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
// //       } else {
// //         birthDate = new Date(dob);
// //       }
// //     } else {
// //       birthDate = new Date(dob);
// //     }
// //     const today = new Date();
// //     let age = today.getFullYear() - birthDate.getFullYear();
// //     const monthDiff = today.getMonth() - birthDate.getMonth();
// //     if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
// //       age--;
// //     }
// //     return age.toString();
// //   } catch { return ""; }
// // };

// // const DependantDetailsGrid = ({ token, P_id, employeeid, dependants = [], onChange, readOnly = false }) => {
// //   const [rows, setRows] = useState([]);
// //   const [loading, setLoading] = useState(false);
// //   const [error, setError] = useState(null);
// //   const [dependantMaster, setDependantMaster] = useState([]);
  
// //   // Ref to track if we just added a row locally to prevent sync-back overwrites
// //   const isAddingRow = useRef(false);

// //   const getJwtToken = () => Cookies.get("HRToken") || "";

// //   /**
// //    * Sync local state with props.
// //    * Logic: If props length matches state length, we assume it's an update.
// //    * If props are empty but state isn't (and we just clicked 'Add'), we preserve the state.
// //    */
// //   useEffect(() => {
// //     if (isAddingRow.current) {
// //       isAddingRow.current = false;
// //       return; 
// //     }

// //     if (Array.isArray(dependants)) {
// //       setRows((prevRows) => {
// //         // Map props to rows, preserving IDs of existing rows to maintain focus
// //         return dependants.map((d, index) => {
// //           const existingRow = prevRows[index];
// //           return {
// //             id: existingRow ? existingRow.id : `row-${index}-${Date.now()}`,
// //             name: d.name || "",
// //             relationship: d.relationship || "",
// //             age: d.age || "",
// //             dependent_dob: d.dependent_dob || "",
// //             isFromMaster: existingRow ? existingRow.isFromMaster : false
// //           };
// //         });
// //       });
// //     }
// //   }, [dependants]);

// //   // Fetch Dropdown Master Data (Independent of current rows)
// //   useEffect(() => {
// //     if (token && P_id && employeeid && employeeid.trim() !== "") {
// //       fetchDependantMaster();
// //     }
// //   }, [token, P_id, employeeid]);

// //   const fetchDependantMaster = async () => {
// //     setLoading(true);
// //     try {
// //       const jwtToken = getJwtToken();
// //       const rawPayload = { token: token || "HRFGVJISOVp1fncC", P_id, employeeid };
// //       let response;
// //       let data;

// //       try {
// //         const encryptedPayload = await encryptPayloadForGo(rawPayload);
// //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// //           method: "POST",
// //           headers: { "Content-Type": "application/json", "Authorization": jwtToken ? `Bearer ${jwtToken}` : "" },
// //           body: JSON.stringify({ Data: encryptedPayload }),
// //         });
// //         if (response.ok) {
// //           const encRes = await response.json();
// //           const dec = await decryptData(encRes.Data);
// //           data = typeof dec === 'string' ? JSON.parse(dec) : dec;
// //         }
// //       } catch (e) {
// //         response = await fetch(`${HostName}/EmployeeDependentDetails`, {
// //           method: "POST",
// //           headers: { "Content-Type": "application/json" },
// //           body: JSON.stringify(rawPayload),
// //         });
// //         if (response.ok) data = await response.json();
// //       }

// //       let dependentsData = data?.Data?.dependents || data?.dependents || data?.Data || [];
// //       if (!Array.isArray(dependentsData)) dependentsData = [];

// //       setDependantMaster(dependentsData.map(d => ({
// //         id: `master-${Math.random()}`,
// //         name: d.dependent_name || "",
// //         relationship: d.dependent_relationship || "",
// //         age: d.dependent_age || calculateAgeFromDOB(d.dependent_dob),
// //         dependent_dob: d.dependent_dob || "",
// //       })));
// //     } catch (err) {
// //       setError("Failed to fetch master list.");
// //     } finally { setLoading(false); }
// //   };

// //   const autoSave = (updatedRows) => {
// //     const apiFormatted = updatedRows.map(row => ({
// //       name: row.name,
// //       relationship: row.relationship,
// //       age: row.age,
// //       dependent_dob: row.dependent_dob
// //     }));
// //     onChange(apiFormatted);
// //   };

// //   const handleAddRow = () => {
// //     if (readOnly) return;
// //     isAddingRow.current = true; // Block next useEffect sync
    
// //     const newRow = {
// //       id: `new-${Date.now()}-${Math.random()}`,
// //       name: "",
// //       relationship: "",
// //       age: "",
// //       dependent_dob: "",
// //       isFromMaster: false
// //     };
    
// //     const updatedRows = [...rows, newRow];
// //     setRows(updatedRows);
// //     autoSave(updatedRows);
// //   };

// //   const handleDelete = (rowId) => {
// //     if (readOnly) return;
// //     const updatedRows = rows.filter(row => row.id !== rowId);
// //     setRows(updatedRows);
// //     autoSave(updatedRows);
// //   };

// //   const updateRowData = (rowId, newData) => {
// //     const updatedRows = rows.map(row => row.id === rowId ? { ...row, ...newData } : row);
// //     setRows(updatedRows);
// //     autoSave(updatedRows);
// //   };

// //   const handleNameSelect = (rowId, selectedName) => {
// //     const master = dependantMaster.find(d => d.name.toLowerCase() === selectedName.toLowerCase());
// //     if (master) {
// //       updateRowData(rowId, {
// //         name: master.name,
// //         relationship: master.relationship,
// //         age: master.age,
// //         dependent_dob: master.dependent_dob,
// //         isFromMaster: true
// //       });
// //     } else {
// //       updateRowData(rowId, { name: selectedName, isFromMaster: false });
// //     }
// //   };

// //   return (
// //     <Box>
// //       <Box sx={{ marginLeft: '15px', display: 'flex', minWidth: "700px", justifyContent: 'space-between', mt: -1 }}>
// //         <h3 style={sectionHeadingStyle}>Dependant Details</h3>
// //         {!readOnly && (
// //           <Button
// //             variant="contained"
// //             startIcon={<AddCircleOutlineIcon />}
// //             onClick={handleAddRow}
// //             disabled={loading}
// //             sx={{ textTransform: "none", height: '40px', mt: 1 }}
// //           >
// //             Add Dependant
// //           </Button>
// //         )}
// //       </Box>

// //       {loading && <CircularProgress size={24} sx={{ m: 2 }} />}
// //       {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

// //       <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
// //         <Table size="small">
// //           <TableHead>
// //             <TableRow sx={{ bgcolor: "#1976d2" }}>
// //               <TableCell sx={{ color: "#fff", width: "45%" }}>Name*</TableCell>
// //               <TableCell sx={{ color: "#fff", width: "45%" }}>Relationship</TableCell>
// //               <TableCell sx={{ color: "#fff", width: "10%", textAlign: "center" }}>Action</TableCell>
// //             </TableRow>
// //           </TableHead>
// //           <TableBody>
// //             {rows.length === 0 ? (
// //               <TableRow>
// //                 <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
// //                   <Typography color="textSecondary">No dependants added. Click 'Add Dependant'.</Typography>
// //                 </TableCell>
// //               </TableRow>
// //             ) : (
// //               rows.map((row) => (
// //                 <TableRow key={row.id} hover>
// //                   <TableCell>
// //                     {!readOnly ? (
// //                       <Autocomplete
// //                         freeSolo
// //                         fullWidth
// //                         size="small"
// //                         options={dependantMaster.map(d => d.name)}
// //                         value={row.name}
// //                         onChange={(e, val) => handleNameSelect(row.id, val || "")}
// //                         onInputChange={(e, val, reason) => {
// //                           if (reason === 'input') updateRowData(row.id, { name: val });
// //                         }}
// //                         renderInput={(params) => <TextField {...params} placeholder="Select or type name" />}
// //                       />
// //                     ) : <Typography>{row.name || "—"}</Typography>}
// //                   </TableCell>
// //                   <TableCell>
// //                     <TextField fullWidth size="small" value={row.relationship || ""} InputProps={{ readOnly: true }} placeholder="—" />
// //                   </TableCell>
// //                   <TableCell align="center">
// //                     {!readOnly && (
// //                       <IconButton color="error" onClick={() => handleDelete(row.id)} size="small">
// //                         <DeleteIcon />
// //                       </IconButton>
// //                     )}
// //                   </TableCell>
// //                 </TableRow>
// //               ))
// //             )}
// //           </TableBody>
// //         </Table>
// //       </TableContainer>
// //     </Box>
// //   );
// // };

// // const sectionHeadingStyle = { marginBottom: "16px", fontSize: "18px", fontWeight: "600", color: "#374151" };

// // export default DependantDetailsGrid;

// /**
//  * @fileoverview DependantDetailsGrid component for managing employee dependant information.
//  * Version 1.7.0: Fixed "Add Dependant" loop by decoupling local state from prop-sync after initialization.
//  */

// import React, { useState, useEffect, useRef } from "react";
// import Cookies from "js-cookie";
// import {
//   Box, Table, TableBody, TableCell, TableContainer, TableHead,
//   TableRow, Paper, IconButton, TextField, Button, Typography,
//   CircularProgress, Autocomplete,
// } from "@mui/material";
// import DeleteIcon from "@mui/icons-material/Delete";
// import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
// import { HostName } from "src/assets/host/Host";
// import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// const calculateAgeFromDOB = (dob) => {
//   if (!dob) return "";
//   try {
//     let birthDate;
//     if (dob.includes("-")) {
//       const parts = dob.split("-");
//       if (parts.length === 3 && parts[0].length === 2) {
//         birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
//       } else { birthDate = new Date(dob); }
//     } else { birthDate = new Date(dob); }
//     const today = new Date();
//     let age = today.getFullYear() - birthDate.getFullYear();
//     const monthDiff = today.getMonth() - birthDate.getMonth();
//     if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) { age--; }
//     return age.toString();
//   } catch { return ""; }
// };

// const DependantDetailsGrid = ({ token, P_id, employeeid, dependants = [], onChange, readOnly = false }) => {
//   const [rows, setRows] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [dependantMaster, setDependantMaster] = useState([]);
  
//   // Ref to prevent parent props from overwriting local state during active editing
//   const isSyncLocked = useRef(false);
//   const hasInitialized = useRef(false);

//   const getJwtToken = () => Cookies.get("HRToken") || "";

//   // 1. Initial Sync: Only load from props once or when data actually arrives from API
//   useEffect(() => {
//     // If we are currently adding/editing, don't let props overwrite us
//     if (isSyncLocked.current) {
//         isSyncLocked.current = false;
//         return;
//     }

//     const incoming = Array.isArray(dependants) ? dependants : [];
    
//     // Only sync if we haven't initialized yet OR if the API finally returned data
//     if (!hasInitialized.current || (rows.length === 0 && incoming.length > 0)) {
//         const formattedRows = incoming.map((d, index) => ({
//             id: `row-${index}-${Date.now()}`,
//             name: d.name || "",
//             relationship: d.relationship || "",
//             age: d.age || "",
//             dependent_dob: d.dependent_dob || "",
//         }));
//         setRows(formattedRows);
        
//         if (incoming.length > 0) {
//             hasInitialized.current = true;
//         }
//     }
//   }, [dependants]);

//   // 2. Fetch Master Data (Dropdown options)
//   useEffect(() => {
//     if (token && P_id && employeeid && employeeid.trim() !== "") {
//       fetchDependantMaster();
//     }
//   }, [token, P_id, employeeid]);

//   const fetchDependantMaster = async () => {
//     setLoading(true);
//     try {
//       const jwtToken = getJwtToken();
//       const rawPayload = { token: token || "HRFGVJISOVp1fncC", P_id, employeeid };
//       let data;

//       try {
//         const encryptedPayload = await encryptPayloadForGo(rawPayload);
//         const res = await fetch(`${HostName}/EmployeeDependentDetails`, {
//           method: "POST",
//           headers: { "Content-Type": "application/json", "Authorization": jwtToken ? `Bearer ${jwtToken}` : "" },
//           body: JSON.stringify({ Data: encryptedPayload }),
//         });
//         if (res.ok) {
//           const encRes = await res.json();
//           const dec = await decryptData(encRes.Data);
//           data = typeof dec === 'string' ? JSON.parse(dec) : dec;
//         }
//       } catch (e) {
//         const res = await fetch(`${HostName}/EmployeeDependentDetails`, {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify(rawPayload),
//         });
//         if (res.ok) data = await res.json();
//       }

//       let dependentsData = data?.Data?.dependents || data?.dependents || data?.Data || [];
//       if (!Array.isArray(dependentsData)) dependentsData = [];

//       setDependantMaster(dependentsData.map(d => ({
//         name: d.dependent_name || "",
//         relationship: d.dependent_relationship || "",
//         age: d.dependent_age || calculateAgeFromDOB(d.dependent_dob),
//         dependent_dob: d.dependent_dob || "",
//       })));
//     } catch (err) {
//       console.error("Master fetch error:", err);
//     } finally { setLoading(false); }
//   };

//   const notifyParent = (updatedRows) => {
//     isSyncLocked.current = true; // Lock sync so parent's return prop doesn't flicker the UI
//     const apiFormatted = updatedRows.map(row => ({
//       name: row.name,
//       relationship: row.relationship,
//       age: row.age,
//       dependent_dob: row.dependent_dob
//     }));
//     onChange(apiFormatted);
//   };

//   const handleAddRow = () => {
//     if (readOnly) return;
//     const newRow = {
//       id: `new-${Date.now()}-${Math.random()}`,
//       name: "",
//       relationship: "",
//       age: "",
//       dependent_dob: "",
//     };
//     const updatedRows = [...rows, newRow];
//     setRows(updatedRows);
//     notifyParent(updatedRows);
//     hasInitialized.current = true; // Ensure we don't overwrite this with empty props
//   };

//   const handleDelete = (rowId) => {
//     if (readOnly) return;
//     const updatedRows = rows.filter(row => row.id !== rowId);
//     setRows(updatedRows);
//     notifyParent(updatedRows);
//   };

//   const updateRowData = (rowId, newData) => {
//     const updatedRows = rows.map(row => row.id === rowId ? { ...row, ...newData } : row);
//     setRows(updatedRows);
//     notifyParent(updatedRows);
//   };

//   const handleNameSelect = (rowId, selectedName) => {
//     const master = dependantMaster.find(d => d.name.toLowerCase() === selectedName.toLowerCase());
//     if (master) {
//       updateRowData(rowId, {
//         name: master.name,
//         relationship: master.relationship,
//         age: master.age,
//         dependent_dob: master.dependent_dob,
//       });
//     } else {
//       updateRowData(rowId, { name: selectedName, relationship: "" });
//     }
//   };

//   return (
//     <Box>
//       <Box sx={{ marginLeft: '15px', display: 'flex', minWidth: "700px", justifyContent: 'space-between', mt: -1 }}>
//         <h3 style={{ marginBottom: "16px", fontSize: "18px", fontWeight: "600", color: "#374151" }}>Dependant Details</h3>
//         {!readOnly && (
//           <Button
//             variant="contained"
//             startIcon={<AddCircleOutlineIcon />}
//             onClick={handleAddRow}
//             disabled={loading && rows.length === 0}
//             sx={{ textTransform: "none", height: '40px', mt: 1 }}
//           >
//             Add Dependant
//           </Button>
//         )}
//       </Box>

//       <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
//         <Table size="small">
//           <TableHead>
//             <TableRow sx={{ bgcolor: "#1976d2" }}>
//               <TableCell sx={{ color: "#fff", width: "45%" }}>Name*</TableCell>
//               <TableCell sx={{ color: "#fff", width: "45%" }}>Relationship</TableCell>
//               <TableCell sx={{ color: "#fff", width: "10%", textAlign: "center" }}>Action</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {rows.length === 0 ? (
//               <TableRow>
//                 <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
//                   <Typography color="textSecondary">No dependants added. Click 'Add Dependant'.</Typography>
//                 </TableCell>
//               </TableRow>
//             ) : (
//               rows.map((row) => (
//                 <TableRow key={row.id} hover>
//                   <TableCell>
//                     {!readOnly ? (
//                       <Autocomplete
//                         freeSolo
//                         fullWidth
//                         size="small"
//                         options={dependantMaster.map(d => d.name)}
//                         value={row.name || ""}
//                         onChange={(e, val) => handleNameSelect(row.id, val || "")}
//                         onInputChange={(e, val, reason) => {
//                           if (reason === 'input') updateRowData(row.id, { name: val });
//                         }}
//                         renderInput={(params) => <TextField {...params} placeholder="Select or type name" />}
//                       />
//                     ) : <Typography>{row.name || "—"}</Typography>}
//                   </TableCell>
//                   <TableCell>
//                     <TextField 
//                       fullWidth size="small" 
//                       value={row.relationship || ""} 
//                       InputProps={{ readOnly: true }} 
//                       placeholder="—" 
//                     />
//                   </TableCell>
//                   <TableCell align="center">
//                     {!readOnly && (
//                       <IconButton color="error" onClick={() => handleDelete(row.id)} size="small">
//                         <DeleteIcon />
//                       </IconButton>
//                     )}
//                   </TableCell>
//                 </TableRow>
//               ))
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>
//     </Box>
//   );
// };

// export default DependantDetailsGrid;

/**
 * @fileoverview DependantDetailsGrid component for managing employee dependant information.
 * Version 1.8.0: Fixed data fetching for indexed keys ("01_name") and stabilized Add Row.
 */

import React, { useState, useEffect, useRef } from "react";
import Cookies from "js-cookie";
import {
  Box, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Paper, IconButton, TextField, Button, Typography,
  CircularProgress, Autocomplete,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import { HostName } from "src/assets/host/Host";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

const calculateAgeFromDOB = (dob) => {
  if (!dob) return "";
  try {
    let birthDate;
    if (dob.includes("-")) {
      const parts = dob.split("-");
      if (parts.length === 3 && parts[0].length === 2) {
        birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      } else { birthDate = new Date(dob); }
    } else { birthDate = new Date(dob); }
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) { age--; }
    return age.toString();
  } catch { return ""; }
};

const DependantDetailsGrid = ({ token, P_id, employeeid, dependants = [], onChange, readOnly = false }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dependantMaster, setDependantMaster] = useState([]);
  
  // Refs to prevent sync loops and focus loss
  const isUpdatingLocally = useRef(false);
  const hasInitialized = useRef(false);

  const getJwtToken = () => Cookies.get("HRToken") || "";

  /**
   * 1. Sync local state with props.
   * Handles standard keys {name} and API keys {"01_name"}
   */
  useEffect(() => {
    // If we just clicked "Add" or typed something, don't let props overwrite the local state
    if (isUpdatingLocally.current) {
      isUpdatingLocally.current = false;
      return;
    }

    const incoming = Array.isArray(dependants) ? dependants : [];
    
    // Sync only on first load or if the count/content actually changes from the parent
    if (!hasInitialized.current || incoming.length !== rows.length) {
      const formattedRows = incoming.map((d, index) => ({
        // Map standard keys AND indexed keys from your JSON snippet
        id: rows[index]?.id || `row-${index}-${Date.now()}`,
        name: d.name || d["01_name"] || "", 
        relationship: d.relationship || d["02_relation"] || d.relation || "",
        age: d.age || "",
        dependent_dob: d.dependent_dob || "",
      }));
      
      setRows(formattedRows);
      
      // If we got data, mark as initialized to stop aggressive syncing
      if (formattedRows.length > 0) hasInitialized.current = true;
    }
  }, [dependants]);

  // 2. Fetch Master Data for Dropdowns
  useEffect(() => {
    if (token && P_id && employeeid && employeeid.trim() !== "") {
      fetchDependantMaster();
    }
  }, [token, P_id, employeeid]);

  const fetchDependantMaster = async () => {
    setLoading(true);
    try {
      const jwtToken = getJwtToken();
      const rawPayload = { token: token || "HRFGVJISOVp1fncC", P_id, employeeid };
      let data;

      try {
        const encryptedPayload = await encryptPayloadForGo(rawPayload);
        const res = await fetch(`${HostName}/EmployeeDependentDetails`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": jwtToken ? `Bearer ${jwtToken}` : "" },
          body: JSON.stringify({ Data: encryptedPayload }),
        });
        if (res.ok) {
          const encRes = await res.json();
          const dec = await decryptData(encRes.Data);
          data = typeof dec === 'string' ? JSON.parse(dec) : dec;
        }
      } catch (e) {
        const res = await fetch(`${HostName}/EmployeeDependentDetails`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(rawPayload),
        });
        if (res.ok) data = await res.json();
      }

      let dependentsData = data?.Data?.dependents || data?.dependents || data?.Data || [];
      if (!Array.isArray(dependentsData)) dependentsData = [];

      setDependantMaster(dependentsData.map(d => ({
        name: d.dependent_name || "",
        relationship: d.dependent_relationship || "",
        age: d.dependent_age || calculateAgeFromDOB(d.dependent_dob),
        dependent_dob: d.dependent_dob || "",
      })));
    } catch (err) {
      console.error("Master fetch error:", err);
    } finally { setLoading(false); }
  };

  const notifyParent = (updatedRows) => {
    isUpdatingLocally.current = true; // Lock sync so parent update doesn't flicker
    const apiFormatted = updatedRows.map(row => ({
      name: row.name,
      relationship: row.relationship,
      age: row.age,
      dependent_dob: row.dependent_dob
    }));
    onChange(apiFormatted);
  };

  const handleAddRow = () => {
    if (readOnly) return;
    const newRow = {
      id: `new-${Date.now()}-${Math.random()}`,
      name: "",
      relationship: "",
      age: "",
      dependent_dob: "",
    };
    const updatedRows = [...rows, newRow];
    setRows(updatedRows);
    notifyParent(updatedRows);
    hasInitialized.current = true; // Prevents props from clearing the new empty row
  };

  const handleDelete = (rowId) => {
    if (readOnly) return;
    const updatedRows = rows.filter(row => row.id !== rowId);
    setRows(updatedRows);
    notifyParent(updatedRows);
  };

  const updateRowData = (rowId, newData) => {
    const updatedRows = rows.map(row => row.id === rowId ? { ...row, ...newData } : row);
    setRows(updatedRows);
    notifyParent(updatedRows);
  };

  const handleNameSelect = (rowId, selectedName) => {
    const master = dependantMaster.find(d => d.name.toLowerCase() === selectedName.toLowerCase());
    if (master) {
      updateRowData(rowId, {
        name: master.name,
        relationship: master.relationship,
        age: master.age,
        dependent_dob: master.dependent_dob,
      });
    } else {
      updateRowData(rowId, { name: selectedName, relationship: "" });
    }
  };

  return (
    <Box>
      <Box sx={{ marginLeft: '15px', display: 'flex', minWidth: "700px", justifyContent: 'space-between', mt: -1 }}>
        <h3 style={{ marginBottom: "16px", fontSize: "18px", fontWeight: "600", color: "#374151" }}>Dependant Details</h3>
        {!readOnly && (
          <Button
            variant="contained"
            startIcon={<AddCircleOutlineIcon />}
            onClick={handleAddRow}
            disabled={loading && rows.length === 0}
            sx={{ textTransform: "none", height: '40px', mt: 1 }}
          >
            Add Dependant
          </Button>
        )}
      </Box>

      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: "#1976d2" }}>
              <TableCell sx={{ color: "#fff", width: "45%" }}>Name*</TableCell>
              <TableCell sx={{ color: "#fff", width: "45%" }}>Relationship</TableCell>
              <TableCell sx={{ color: "#fff", width: "10%", textAlign: "center" }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
                  <Typography color="textSecondary">No dependants found. Click 'Add Dependant'.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    {!readOnly ? (
                      <Autocomplete
                        freeSolo
                        fullWidth
                        size="small"
                        options={dependantMaster.map(d => d.name)}
                        value={row.name || ""}
                        onChange={(e, val) => handleNameSelect(row.id, val || "")}
                        onInputChange={(e, val, reason) => {
                          if (reason === 'input') updateRowData(row.id, { name: val });
                        }}
                        renderInput={(params) => <TextField {...params} placeholder="Select or type name" />}
                      />
                    ) : <Typography>{row.name || "—"}</Typography>}
                  </TableCell>
                  <TableCell>
                    <TextField 
                      fullWidth size="small" 
                      value={row.relationship || ""} 
                      InputProps={{ readOnly: true }} 
                      placeholder="—" 
                    />
                  </TableCell>
                  <TableCell align="center">
                    {!readOnly && (
                      <IconButton color="error" onClick={() => handleDelete(row.id)} size="small">
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default DependantDetailsGrid;