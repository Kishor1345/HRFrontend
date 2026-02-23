/**
 * @fileoverview ExperienceDetails Component
 * @module ExperienceDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * PROFESSIONAL EXPERIENCE MANAGEMENT
 * -------------------------------------------------------------------------
 * This component manages the Create, Read, Update, and Delete (CRUD) operations 
 * for an employee's professional work history.
 * 
 * Key Features:
 * 1. Batch Saving Strategy: 
 *    - Changes (Add/Edit/Delete) are performed locally in the browser memory first.
 *    - No database calls are made until the user clicks the final "Save" button.
 * 
 * 2. Automatic Experience Calculation:
 *    - When the user selects "From Date" and "To Date", the system automatically 
 *      calculates the duration in "X Years Y Months" and fills the Total Experience field.
 * 
 * 3. Soft Deletes:
 *    - Deleted rows are visually struck through but retained in memory until the 
 *      final save, allowing users to review deletions before committing.
 * 
 * 4. Modification Tracking:
 *    - Highlights fields changed by the user (Red) or rejected by a manager (Orange).
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.0.1
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Grid,
  Typography,
  Box,
  Container,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { Work, Save, Cancel } from "@mui/icons-material";
import Dropdown from "src/components/ui/Dropdown";
import AnimatedSlide from "src/components/ui/Transition";
import DependentSectionCard from "src/components/ui/TopColorCard";
import CommonDataTable from "src/components/ui/TableData";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Cookies from "js-cookie";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
import Swal from "sweetalert2";
import {
  useModificationTracker,
  TrackedTextField,
  TrackedDropdown,
} from "src/components/Process/ModifiedFields";

/**
 * Custom Hook: Responsive Design Helper
 * Detects window resize events to toggle between mobile and desktop views.
 * Used to adjust table layouts or padding on smaller screens.
 */
