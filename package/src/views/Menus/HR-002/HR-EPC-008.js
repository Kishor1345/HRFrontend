
/**
 * @fileoverview EducationalDetails Component
 * @module EducationalDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * 🎓 EDUCATIONAL QUALIFICATIONS MANAGEMENT
 * -------------------------------------------------------------------------
 * This component handles the CRUD operations for an employee's academic history.
 * Unlike simple forms, this module uses a **"Local Edit, Batch Save"** pattern.
 * 
 * Key Features:
 * 1. **Batch Saving**: Users can Add, Edit, or Delete multiple rows locally. 
 *    Nothing is sent to the server until the final "Save" button is clicked.
 * 
 * 2. **Dynamic Form Logic**: 
 *    - Selecting "SSLC" hides irrelevant fields like "University Name".
 *    - Selecting "Percentage" vs "CGPA" swaps the input fields dynamically.
 * 
 * 3. **Soft Deletes**: 
 *    - When a user deletes a row, it isn't removed immediately. It is "strikethrough" 
 *    marked visually. The actual deletion happens during the final save.
 * 
 * 4. **Visual Diffing**: 
 *    - Highlights changed cells in the table (Red) and rejected fields (Orange).
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Grid, Typography, Box, Container } from "@mui/material";
import { School} from "@mui/icons-material";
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
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";

/**
 * Custom Hook: Responsive Design
 * Helps us toggle layouts or hide complex columns on mobile devices.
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

/* --- DATA MAPPING --- */
const uiToApiFieldMap = {
  degree: "degree_or_exam",
  institution: "institution",
  university: "name_of_board",
  yearOfPassing: "month_year_of_passing",
  percentage: "percentage_of_marks",
  cgpa: "cgpa",
  cgpaMax: "cgpa_max",
  grade: "class",
  obtainedmarks: "obtained_marks",
  specialization: "specialization",
  registrno: "reg_no",
  mode: "mode",
  universityCountry: "country",
  universityState: "state",
  universityName: "universityName",
  programe: "programe",
  p_row_id: "sad_id",
};

const markingSystemOptions = [
  { label: "Percentage", value: "Percentage" },
  { label: "CGPA", value: "CGPA" },
  { label: "Not Applicable", value: "Not Applicable" },
];

/* ==============================================================================
 * MAIN COMPONENT: Educational Details Logic
 * ============================================================================== */