const useResponsive = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  });
  useEffect(() => {
    const handleResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return {
    isMobile: windowSize.width <= 768,
    isDesktop: windowSize.width > 1024,
  };
};

/* --- Data Mapping Configuration --- */

/**
 * Map: UI Field Names -> API Field Names
 * This object maps the camelCase keys used in the React State to the snake_case keys
 * expected by the Backend Database. This is crucial for the "Save" payload.
 */
const uiToApiFieldMap = {
  organization: "organization_name",
  designation: "designation_experience",
  fromDate: "from_date",
  toDate: "to_date",
  totalExperience: "total_experience",
  payScale: "pay_scale",
  currency: "currency",
  employmentType: "type_of_employment",
  address: "address1",
  isGovt: "is_govt_employee",
  p_row_id: "sad_id",
};

/**
 * Helper: Date Format Converters
 * Handles conversion between API date format (DD-MM-YYYY) and Input date format (YYYY-MM-DD).
 */
const convertDateToInput = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

const convertInputToDate = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

/**
 * Helper: Record Validity Checker
 * Filters out empty rows that might come from the API with only an ID but no data.
 */
const isRecordMeaningful = (row) => {
  if (!row) return false;
  const ignoreKeys = ["sad_id", "p_row_id", "is_deleted", "is_govt_employee"];
  return Object.entries(row).some(([key, val]) => {
    if (ignoreKeys.includes(key)) return false;
    return val !== null && val !== undefined && String(val).trim() !== "";
  });
};

const currencyOptions = [
  { label: "INR", value: "INR" },
  { label: "USD", value: "USD" },
  { label: "EUR", value: "EUR" },
  { label: "GBP", value: "GBP" },
  { label: "AUD", value: "AUD" },
  { label: "SGD", value: "SGD" },
];

/* ==============================================================================
 * MAIN COMPONENT: Experience Details Logic
 * ============================================================================== */
const ExperienceDetails = ({
  color,
  employeeid,
  taskId,
  onTaskIdUpdate,
  onSectionSaveSuccess,
  onInitialDataLoad,
  serverModifiedData = [],
}) => {
  const [experienceList, setExperienceList] = useState([]);
  const [pendingDeletions, setPendingDeletions] = useState(new Set());
  const [pendingAdditions, setPendingAdditions] = useState([]);
  const [showForm, setShowForm] = useState(false); // Toggles between Table View and Add/Edit Form
  const [editingIndex, setEditingIndex] = useState(null); // Tracks which row is being edited
  const [isLoading, setIsLoading] = useState(false);
  const [isPageDirty, setIsPageDirty] = useState(false); // Flags if there are unsaved changes
  const [apiSectionData, setApiSectionData] = useState({});
  const [initialApiData, setInitialApiData] = useState({});
  const [errors, setErrors] = useState({});

  const originalEditDataRef = useRef(null);
  const responsive = useResponsive();
  const isMobile = responsive.isMobile;

  const defaultForm = {
    p_row_id: "",
    organization: "",
    designation: "",
    fromDate: "",
    toDate: "",
    totalExperience: "",
    payScale: "",
    currency: "",
    employmentType: "",
    address: "",
    isGovt: false,
    is_deleted: false,
  };

  const [form, setForm] = useState(defaultForm);
  const baselineData =
    editingIndex !== null ? (originalEditDataRef.current || defaultForm) : defaultForm;
  
  const { modifiedFields: localModifiedFields } = useModificationTracker(
    baselineData,
    form
  );

  const apiFieldToUiField = useMemo(
    () =>
      Object.entries(uiToApiFieldMap).reduce((acc, [ui, api]) => {
        acc[api] = ui;
        return acc;
      }, {}),
    []
  );

  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  /* --- Modification Tracking Logic --- */

  /**
   * 1. Backend Highlights:
   * Identifies fields rejected/modified by the Manager in previous workflow steps.
   * These will typically appear in Orange.
   */
  const backendTableHighlights = useMemo(() => {
    const highlights = {};
    if (serverModifiedData?.length > 0 && experienceList.length > 0) {
      serverModifiedData.forEach((rec) => {
        const targetRowId = rec.row_id;
        const rowIndex = experienceList.findIndex(
          (item) => String(item.p_row_id) === String(targetRowId)
        );

        if (rowIndex !== -1) {
          if (rec.modified_field && rec.is_deleted_json === null) {
            const uiKey = apiFieldToUiField[rec.modified_field] || rec.modified_field;
            highlights[`${rowIndex}-${uiKey}`] = true;
          }
          if (rec.is_deleted_json !== null) {
            highlights[`${rowIndex}-deleted`] = true;
          }
        }
      });
    }
    return highlights;
  }, [serverModifiedData, experienceList, apiFieldToUiField]);

  /**
   * 2. Local Table Highlights:
   * Compares the current list against the initial loaded data.
   * Changes made by the user in the current session appear in Red.
   */
  const tableHighlights = useMemo(() => {
    const highlights = { ...backendTableHighlights };
    experienceList.forEach((row, index) => {
      Object.keys(row).forEach((uiKey) => {
        if (uiKey === "is_deleted") return;
        const cellKey = `${index}-${uiKey}`;
        const initialVal = initialApiData[cellKey];
        const currentVal = row[uiKey];

        const strInitial = initialVal == null ? "" : String(initialVal).trim();
        const strCurrent = currentVal == null ? "" : String(currentVal).trim();

        if (strInitial !== strCurrent) {
          highlights[cellKey] = true;
        }
      });
      if (row.is_deleted) {
        highlights[`${index}-deleted`] = true;
      }
    });
    return highlights;
  }, [experienceList, initialApiData, backendTableHighlights]);

  /**
   * 3. Form Highlights:
   * Visual feedback inside the Add/Edit modal while typing.
   */
  const currentFormHighlights = useMemo(() => {
    const highlights = {};
    if (showForm && editingIndex !== null) {
      Object.keys(backendTableHighlights).forEach((key) => {
        if (key.startsWith(`${editingIndex}-`)) {
          highlights[key.split("-")[1]] = true;
        }
      });
    }
    Object.keys(localModifiedFields).forEach((key) => {
      if (localModifiedFields[key]) highlights[key] = true;
    });
    return highlights;
  }, [showForm, editingIndex, backendTableHighlights, localModifiedFields]);
  useEffect(() => {
    if (!serverModifiedData || serverModifiedData.length === 0 || experienceList.length === 0)
      return;

    const updatedList = [...experienceList];
    let changed = false;

    serverModifiedData.forEach((rec) => {
      const rowId = rec.row_id;
      const idx = updatedList.findIndex(
        (item) => String(item.p_row_id) === String(rowId)
      );
      if (idx === -1) return;
      if (rec.modified_field && rec.is_deleted_json === null) {
        const apiField = rec.modified_field;
        const newVal = rec.current_value ?? "";
        const uiField = apiFieldToUiField[apiField];
        if (uiField && updatedList[idx][uiField] !== newVal) {
          updatedList[idx][uiField] = newVal;
          changed = true;
        }
      }
      if (rec.is_deleted_json !== null && !updatedList[idx].is_deleted) {
        updatedList[idx].is_deleted = true;
        changed = true;
        setPendingDeletions(prev => new Set(prev).add(String(rowId)));
      }
    });

    if (changed) {
      setExperienceList(updatedList);
      const newInit = {};
      updatedList.forEach((r, i) =>
        Object.keys(r).forEach((k) => (newInit[`${i}-${k}`] = r[k]))
      );
      setInitialApiData(newInit);
      if (onInitialDataLoad) onInitialDataLoad(newInit);
    }
  }, [serverModifiedData, experienceList.length, apiFieldToUiField, onInitialDataLoad]);

  const gridRowStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: "16px",
    marginBottom: "16px",
  };

  /* --- Data Transformation Helpers --- */

  /**
   * Transform: Local Form State -> API Payload
   * prepares the data for saving to the backend.
   */
  const transformFormToApi = (formData, index, initialDataSnapshot) => {
    const rowModifiedColumns = [];

    Object.keys(formData).forEach((uiKey) => {
      if (uiKey === "is_deleted") return;
      const cellKey = `${index}-${uiKey}`;
      const initialValue = initialDataSnapshot[cellKey];
      const currentValue = formData[uiKey];

      if (String(initialValue || "") !== String(currentValue || "")) {
        const apiField = uiToApiFieldMap[uiKey];
        if (apiField && apiField !== "sad_id") {
          rowModifiedColumns.push(apiField);
        }
      }
    });

    return {
      sad_id: formData.p_row_id ? Number(formData.p_row_id) : 0,
      organization_name: formData.organization,
      designation_experience: formData.designation,
      from_date: convertInputToDate(formData.fromDate),
      to_date: convertInputToDate(formData.toDate),
      total_experience: formData.totalExperience,
      pay_scale: formData.payScale,
      currency: formData.currency,
      type_of_employment: formData.employmentType,
      address1: formData.address,
      is_govt_employee: formData.isGovt ? "1" : "0",
      is_deleted: formData.is_deleted ? 1 : 0,
      modified_columns: rowModifiedColumns, // Used for audit trail
    };
  };

  /**
   * Transform: API Response -> Local Form State
   * Prepares the data for display in the UI.
   */
 const transformApiDataToForm = (exp, index) => {
  const safeStr = (val) => (val == null ? "" : String(val));
  const formatExp = (val) => (val == null ? "" : String(val)); 

  const rowId = exp.sad_id || exp.p_row_id || (index + 1);

    return {
      p_row_id: rowId,
      organization: safeStr(exp.organization_name),
      designation: safeStr(exp.designation_experience),
      fromDate: convertDateToInput(safeStr(exp.from_date)),
      toDate: convertDateToInput(safeStr(exp.to_date)),
      totalExperience: formatExp(exp.total_experience),     
      payScale: safeStr(exp.pay_scale),
      currency: safeStr(exp.currency),
      employmentType: safeStr(exp.type_of_employment),
      address: safeStr(exp.address1),
      isGovt: String(exp.is_govt_employee) === "1",
      is_deleted: !!exp.is_deleted,
    };
  };

  /* --- API Interaction --- */

  const fetchExperienceDetails = async (empId) => {
    if (!empId) {
      setExperienceList(pendingAdditions);
      return;
    }
    setIsLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = empId.split("-")[0].trim();
      
      const payload = { 
        token: "HRFGVJISOVp1fncC", 
        P_id: session_id,
        employeeid: pureId 
      };
      
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/EmployeeExperienceDetails`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);
      let records = [];

      if (decrypted.Status === 200 && Array.isArray(decrypted.Data)) {
        records = decrypted.Data.filter(isRecordMeaningful);
      }

      const transformed = records.map((item, index) => transformApiDataToForm(item, index));
      let finalList = transformed.map(item => {
        if (pendingDeletions.has(String(item.p_row_id))) return { ...item, is_deleted: true };
        return item;
      });

      finalList = [...finalList, ...pendingAdditions];
      setExperienceList(finalList);

      const initData = {};
      finalList.forEach((item, idx) => {
        Object.keys(item).forEach((k) => (initData[`${idx}-${k}`] = item[k]));
      });
      setInitialApiData(initData);
      setIsPageDirty(pendingAdditions.length > 0 || pendingDeletions.size > 0);
    } catch (err) {
      setExperienceList(pendingAdditions);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (employeeid) fetchExperienceDetails(employeeid);
    else {
      setExperienceList(pendingAdditions);
      setPendingDeletions(new Set());
    }
  }, [employeeid]);

  /**
   * Generic Dropdown Data Fetcher
   */
  const fetchMaster = async (comboname, key) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", P_id: session_id, comboname };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/ComboValueMaster`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      if (decrypted.Status === 200) {
        setApiSectionData((prev) => ({
          ...prev,
          [key]: (decrypted.Data || []).map((i) => ({
            label: i.combovalue,
            value: i.combovalue,
          })),
        }));
      }
    } catch (e) {
    }
  };

  useEffect(() => {
    fetchMaster("EmployeeType", "employmentType");
  }, []);

  /* --- Form Event Handlers --- */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if(errors[name]) setErrors(prev => ({...prev, [name]: null}));
  };

  const handleDropdownChange = (name, sel) => {
    setForm((prev) => ({ ...prev, [name]: sel?.value || "" }));
    if(errors[name]) setErrors(prev => ({...prev, [name]: null}));
  };
  useEffect(() => {
    if (form.fromDate && form.toDate) {
      const startDate = new Date(form.fromDate);
      const endDate = new Date(form.toDate);

      if (!isNaN(startDate) && !isNaN(endDate)) {
        if (startDate > endDate) {
          return;
        }

        let years = endDate.getFullYear() - startDate.getFullYear();
        let months = endDate.getMonth() - startDate.getMonth();
        if (months < 0) {
          years--;
          months += 12;
        }

        const calculatedExp = `${years} Years ${months} Months`;
        setForm((prev) => {
          if (prev.totalExperience !== calculatedExp) {
            return { ...prev, totalExperience: calculatedExp };
          }
          return prev;
        });
      }
    } else {
      setForm((prev) => {
        if (prev.totalExperience !== "") {
          return { ...prev, totalExperience: "" };
        }
        return prev;
      });
    }
  }, [form.fromDate, form.toDate]);

  const validateForm = () => {
    const newErrors = {};
    if (!form.organization) newErrors.organization = "Organization Name is required";
    if (!form.address) newErrors.address = "Address is required";
    if (!form.designation) newErrors.designation = "Designation is required";
    if (!form.fromDate) newErrors.fromDate = "From Date is required";
    if (!form.toDate) newErrors.toDate = "To Date is required";
    if (!form.payScale) newErrors.payScale = "Pay Scale is required";
    if (!form.employmentType) newErrors.employmentType = "Type of Employment is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Adds or Updates the record locally in the React State.
   * Does NOT save to the database yet.
   */
  const handleLocalAddUpdate = () => {
    if (!validateForm()) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text: "Please fill all required fields highlighted in red.",
        timer: 2000,
        showConfirmButton: false
      });
      return;
    }
    
    let updatedList = [...experienceList];
    let newRecord;

    if (editingIndex === null) {
      const currentIds = experienceList.map((e) => Number(e.p_row_id || 0));
      const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
      newRecord = { ...form, p_row_id: maxId + 1 };
      updatedList.push(newRecord);
      setPendingAdditions(prev => [...prev, newRecord]);
    } else {
      const existingId = updatedList[editingIndex].p_row_id;
      newRecord = { ...form, p_row_id: existingId };
      updatedList[editingIndex] = newRecord;
      setPendingAdditions(prev => prev.map(r => r.p_row_id === existingId ? newRecord : r));
    }

    setExperienceList(updatedList);
    setIsPageDirty(true);
    resetForm();

    Swal.fire({
      icon: "success",
      title: editingIndex === null ? "Added to List" : "Updated in List",
      text: "Changes highlighted in table. Click Save to commit.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  /**
   * Soft Delete Logic.
   * Marks row as deleted in UI but keeps it in memory until final save.
   */
  const handleDelete = async (index) => {
    const result = await Swal.fire({
      title: "Delete Record?",
      text: "This record will be marked for deletion. Click Save to persist.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Mark as Deleted",
    });

    if (!result.isConfirmed) return;

    const rowId = experienceList[index].p_row_id;
    const updatedList = [...experienceList];
    updatedList[index] = { ...updatedList[index], is_deleted: true };

    setExperienceList(updatedList);
    setPendingDeletions(prev => new Set(prev).add(String(rowId)));
    setPendingAdditions(prev => prev.filter(r => r.p_row_id !== rowId));
    setIsPageDirty(true);

    Swal.fire({
      icon: "success",
      title: "Marked for Deletion",
      text: "Row is now striked out. Click Save to commit deletion.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  /**
   * Final Save Handler.
   * Encrypts and sends all changes (adds, edits, deletes) to the backend API.
   */
  const handleFinalSave = async () => {
    if (!taskId) {
      Swal.fire({ icon: "error", title: "Error", text: "Save Personal Details first." });
      return;
    }
    if (experienceList.length === 0) {
      Swal.fire({ icon: "warning", title: "No Data", text: "Please add experience details first." });
      return;
    }
    try {
      setIsLoading(true);
      const result = await saveToSadBasicDetails(experienceList);
      setIsPageDirty(false);
      setPendingDeletions(new Set());
      setPendingAdditions([]);
      Swal.fire({
        icon: "success",
        title: "Saved",
        text: "All records saved successfully!",
      });
      if (onSectionSaveSuccess) onSectionSaveSuccess(result.taskId);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Error", text: err.message || "Failed to save" });
    } finally {
      setIsLoading(false);
    }
  };

  const saveToSadBasicDetails = async (fullList) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");
    const pureId = employeeid.split("-")[0].trim();

    const experience_data = fullList.map((item, index) =>
      transformFormToApi(item, index, initialApiData)
    );

    const payload = {
      token: "HRFGVJISOVp1fncC",
      P_id: session_id,
      action_type: "saveasdraft",
      task_id: taskId,
      process_id: 2,
      task_status_id: 6,
      employee_id: pureId,
      updated_by: pureId,
      initiated_by: "Admin",
      user_role: "HR_ADMIN",
      p_row_id: 0,
      module_name: "EXPERIENCE_DETAILS",
      contact_data: null,
      dependents_data: null,
      education_data: null,
      language_data: null,
      nominee_data: null,
      experience_data: experience_data,
    };

    const encrypted = await encryptPayloadForGo(payload);
    const res = await fetch(`${HostName}/SadBasicDetails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
      body: JSON.stringify({ Data: encrypted }),
    });

    const data = await res.json();
    const decrypted = await decryptData(data.Data);

    let finalTaskId = taskId;
    if (decrypted.Data?.task_id) {
      finalTaskId = decrypted.Data.task_id;
      if (finalTaskId !== taskId && onTaskIdUpdate) {
        onTaskIdUpdate(finalTaskId);
      }
    }
    if (decrypted.Status !== 200) throw new Error(decrypted.message || "Save failed");

    setPendingDeletions(new Set());
    setPendingAdditions([]);
    return { success: true, taskId: finalTaskId };
  };

  /**
   * Helper to render cells with visual indicators for modification or deletion.
   */
  const renderModifiedCell = (row, index, fieldKey) => {
    const cellKey = `${index}-${fieldKey}`;
    const isModified = tableHighlights[cellKey];
    const isRowDeleted = row.is_deleted;

    let displayValue = row[fieldKey];
    if(fieldKey === 'isGovt') displayValue = row[fieldKey] ? "Yes" : "No";

    return (
      <Box
        component="span"
        sx={{
          ...(isModified && {
            border: `1px dashed ${color}`,
            backgroundColor: `${color}15`,
            borderRadius: "4px",
            px: 1,
            py: 0.5,
            display: "inline-block",
            width: "100%",
            fontWeight: 600,
          }),
          ...(isRowDeleted && {
            textDecoration: "line-through",
            color: "#94a3b8",
            opacity: 0.6,
          }),
        }}
      >
        {displayValue || "-"}
      </Box>
    );
  };

  const handleEdit = async (index) => {
    if (experienceList[index].is_deleted) {
      Swal.fire({ icon: "info", text: "Cannot edit a record marked for deletion." });
      return;
    }
    const record = experienceList[index];
    originalEditDataRef.current = JSON.parse(JSON.stringify(record));
    setForm({ ...defaultForm, ...record });
    setEditingIndex(index);
    setShowForm(true);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelForm = () => {
    resetForm();
  };

  const resetForm = () => {
    setForm(defaultForm);
    setShowForm(false);
    setEditingIndex(null);
    setErrors({});
    originalEditDataRef.current = null;
  };

  const handleAddNew = () => {
    if (!employeeid) {
      Swal.fire({ icon: "error", text: "Select employee first." });
      return;
    }
    resetForm();
    setShowForm(true);
  };

  const handleCancelAll = () => {
    if (isPageDirty) {
      Swal.fire({
        title: "Discard Changes?",
        text: "You have unsaved changes. Reloading data...",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, Discard",
      }).then((res) => {
        if (res.isConfirmed) {
          setPendingDeletions(new Set());
          setPendingAdditions([]);
          fetchExperienceDetails(employeeid);
        }
      });
    } else {
      fetchExperienceDetails(employeeid);
    }
  };

  const SectionHeader = ({ icon: Icon, title, subtitle }) => (
    <Box sx={{ mb: isMobile ? 2 : 3 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1.5 }}>
        <Box
          sx={{
            p: 1.8,
            borderRadius: 3,
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon sx={{ fontSize: 22, color: "#fff" }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight={800} sx={{ color: "#0f172a" }}>
            {title}
          </Typography>
          {subtitle && <Typography variant="body2" sx={{ color: "#64748b" }}>{subtitle}</Typography>}
        </Box>
      </Box>
      <Box sx={{ height: 3, borderRadius: 2, background: color, opacity: 0.3 }} />
    </Box>
  );

  /* ==============================================================================
   * RENDER UI: View Structure
   * ============================================================================== */
  return (
    <Box sx={{ minHeight: "100vh", py: 2, px: { xs: 1, md: 3 } }}>
      <Container maxWidth={false} sx={{ maxWidth: "1600px" }}>
        <SectionHeader
          icon={Work}
          title="Experience Details"
          subtitle={`Employee: ${employeeid || "None"}`}
        />
        {isLoading && <Typography textAlign="center" py={4}>Loading...</Typography>}

        {/* --- ADD/EDIT FORM MODAL (Slide in) --- */}
        <AnimatedSlide in={showForm} direction="up" timeout={1500} unmountOnExit>
          <DependentSectionCard color={color}>
            <SectionHeader
              icon={Work}
              title={editingIndex !== null ? `Edit Experience #${editingIndex + 1}` : "Add New"}
            />

           <div style={gridRowStyle}>
              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                  label={
                    <>
                     Organization Name
                      <RequiredAsterisk />
                    </>
                  }
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  error={!!errors.organization}
                  helperText={errors.organization}
                />
              </Grid>

              
              <Grid item xs={12} sm={6} md={8}>
                <TrackedTextField
                  label={
                    <>
                     Address

                      <RequiredAsterisk />
                    </>
                  }
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  fullWidth
                  multiline
                  rows={1}
                  modifiedFields={currentFormHighlights}
                  error={!!errors.address}
                  helperText={errors.address}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                   label={
                    <>
                     Designation
                      <RequiredAsterisk />
                    </>
                  }
                  name="designation"
                  value={form.designation}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  error={!!errors.designation}
                  helperText={errors.designation}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                  label={
                    <>
                     From Date
                      <RequiredAsterisk />
                    </>
                  }
                  name="fromDate"
                  type="date"
                  value={form.fromDate}
                  onChange={handleChange}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  modifiedFields={currentFormHighlights}
                  error={!!errors.fromDate}
                  helperText={errors.fromDate}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                   label={
                    <>
                     To Date
                      <RequiredAsterisk />
                    </>
                  }
                  name="toDate"
                  type="date"
                  value={form.toDate}
                  onChange={handleChange}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  modifiedFields={currentFormHighlights}
                  error={!!errors.toDate}
                  helperText={errors.toDate}
                />
              </Grid>

              {/* Read-Only: Calculated Experience */}
              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                  label="Total Experience"
                  name="totalExperience"
                  value={form.totalExperience}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  disabled={true} // Read-only
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

          {/* Currency Dropdown */}
              <Grid item xs={12} sm={6} md={4}>
                <TrackedDropdown
                  Component={Dropdown}
                   label={
                    <>
                     Currency
                      <RequiredAsterisk />
                    </>
                  }
                  options={currencyOptions}
                  value={currencyOptions.find((o) => o.value === form.currency)}
                  onChange={(sel) => handleDropdownChange("currency", sel)}
                  name="currency"
                  modifiedFields={currentFormHighlights}
                  fullWidth
                />
              </Grid>

              {/* Pay Scale Field */}
              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                   label={
                    <>
                     Pay Scale
                      <RequiredAsterisk />
                    </>
                  }
                  name="payScale"
                  value={form.payScale}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  error={!!errors.payScale}
                  helperText={errors.payScale}
                />
              </Grid>

              {/* Employment Type Dropdown */}
              <Grid item xs={12} sm={6} md={4}>
                <TrackedDropdown
                  Component={Dropdown}
                   label={
                    <>
                     Type of Employment
                      <RequiredAsterisk />
                    </>
                  }
                  options={apiSectionData.employmentType || []}
                  value={apiSectionData.employmentType?.find((o) => o.value === form.employmentType) || null}
                  onChange={(sel) => handleDropdownChange("employmentType", sel)}
                  name="employmentType"
                  modifiedFields={currentFormHighlights}
                  fullWidth
                  error={!!errors.employmentType}
                  helperText={errors.employmentType}
                />
              </Grid>


              <Grid item xs={12} sm={6} md={4} display="flex" alignItems="center">
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.isGovt}
                      onChange={handleChange}
                      name="isGovt"
                      sx={{ color: color, '&.Mui-checked': { color: color } }}
                    />
                  }
                  label="Is Govt Employee?"
                />
              </Grid>
            </div>

            <Box sx={{ mt: 4, display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <CancelButton onClick={handleCancelForm} color={color} />
              <SaveButton
                onClick={handleLocalAddUpdate}
                color={color}
                label={editingIndex !== null ? "Update" : "Add"}
                disabled={isLoading}
              />
            </Box>
          </DependentSectionCard>
        </AnimatedSlide>

        {/* --- MAIN DATA TABLE --- */}
        <AnimatedSlide in={true} direction="up" timeout={800}>
  <Box sx={{ mt: 4 }}>
    {!employeeid && (
      <Typography textAlign="center" color="text.secondary">
        Select employee to view records.
      </Typography>
    )}

    {employeeid && !isMobile && (
      <CommonDataTable
        color={color}
        data={experienceList}
        showAddButton={true}
        onAdd={handleAddNew}
        enableActions={!showForm}
        emptyMessage="No professional experience records found."
        columns={[
          {
            id: "organization",
            label: "Organization",
            render: (row, idx) => renderModifiedCell(row, idx, "organization"),
          },
          {
            id: "designation",
            label: "Designation",
            render: (row, idx) => renderModifiedCell(row, idx, "designation"),
          },
          {
            id: "address",
            label: "Address",
            render: (row, idx) => renderModifiedCell(row, idx, "address"),
          },
          {
            id: "fromDate",
            label: "From",
            render: (row, idx) => renderModifiedCell(row, idx, "fromDate"),
          },
          {
            id: "toDate",
            label: "To",
            render: (row, idx) => renderModifiedCell(row, idx, "toDate"),
          },
          {
            id: "totalExperience",
            label: "Total Exp",
            render: (row, idx) => renderModifiedCell(row, idx, "totalExperience"),
          },
          {
            id: "employmentType",
            label: "Type",
            render: (row, idx) => renderModifiedCell(row, idx, "employmentType"),
          },
          {
            id: "currency",
            label: "Currency",
             render: (row, idx) => renderModifiedCell(row, idx, "currency"),
          },
          {
            id: "payScale",
            label: "Pay Scale",
            render: (row, idx) => renderModifiedCell(row, idx, "payScale"),
          },
          {
            id: "isGovt",
            label: "Govt?",
            render: (row, idx) => renderModifiedCell(row, idx, "isGovt"),
          },
        ]}
        onEdit={(row, idx) => handleEdit(idx)}
        onDelete={(idx) => handleDelete(idx)}
      />
    )}

    {/* --- ACTION FOOTER (Save/Cancel) --- */}
    {(experienceList.length > 0 || isPageDirty) && !showForm && (
      <Box
        sx={{
          mt: 4,
          p: 2,
          borderTop: `1px solid ${color}`,
          display: "flex",
          justifyContent: "flex-end",
          gap: 2,
          backgroundColor: "#f8fafc",
          borderRadius: "0 0 8px 8px",
        }}
      >
        <CancelButton startIcon={<Cancel />} onClick={handleCancelAll}>
          Cancel
        </CancelButton>
        <SaveButton startIcon={<Save />} onClick={handleFinalSave} disabled={isLoading}>
          Save
        </SaveButton>
      </Box>
    )}
  </Box>
</AnimatedSlide>
      </Container>
    </Box>
  );
};

export default ExperienceDetails;