const EducationalDetails = ({
  color,
  employeeid,
  taskId,
  onTaskIdUpdate,
  onSectionSaveSuccess,
  onInitialDataLoad,
  serverModifiedData = [],
}) => {
  const [educationList, setEducationList] = useState([]); 
  const [pendingDeletions, setPendingDeletions] = useState(new Set()); 
  const [pendingAdditions, setPendingAdditions] = useState([]); 
  const [showForm, setShowForm] = useState(false); // Toggle between "Grid View" and "Form View"
  const [editingIndex, setEditingIndex] = useState(null); // Which row index is currently being edited?
  const [isLoading, setIsLoading] = useState(false); 
  const [isPageDirty, setIsPageDirty] = useState(false); // "True" if there are unsaved local changes
  const [apiSectionData, setApiSectionData] = useState({}); 
  const [initialApiData, setInitialApiData] = useState({}); 
  const [errors, setErrors] = useState({}); 
  const originalEditDataRef = useRef(null); 
  
  const responsive = useResponsive();
  const isMobile = responsive.isMobile;

  const defaultForm = {
    p_row_id: "",
    degree: "",
    institution: "",
    university: "",
    universityName: "",
    yearOfPassing: null,

    markingSystem: "",
    percentage: "",
    cgpa: "",
    cgpaMax: "",
    obtainedmarks: "",

    grade: "",
    specialization: "",
    registrno: "",
    mode: "",
    universityCountry: "",
    universityState: "",
    programe: "",
    is_deleted: false,
  };

  const [form, setForm] = useState(defaultForm);
  const baselineData =
    editingIndex !== null
      ? originalEditDataRef.current || defaultForm
      : defaultForm;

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

  /* --- MODIFICATION TRACKING LOGIC --- */

  /**
   * 1. Backend Highlights (Orange)
   *    Checks if the Manager/Server rejected specific fields in previous workflows.
   */
  const backendTableHighlights = useMemo(() => {
    const highlights = {};

    if (serverModifiedData?.length > 0 && educationList.length > 0) {
      serverModifiedData.forEach((rec) => {
        const targetRowId = rec.row_id;
        const rowIndex = educationList.findIndex(
          (item) => String(item.p_row_id) === String(targetRowId)
        );

        if (rowIndex !== -1) {
          if (rec.modified_field && rec.is_deleted_json === null) {
            const uiKey =
              apiFieldToUiField[rec.modified_field] || rec.modified_field;
            highlights[`${rowIndex}-${uiKey}`] = true;
          }
          if (rec.is_deleted_json !== null) {
            highlights[`${rowIndex}-deleted`] = true;
          }
        }
      });
    }

    return highlights;
  }, [serverModifiedData, educationList, apiFieldToUiField]);

  /**
   * 2. Table Highlights (Red)
   *    Compares current grid data against the initial load.
   *    Used to paint cells red in the main table view.
   */
  const tableHighlights = useMemo(() => {
    const highlights = { ...backendTableHighlights };

    educationList.forEach((row, index) => {
      Object.keys(row).forEach((uiKey) => {
        if (uiKey === "is_deleted" || uiKey === "markingSystem") return;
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
  }, [educationList, initialApiData, backendTableHighlights]);

  /**
   * 3. Current Form Highlights (Red)
   *    Used when the Form Modal is open to show what the user is currently typing/changing.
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
    if (
      !serverModifiedData ||
      serverModifiedData.length === 0 ||
      educationList.length === 0
    )
      return;

    const updatedList = [...educationList];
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
        setPendingDeletions((prev) => new Set(prev).add(String(rowId)));
      }
    });

    if (changed) {
      setEducationList(updatedList);
      const newInit = {};
      updatedList.forEach((r, i) =>
        Object.keys(r).forEach((k) => (newInit[`${i}-${k}`] = r[k]))
      );
      setInitialApiData(newInit);
      if (onInitialDataLoad) onInitialDataLoad(newInit);
    }
  }, [
    serverModifiedData,
    educationList.length,
    apiFieldToUiField,
    onInitialDataLoad,
  ]);

  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  /* ---  DATA TRANSFORMATION HELPERS --- */

  /**
   * Prepares the Local Form Data for the API Payload.
   * Handles logic like clearing Percentage if CGPA is selected.
   */
  const transformFormToApi = (formData, index, initialDataSnapshot) => {
    const safeNumeric = (val) => (val === "" || val == null ? 0 : val);
    const rowModifiedColumns = [];
    Object.keys(formData).forEach((uiKey) => {
      if (uiKey === "is_deleted" || uiKey === "markingSystem") return;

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
    let finalPercentage = 0;
    let finalObtained = 0;
    let finalCgpa = "";
    let finalCgpaMax = "";

    if (formData.markingSystem === "Percentage") {
      finalPercentage = safeNumeric(formData.percentage);
      finalObtained = safeNumeric(formData.obtainedmarks);
    } else if (formData.markingSystem === "CGPA") {
      finalCgpa = formData.cgpa;
      finalCgpaMax = formData.cgpaMax;
    }

    return {
      sad_id: formData.p_row_id ? Number(formData.p_row_id) : 0,
      degree_or_exam: formData.degree,
      institution: formData.institution,
      month_year_of_passing: formData.yearOfPassing,

      percentage_of_marks: finalPercentage,
      obtained_marks: finalObtained,
      cgpa: finalCgpa,
      cgpa_max: finalCgpaMax,

      name_of_board: formData.university,
      country: formData.universityCountry,
      state: formData.universityState,
      reg_no: formData.registrno,
      specialization: formData.specialization,
      mode: formData.mode,
      class: formData.grade,
      programe: formData.programe,
      universityName: formData.universityName,
      is_deleted: formData.is_deleted ? 1 : 0,
      modified_columns: rowModifiedColumns, // Critical for audit
    };
  };

  /**
   * Converts API Response -> Local Form Data.
   * Handles logic like inferring "Marking System" from data (if Percentage > 0, system is Percentage).
   */
  const transformApiDataToForm = (edu, index) => {
    const safe = (val) =>
      val == null || val === "0" || val === 0 ? "" : String(val);
    const safeStr = (val) => (val == null ? "" : String(val));
    const rowId = edu.sad_id || edu.p_row_id || index + 1;

    const perc = safe(edu.percentage_of_marks || edu.percentage);
    const cgpaVal = safeStr(edu.cgpa);
    let system = "Not Applicable";
    if (perc && parseFloat(perc) > 0) {
      system = "Percentage";
    } else if (cgpaVal && cgpaVal !== "") {
      system = "CGPA";
    }

    return {
      p_row_id: rowId,
      degree: safeStr(edu.degree_or_exam || edu.degree),
      institution: safeStr(edu.institution),
      university: safeStr(
        edu.board_name || edu.name_of_board || edu.university
      ),
      yearOfPassing: safeStr(edu.month_year_of_passing || edu.yearOfPassing),

      markingSystem: system,
      percentage: perc,
      cgpa: cgpaVal,
      cgpaMax: safeStr(edu.cgpa_max),
      obtainedmarks: safe(edu.obtainedmarks || edu.obtained_marks),

      grade: safeStr(edu.class || edu.grade),
      specialization: safeStr(edu.specialization),
      registrno: safeStr(edu.reg_no || edu.registration_no || edu.registrno),
      mode: safeStr(edu.mode),
      universityCountry: safeStr(
        edu.education_country || edu.country || edu.universityCountry
      ),
      universityState: safeStr(
        edu.education_state || edu.state || edu.universityState
      ),
      universityName: safeStr(edu.university_name || edu.universityName || ""),
      programe: safeStr(edu.programe || ""),
      is_deleted: !!edu.is_deleted,
    };
  };

  /* ---  API CALLS --- */

  const fetchEducationDetails = async (empId) => {
    if (!empId) {
      setEducationList(pendingAdditions);
      return;
    }
    setIsLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = empId.split("-")[0].trim();
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        employeeid: pureId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/EmployeeEducationDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      let records = [];
      const data = await res.json();
      const decrypted = await decryptData(data.Data);

      if (decrypted.Status === 200) {
        if (Array.isArray(decrypted.Data?.education_details))
          records = decrypted.Data.education_details;
        else if (Array.isArray(decrypted.Data)) records = decrypted.Data;
      }

      const transformed = records
        .filter(isRecordMeaningful)
        .map((item, index) => transformApiDataToForm(item, index));
      let finalList = transformed.map((item) => {
        if (pendingDeletions.has(String(item.p_row_id)))
          return { ...item, is_deleted: true };
        return item;
      });
      finalList = [...finalList, ...pendingAdditions]; // Add local unsaved rows
      setEducationList(finalList);
      const initData = {};
      finalList.forEach((item, idx) => {
        Object.keys(item).forEach((k) => (initData[`${idx}-${k}`] = item[k]));
      });
      setInitialApiData(initData);
      setIsPageDirty(pendingAdditions.length > 0 || pendingDeletions.size > 0);
    } catch (err) {
      setEducationList(pendingAdditions);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (employeeid) fetchEducationDetails(employeeid);
    else {
      setEducationList(pendingAdditions);
      setPendingDeletions(new Set());
    }
  }, [employeeid]);

  /**
   * Generic Dropdown Fetcher
   */
  const fetchMaster = async (comboname, key) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", session_id, comboname };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/ComboValueMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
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
  const fetchCountry = async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", session_id };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/CountryMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      if (decrypted.Status === 200)
        setApiSectionData((prev) => ({
          ...prev,
          country: (decrypted.Data || []).map((c) => ({
            label: c.countryname,
            value: c.countrycode || c.countryname,
          })),
        }));
    } catch (e) {
    }
  };

  const fetchState = async (cc) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        countrycode: cc,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/StateMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      if (decrypted.Status === 200)
        setApiSectionData((prev) => ({
          ...prev,
          state: (decrypted.Data || []).map((s) => ({
            label: s.statename,
            value: s.id?.toString() || s.statename,
            countryCode: s.countrycode || cc,
          })),
        }));
    } catch (e) {
    }
  };

  useEffect(() => {
    fetchMaster("Degree", "degree");
    fetchMaster("Mode", "mode");
    fetchMaster("Board", "university");
    fetchCountry();
  }, []);

  const getFilteredStates = () =>
    form.universityCountry
      ? (apiSectionData.state || []).filter(
          (s) => s.countryCode === form.universityCountry
        )
      : [];

  /* --- FORM HANDLERS --- */

  const handleCountryChange = (selected) => {
    const val = selected?.value || "";
    setForm((prev) => ({
      ...prev,
      universityCountry: val,
      universityState: "", // Reset state when country changes
    }));
    if (val) fetchState(val);
    if (errors.universityCountry)
      setErrors((prev) => ({ ...prev, universityCountry: null }));
  };

  const handleStateChange = (selected) => {
    setForm((prev) => ({ ...prev, universityState: selected?.value || "" }));
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errors[e.target.name])
      setErrors((prev) => ({ ...prev, [e.target.name]: null }));
  };

  const handleDropdownChange = (name, sel) => {
    const value = sel?.value || "";
    if (name === "degree") {
      const currentId = form.p_row_id;
      setForm({
        ...defaultForm,
        p_row_id: currentId,
        degree: value,
      });
      setErrors({});
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
      if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleMarkingSystemChange = (sel) => {
    const val = sel?.value || "";
    setForm((prev) => ({
      ...prev,
      markingSystem: val,
    }));
    if (errors.markingSystem)
      setErrors((prev) => ({ ...prev, markingSystem: null }));
  };

  const handlePercentageChange = (e) => {
    let val = e.target.value;
    if (val === "") {
      setForm((prev) => ({ ...prev, percentage: "" }));
      return;
    }
    const numVal = parseFloat(val);
    if (!isNaN(numVal)) {
      if (numVal > 100) val = "100";
      if (numVal < 0) val = "0";
    }
    setForm((prev) => ({ ...prev, percentage: val }));
    if (errors.percentage) setErrors((prev) => ({ ...prev, percentage: null }));
  };
  
  const handleDateChange = (newValue) => {
    const formattedDate = newValue ? dayjs(newValue).format("MM/YYYY") : "";
    setForm((prev) => ({ ...prev, yearOfPassing: formattedDate }));
    if (errors.yearOfPassing)
      setErrors((prev) => ({ ...prev, yearOfPassing: null }));
  };
  const validateForm = () => {
    const newErrors = {};
    if (!form.degree) newErrors.degree = "Qualification is required";
    if (!form.institution) newErrors.institution = "Institution is required";
    if (!form.yearOfPassing)
      newErrors.yearOfPassing = "Year/Month of passing is required";
    if (!form.markingSystem)
      newErrors.markingSystem = "Marking System is required";
    if (!form.registrno) newErrors.registrno = "Reg No is required";
    if (!form.mode) newErrors.mode = "Mode is required";
    if (!form.grade) newErrors.grade = "Grade/Class is required";
    if (!["Diploma", "SSLC", "HSC"].includes(form.degree) && !form.programe) {
      newErrors.programe = "Programe is required";
    }

    if (
      !["Diploma", "PG", "UG", "MS", "PhD"].includes(form.degree) &&
      !form.university
    ) {
      newErrors.university = "Board is required";
    }

    if (!["SSLC", "HSC"].includes(form.degree)) {
      if (!form.universityName)
        newErrors.universityName = "University Name is required";
      if (!form.universityCountry)
        newErrors.universityCountry = "Country is required";
    }

    if (form.degree !== "SSLC" && !form.specialization) {
      newErrors.specialization = "Specialization is required";
    }

    if (form.markingSystem === "Percentage") {
      if (!form.percentage) newErrors.percentage = "Percentage is required";
    } else if (form.markingSystem === "CGPA") {
      if (!form.cgpa) newErrors.cgpa = "CGPA is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Adds or Updates the record in the React State (Local).
   * Does NOT save to database yet.
   */
  const handleLocalAddUpdate = () => {
    if (!validateForm()) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text: "Please fill all required fields highlighted in red.",
        timer: 2000,
        showConfirmButton: false,
      });
      return;
    }

    let updatedList = [...educationList];
    let newRecord;

    if (editingIndex === null) {
      const currentIds = educationList.map((e) => Number(e.p_row_id || 0));
      const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
      newRecord = { ...form, p_row_id: maxId + 1 };
      updatedList.push(newRecord);
      setPendingAdditions((prev) => [...prev, newRecord]);
    } else {
      const existingId = updatedList[editingIndex].p_row_id;
      newRecord = { ...form, p_row_id: existingId };
      updatedList[editingIndex] = newRecord;
      setPendingAdditions((prev) =>
        prev.map((r) => (r.p_row_id === existingId ? newRecord : r))
      );
    }

    setEducationList(updatedList);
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

  const gridRowStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: "16px",
    marginBottom: "16px",
  };

  /**
   * Soft Delete Logic.
   * Marks row as deleted in UI but keeps it until final save.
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

    const rowId = educationList[index].p_row_id;
    const updatedList = [...educationList];
    updatedList[index] = { ...updatedList[index], is_deleted: true };

    setEducationList(updatedList);
    setPendingDeletions((prev) => new Set(prev).add(String(rowId)));
    setPendingAdditions((prev) => prev.filter((r) => r.p_row_id !== rowId));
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
   * Encrypts and sends all changes (adds, edits, deletes) to backend.
   */
  const handleFinalSave = async () => {
    if (!taskId) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Save Personal Details first.",
      });
      return;
    }
    if (educationList.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No Data",
        text: "Please add education details first.",
      });
      return;
    }

    try {
      setIsLoading(true);
      const result = await saveToSadBasicDetails(educationList);

      setIsPageDirty(false);
      setPendingDeletions(new Set());
      setPendingAdditions([]);

      Swal.fire({
        icon: "success",
        title: "Saved",
        text: "All records saved successfully!",
      });

      if (onSectionSaveSuccess) {
        onSectionSaveSuccess(result.taskId);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to save",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveToSadBasicDetails = async (fullEducationList) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");
    const pureId = employeeid.split("-")[0].trim();

    const education_data = fullEducationList.map((item, index) =>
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
      module_name: "EDUCATION_DETAILS",
      contact_data: null,
      dependents_data: null,
      experience_data: null,
      language_data: null,
      nominee_data: null,
      education_data: education_data,
    };

    const encrypted = await encryptPayloadForGo(payload);
    const res = await fetch(`${HostName}/SadBasicDetails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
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

    if (decrypted.Status !== 200)
      throw new Error(decrypted.message || "Save failed");
    return { success: true, taskId: finalTaskId };
  };

  /**
   * Helper to render cells in the table with modification highlights
   */
  const renderModifiedCell = (row, index, fieldKey) => {
    const cellKey = `${index}-${fieldKey}`;
    const isModified = tableHighlights[cellKey];
    const isRowDeleted = row.is_deleted;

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
        {row[fieldKey] || "-"}
      </Box>
    );
  };

  const handleEdit = async (index) => {
    if (educationList[index].is_deleted) {
      Swal.fire({
        icon: "info",
        text: "Cannot edit a record marked for deletion.",
      });
      return;
    }

    const record = educationList[index];
    originalEditDataRef.current = JSON.parse(JSON.stringify(record));
    setForm({ ...defaultForm, ...record });
    setEditingIndex(index);
    setShowForm(true);
    setErrors({});
    if (record.universityCountry) {
      fetchState(record.universityCountry);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelForm = () => {
    resetForm();
  };

  const isRecordMeaningful = (row) => {
    if (!row) return false;
    const ignoreKeys = ["sad_id", "p_row_id", "is_deleted"];
    return Object.entries(row).some(([key, val]) => {
      if (ignoreKeys.includes(key)) return false;
      return val !== null && val !== undefined && String(val).trim() !== "";
    });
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
          fetchEducationDetails(employeeid);
        }
      });
    } else {
      fetchEducationDetails(employeeid);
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
          {subtitle && (
            <Typography variant="body2" sx={{ color: "#64748b" }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      <Box
        sx={{ height: 3, borderRadius: 2, background: color, opacity: 0.3 }}
      />
    </Box>
  );

  /* -------------------------------------------------------------------------- */
  /* RENDER UI: What the user actually sees */
  /* -------------------------------------------------------------------------- */
  return (
    <Box sx={{ minHeight: "100vh", py: 2, px: { xs: 1, md: 3 } }}>
      <Container maxWidth={false} sx={{ maxWidth: "1600px" }}>
        <SectionHeader
          icon={School}
          title="Educational Details"
          subtitle={`Employee: ${employeeid || "None"}`}
        />
        {isLoading && (
          <Typography textAlign="center" py={4}>
            Loading...
          </Typography>
        )}

        {/* --- ADD/EDIT FORM SLIDE-IN --- */}
        <AnimatedSlide
          in={showForm}
          direction="up"
          timeout={1500}
          unmountOnExit
        >
          <DependentSectionCard color={color}>
            <SectionHeader
              icon={School}
              title={
                editingIndex !== null
                  ? `Edit Qualification #${editingIndex + 1}`
                  : "Add New"
              }
            />

            <div style={gridRowStyle}>
              {/* Qualification Dropdown */}
              <Grid item xs={12} sm={6} md={4}>
                <TrackedDropdown
                  Component={Dropdown}
                  label={
                    <>
                      Qualification
                      <RequiredAsterisk />
                    </>
                  }
                  options={apiSectionData.degree || []}
                  value={
                    apiSectionData.degree?.find(
                      (o) => o.value === form.degree
                    ) || null
                  }
                  onChange={(sel) => handleDropdownChange("degree", sel)}
                  name="degree"
                  modifiedFields={currentFormHighlights}
                  fullWidth
                  error={!!errors.degree}
                  helperText={errors.degree}
                />
              </Grid>

              {/* Conditional Fields based on Qualification */}
              {form.degree && (
                <>
                  {!["Diploma", "SSLC", "HSC"].includes(form.degree) && (
                    <Grid item xs={12} sm={6} md={4}>
                      <TrackedTextField
                        label={
                          <>
                            Programe
                            <RequiredAsterisk />
                          </>
                        }
                        name="programe"
                        value={form.programe}
                        onChange={handleChange}
                        fullWidth
                        modifiedFields={currentFormHighlights}
                        error={!!errors.programe}
                        helperText={errors.programe}
                      />
                    </Grid>
                  )}
                  {!["Diploma", "PG", "UG", "MS", "PhD"].includes(
                    form.degree
                  ) && (
                    <Grid item xs={12} sm={6} md={4}>
                      <TrackedDropdown
                        Component={Dropdown}
                        label={
                          <>
                            Board
                            <RequiredAsterisk />
                          </>
                        }
                        options={apiSectionData.university || []}
                        value={
                          apiSectionData.university?.find(
                            (o) => o.value === form.university
                          ) || null
                        }
                        onChange={(sel) =>
                          handleDropdownChange("university", sel)
                        }
                        name="university"
                        modifiedFields={currentFormHighlights}
                        fullWidth
                        error={!!errors.university}
                        helperText={errors.university}
                      />
                    </Grid>
                  )}
                  <Grid item xs={12} sm={6} md={4}>
                    <TrackedTextField
                      label={
                        <>
                          Institution
                          <RequiredAsterisk />
                        </>
                      }
                      name="institution"
                      value={form.institution}
                      onChange={handleChange}
                      fullWidth
                      modifiedFields={currentFormHighlights}
                      error={!!errors.institution}
                      helperText={errors.institution}
                    />
                  </Grid>
                  {!["SSLC", "HSC"].includes(form.degree) && (
                    <>
                      <Grid item xs={12} sm={6} md={4}>
                        <TrackedTextField
                          label={
                            <>
                              University Name
                              <RequiredAsterisk />
                            </>
                          }
                          name="universityName"
                          value={form.universityName}
                          onChange={handleChange}
                          fullWidth
                          modifiedFields={currentFormHighlights}
                          error={!!errors.universityName}
                          helperText={errors.universityName}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={4}>
                        <TrackedDropdown
                          Component={Dropdown}
                          label={
                            <>
                              Country
                              <RequiredAsterisk />
                            </>
                          }
                          options={apiSectionData.country || []}
                          value={
                            apiSectionData.country?.find(
                              (o) => o.value === form.universityCountry
                            ) || null
                          }
                          onChange={handleCountryChange}
                          name="universityCountry"
                          modifiedFields={currentFormHighlights}
                          fullWidth
                          error={!!errors.universityCountry}
                          helperText={errors.universityCountry}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={4}>
                        <TrackedDropdown
                          Component={Dropdown}
                          label="State"
                          options={getFilteredStates()}
                          value={
                            getFilteredStates().find(
                              (o) => o.value === form.universityState
                            ) || null
                          }
                          onChange={handleStateChange}
                          name="universityState"
                          modifiedFields={currentFormHighlights}
                          fullWidth
                          disabled={!form.universityCountry}
                        />
                      </Grid>
                    </>
                  )}

                  {/* Date Picker for Month & Year */}
                  <Grid item xs={12} sm={6} md={4}>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <DatePicker
                        views={["month", "year"]}
                        label={
                          <>
                            Month & Year of Passing
                            <RequiredAsterisk />
                          </>
                        }
                        value={
                          form.yearOfPassing
                            ? dayjs(form.yearOfPassing, "MM/YYYY")
                            : null
                        }
                        onChange={handleDateChange}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            error: !!errors.yearOfPassing,
                            helperText: errors.yearOfPassing,
                            sx: currentFormHighlights["yearOfPassing"]
                              ? {
                                  backgroundColor: "#f0f9ff",
                                  "& .MuiOutlinedInput-notchedOutline": {
                                    borderColor: "#0ea5e9",
                                    borderWidth: 2,
                                  },
                                }
                              : {},
                          },
                        }}
                      />
                    </LocalizationProvider>
                  </Grid>

                  <Grid item xs={12} sm={6} md={4}>
                    <TrackedTextField
                      label={
                        <>
                          Reg. No/Cert. No
                          <RequiredAsterisk />
                        </>
                      }
                      name="registrno"
                      value={form.registrno}
                      onChange={handleChange}
                      fullWidth
                      modifiedFields={currentFormHighlights}
                      error={!!errors.registrno}
                      helperText={errors.registrno}
                    />
                  </Grid>
                  {form.degree !== "SSLC" && (
                    <Grid item xs={12} sm={6} md={4}>
                      <TrackedTextField
                        label={
                          <>
                            Specialization
                            <RequiredAsterisk />
                          </>
                        }
                        name="specialization"
                        value={form.specialization}
                        onChange={handleChange}
                        fullWidth
                        modifiedFields={currentFormHighlights}
                        error={!!errors.specialization}
                        helperText={errors.specialization}
                      />
                    </Grid>
                  )}
                  <Grid item xs={12} sm={6} md={4}>
                    <TrackedDropdown
                      Component={Dropdown}
                      label={
                        <>
                          Mode
                          <RequiredAsterisk />
                        </>
                      }
                      options={apiSectionData.mode || []}
                      value={
                        apiSectionData.mode?.find(
                          (o) => o.value === form.mode
                        ) || null
                      }
                      onChange={(sel) => handleDropdownChange("mode", sel)}
                      name="mode"
                      modifiedFields={currentFormHighlights}
                      fullWidth
                      error={!!errors.mode}
                      helperText={errors.mode}
                    />
                  </Grid>

                  {/* Marking System Selection */}
                  <Grid item xs={12} sm={6} md={4}>
                    <TrackedDropdown
                      Component={Dropdown}
                      label={
                        <>
                          Marking System
                          <RequiredAsterisk />
                        </>
                      }
                      options={markingSystemOptions}
                      value={
                        markingSystemOptions.find(
                          (o) => o.value === form.markingSystem
                        ) || null
                      }
                      onChange={handleMarkingSystemChange}
                      name="markingSystem"
                      modifiedFields={currentFormHighlights}
                      fullWidth
                      error={!!errors.markingSystem}
                      helperText={errors.markingSystem}
                    />
                  </Grid>

                  {/* Dynamic Fields: Percentage vs CGPA */}
                  {form.markingSystem === "Percentage" && (
                    <>
                      <Grid item xs={12} sm={6} md={3}>
                        <TrackedTextField
                          label={
                            <>
                              Percentage
                              <RequiredAsterisk />
                            </>
                          }
                          name="percentage"
                          type="number"
                          value={form.percentage}
                          onChange={handlePercentageChange}
                          fullWidth
                          modifiedFields={currentFormHighlights}
                          inputProps={{ min: 0, max: 100 }}
                          error={!!errors.percentage}
                          helperText={errors.percentage}
                        />
                      </Grid>
                    </>
                  )}

                  {form.markingSystem === "CGPA" && (
                    <>
                     <Grid item xs={12} sm={6} md={3}>
                        <TrackedTextField
                          label="CGPA (Out of)"
                          name="cgpaMax"
                          value={form.cgpaMax}
                          onChange={handleChange}
                          fullWidth
                          modifiedFields={currentFormHighlights}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <TrackedTextField
                          label={
                            <>
                              CGPA Scored
                              <RequiredAsterisk />
                            </>
                          }
                          name="cgpa"
                          value={form.cgpa}
                          onChange={handleChange}
                          fullWidth
                          modifiedFields={currentFormHighlights}
                          error={!!errors.cgpa}
                          helperText={errors.cgpa}
                        />
                      </Grid>
                    </>
                  )}

                  <Grid item xs={12} sm={6} md={4}>
                    <TrackedTextField
                      label={
                        <>
                          Grade/Class
                          <RequiredAsterisk />
                        </>
                      }
                      name="grade"
                      value={form.grade}
                      onChange={handleChange}
                      fullWidth
                      modifiedFields={currentFormHighlights}
                      error={!!errors.grade}
                      helperText={errors.grade}
                    />
                  </Grid>
                </>
              )}
            </div>

            <Box
              sx={{
                mt: 4,
                display: "flex",
                justifyContent: "flex-end",
                gap: 2,
              }}
            >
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

        {/* --- MAIN GRID TABLE --- */}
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
                data={educationList}
                showAddButton={true}
                onAdd={handleAddNew}
                enableActions={!showForm}
                emptyMessage="No data available"
                columns={[
                  {
                    id: "degree",
                    label: "Qualification",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "degree"),
                  },
                  {
                    id: "programe",
                    label: "Program",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "programe"),
                  },
                  {
                    id: "specialization",
                    label: "Specialization",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "specialization"),
                  },
                  {
                    id: "university",
                    label: "Board",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "university"),
                  },
                  {
                    id: "universityName",
                    label: "University Name",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "universityName"),
                  },
                  {
                    id: "institution",
                    label: "Institution",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "institution"),
                  },
                  {
                    id: "yearOfPassing",
                    label: "Year",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "yearOfPassing"),
                  },
                  {
                    id: "percentage",
                    label: "%",
                    render: (row, idx) =>
                      renderModifiedCell(row, idx, "percentage"),
                  },
                  {
                    id: "cgpa",
                    label: "CGPA",
                    render: (row, idx) => {
                      const displayVal =
                        row.cgpa && row.cgpaMax
                          ? `${row.cgpa}/${row.cgpaMax}`
                          : row.cgpa || "-";
                      const isCgpaMod = tableHighlights[`${idx}-cgpa`];
                      const isMaxMod = tableHighlights[`${idx}-cgpaMax`];
                      const isModified = isCgpaMod || isMaxMod;
                      const isRowDeleted = row.is_deleted;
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
                          {displayVal}
                        </Box>
                      );
                    },
                  },
                  {
                    id: "grade",
                    label: "Class",
                    render: (row, idx) => renderModifiedCell(row, idx, "grade"),
                  },
                ]}
                onEdit={(row, idx) => handleEdit(idx)}
                onDelete={(idx) => handleDelete(idx)}
              />
            )}

            {/* --- ACTION FOOTER (Save/Cancel All) --- */}
            {(educationList.length > 0 || isPageDirty) && !showForm && (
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
                <CancelButton onClick={handleCancelAll}>Cancel</CancelButton>
                <SaveButton onClick={handleFinalSave} disabled={isLoading}>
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

export default EducationalDetails;