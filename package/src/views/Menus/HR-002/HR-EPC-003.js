
/**
 * @fileoverview PersonalDetails Component
 * @module PersonalDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * EMPLOYEE PERSONAL INFORMATION AND CORE DATA MANAGEMENT
 * -------------------------------------------------------------------------
 * This component serves as the primary data entry point for an employee's 
 * core profile. It manages personal identity, residency, banking, and 
 * appointment details within the Service Audit (SAD) workflow.
 * 
 * Key Features:
 * 1. Intelligent Cascading Dropdowns:
 *    Automatically filters States and Districts based on the selected Country. 
 *    Includes specialized logic to auto-select 'India' for Indian nationals 
 *    while resetting residency fields for foreign nationals (OCI/NRI).
 * 
 * 2. Workflow State Management (Save and Hold):
 *    Detects if an employee already has an ongoing draft. It provides the 
 *    user with the option to continue an existing task or discard it to 
 *    start fresh, ensuring data integrity across different administrative sessions.
 * 
 * 3. Secure Multi-Layer Validation:
 *    Implements conditional validation (e.g., Spouse Name is mandatory only if 
 *    Marital Status is 'Married'). It also features an auto-scroll mechanism 
 *    that directs the user's focus to the first invalid field upon a failed save.
 * 
 * 4. Dual-Source Modification Highlighting:
 *    Combines local user edits (Red) with server-side rejections (Orange) 
 *    into a single unified tracking object to guide the user through corrections.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.1.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Grid, Typography, Box, Fade, alpha, Container } from "@mui/material";
import {
  CheckCircle,
  WorkOutlined,
  CreditCard,
  PersonOutlineOutlined,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import Cookies from "js-cookie";
import AnimatedSlide from "src/components/ui/Transition";
import DependentSectionCard from "src/components/ui/TopColorCard";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Dropdown from "src/components/ui/Dropdown";
import DatePickerField from "src/components/ui/Date";
import FancyCircularLoader from "src/components/ui/Loader";
import {
  useModificationTracker,
  TrackedTextField,
  TrackedDropdown,
  TrackedDatePicker,
  TrackedCheckbox,
} from "src/components/Process/ModifiedFields";
import { HostName } from "src/assets/host/Host";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

/* --- Static Configuration --- */
const activeOptions = [
  { label: "Yes", value: "Yes" },
  { label: "No", value: "No" },
];

const percentageOptions = [
  { label: "40%", value: "40" },
  { label: "80%", value: "80" },
];

/**
 * Utility: Date Formatter (UI to API)
 * Converts YYYY-MM-DD to the DD-MM-YYYY format required by the database.
 */
const formatToDDMMYYYY = (dateStr) => {
  if (!dateStr) return "";
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
  const cleanDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;

  const parts = cleanDate.split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return cleanDate;
};

/**
 * Utility: Date Formatter (API to UI)
 * Converts DD-MM-YYYY or ISO strings to the YYYY-MM-DD format required by HTML5 inputs.
 */
const formatToYYYYMMDD = (dateStr) => {
  if (!dateStr) return "";
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split("-");
    return `${year}-${month}-${day}`;
  }
  if (dateStr.includes("T")) {
    return dateStr.split("T")[0];
  }
  return dateStr;
};

const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(5, 1fr)",
  gap: "16px",
  marginBottom: "16px",
};

/**
 * Helper: Read-Only Styling
 * Applies a consistent background and cursor style to disabled form inputs.
 */
const getDisabledStyle = (isDisabled) => ({
  backgroundColor: isDisabled ? "#f1f5f9" : "transparent",
  "& .MuiInputBase-root": {
    backgroundColor: isDisabled ? "#f1f5f9" : "inherit",
  },
  "& .MuiInputBase-input.Mui-disabled": {
    WebkitTextFillColor: "#94a3b8",
    cursor: "not-allowed",
  },
});

/* ==============================================================================
 * MAIN COMPONENT: PersonalDetails
 * ============================================================================== */
const PersonalDetails = ({
  color,
  formData = {},
  onFormDataChange,
  onEmployeeSelect,
  setTaskId,
  taskId,
  onModifiedFieldsChange,
  modifiedFields = {},
  initialApiData = {},
  onInitialDataLoad,
  onSectionSaveSuccess,
  serverModifiedData = [],
  onRequestTypeChange,
}) => {
  const [form, setForm] = useState({
    employeeid: "",
    prefix: "",
    firstName: "",
    middlename: "",
    lastName: "",
    genders: "",
    dob: "",
    age: "",
    personalemail: "",
    alternative_email: "",
    email: "",
    mobilenumber: "",
    emergencyPhone: "",
    hometown: "",
    nationality: "",
    mothertongue: "",
    religion: "",
    category: "",
    birthplace: "",
    birthdistrict: "",
    birthstate: "",
    country: "",
    aadhaarnumber: "",
    pannumber: "",
    fathername: "",
    mothername: "",
    maritalStatus: "",
    spousename: "",
    isphysicallychanlleged: false,
    percentageofdisabilty: "",
    natureofdisability: "",
    identification_marks: "",
    identification_marks_2: "",
    bankName: "",
    bank_acct_no: "",
    ifsc: "",
    branch_name: "",
    employeename: "",
    employeetype: "",
    department: "",
    designation: "",
    section: "",
    routeto: "",
    grade: "",
    emp_group: "",
    payinfo: "",
    basicpay: "",
    nonpracticepay: "",
    name_of_pay_band: "",
    doj: "",
    doc: "",
    dor: "",
    roomno: "",
    office_extension_no: "",
    isactive: "",
    employee_status: "",
    effective_date: "",
    ...formData,
  });
  const [loading, setLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [apiSectionData, setApiSectionData] = useState({
    country: [],
    birthState: [],
    birthDistrict: [],
    languages: [],
    ...initialApiData,
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [localInitialData, setLocalInitialData] = useState({});
  const [backendModifiedFields, setBackendModifiedFields] = useState({});
  const [fetchedTaskId, setFetchedTaskId] = useState(null);
  const reportedDirtyFieldsRef = useRef(new Set());
  const isForeign = ["Foreign", "OCI", "NRI"].includes(form.nationality);
  const isIndian = form.nationality === "Indian";

  /**
   * Logical Diffing: Tracks changes between current form state and initial load.
   */
  const baselineData =
    Object.keys(initialApiData).length > 0 ? initialApiData : localInitialData;
  const { modifiedFields: localModifiedFields } = useModificationTracker(
    baselineData,
    form
  );

  /**
   * Combined highlight map: Merges local edits with server-pushed modification flags.
   */
  const displayModifiedFields = {
    ...backendModifiedFields,
    ...modifiedFields,
    ...localModifiedFields,
  };

  /**
   * Effect: Modification Reporter
   * Communicates dirty field status to the parent component for global form tracking.
   */
  useEffect(() => {
    if (!onModifiedFieldsChange) return;
    const currentDirtyKeys = new Set(Object.keys(localModifiedFields));
    const reportedKeys = reportedDirtyFieldsRef.current;

    currentDirtyKeys.forEach((key) => {
      if (!reportedKeys.has(key)) {
        onModifiedFieldsChange(key, true);
        reportedKeys.add(key);
      }
    });

    const keysToRemove = [];
    reportedKeys.forEach((key) => {
      if (!currentDirtyKeys.has(key)) {
        onModifiedFieldsChange(key, false);
        keysToRemove.push(key);
      }
    });
    keysToRemove.forEach((k) => reportedKeys.delete(k));
  }, [localModifiedFields, onModifiedFieldsChange]);

  /**
   * Generic API Fetcher for Master Data.
   */
  const fetchMaster = async (url, payload = {}) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const fullPayload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        ...payload,
      };
      const encrypted = await encryptPayloadForGo(fullPayload);
      const res = await fetch(`${HostName}/${url}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      return decrypted.Status === 200 ? decrypted.Data : [];
    } catch (e) {
      return [];
    }
  };

  /* --- Cascading Dropdown Logic --- */

  const fetchCountries = async () => {
    const data = await fetchMaster("CountryMaster");
    const options = (data || []).map((r) => ({
      label: r.countryname,
      value: r.countrycode,
      id: r.id,
    }));
    setApiSectionData((prev) => ({ ...prev, country: options }));
    return options;
  };

  const fetchStates = async (countryCode) => {
    if (!countryCode) {
      setApiSectionData((prev) => ({ ...prev, birthState: [] }));
      return;
    }
    const data = await fetchMaster("StateMaster", { countrycode: countryCode });
    const options = (data || []).map((r) => ({
      label: r.statename,
      value: r.statename,
      id: r.id,
    }));
    setApiSectionData((prev) => ({ ...prev, birthState: options }));
    return options;
  };

  const fetchDistricts = async (countryCode, stateName) => {
    if (!countryCode || !stateName) {
      setApiSectionData((prev) => ({ ...prev, birthDistrict: [] }));
      return;
    }

    let stateId = null;
    const foundState = apiSectionData.birthState?.find(
      (s) => s.value === stateName || s.label === stateName
    );
    if (foundState) stateId = foundState.id;

    if (!stateId) return [];

    const data = await fetchMaster("DistrictMaster", {
      countrycode: countryCode,
      stateid: stateId,
    });
    const options = (data || [])
      .filter((r) => r.isactive === "1" || r.isactive === 1)
      .map((r) => ({
        label: r.districtname,
        value: r.districtname,
        id: r.id,
      }));
    setApiSectionData((prev) => ({ ...prev, birthDistrict: options }));
    return options;
  };

  /**
   * Handler: Nationality Change
   * Special logic: If switched to 'Indian', we auto-load India's States.
   * If switched to a foreign status, we reset residency selections.
   */
  const handleNationalityChange = async (selectedOption) => {
    const val = selectedOption?.value;
    if (val === form.nationality) return;

    const isForeignNat = (nat) => ["Foreign", "OCI", "NRI"].includes(nat);
    const prevForeign = isForeignNat(form.nationality);
    const newForeign = isForeignNat(val);

    let newFormState = { ...form, nationality: val };

    if (prevForeign !== newForeign) {
      newFormState = {
        ...newFormState,
        country: "",
        birthstate: "",
        birthdistrict: "",
      };
    }

    if (val === "Indian") {
      const indiaObj = apiSectionData.country.find(
        (c) => c.label.toLowerCase() === "india"
      );
      if (indiaObj) {
        newFormState.country = indiaObj.value;
        await fetchStates(indiaObj.value);
      }
    } else if (prevForeign !== newForeign) {
      setApiSectionData((prev) => ({
        ...prev,
        birthState: [],
        birthDistrict: [],
      }));
    }

    setForm(newFormState);
    onFormDataChange(newFormState);
  };

  const handleCountryChange = async (selectedOption) => {
    const val = selectedOption?.value;
    if (val === form.country) return;

    setForm((prev) => ({
      ...prev,
      country: val,
      birthstate: "",
      birthdistrict: "",
    }));
    onFormDataChange({
      ...form,
      country: val,
      birthstate: "",
      birthdistrict: "",
    });
    await fetchStates(val);
  };

  const handleStateChange = async (selectedOption) => {
    const val = selectedOption?.value;
    if (val === form.birthstate) return;

    setForm((prev) => ({ ...prev, birthstate: val, birthdistrict: "" }));
    onFormDataChange({ ...form, birthstate: val, birthdistrict: "" });
    await fetchDistricts(form.country, val);
  };

  const handleDistrictChange = (selectedOption) => {
    const val = selectedOption?.value;
    const updated = { ...form, birthdistrict: val };
    setForm(updated);
    onFormDataChange(updated);
  };

  /* --- Validation Framework --- */

  const validationRules = {
    employeeid: { required: true, message: "Employee ID is required" },
    firstName: { required: true, message: "First Name is required" },
    lastName: { required: true, message: "Last Name is required" },
    dob: { required: true, message: "Date of Birth is required" },
    genders: { required: true, message: "Gender is required" },
    mobilenumber: {
      required: true,
      message: "Mobile Number is required",
      maxLength: 10,
      minLength: 10,
    },
    employeename: { required: true, message: "Employee Name is required" },
    doj: { required: true, message: "Date of Joining is required" },
    nationality: { required: true, message: "Nationality is required" },
    birthstate: { required: true, message: "Birth State is required" },
    birthdistrict: { required: true, message: "Birth District is required" },
    birthplace: { required: true, message: "Birth Place is required" },
    prefix: { required: true, message: "Prefix is required" },
    bankName: { required: true, message: "Bank Name is required" },
    ifsc: { required: true, message: "IFSC Code is required" },
    bank_acct_no: { required: true, message: "Bank Acc No is required" },
    branch_name: { required: true, message: "Branch is required" }
  };

  /**
   * Field Mapping: UI Keys -> API Columns
   * Ensures state variables are translated into the naming convention expected by the SQL database.
   */
  const uiToApiFieldMap = {
    prefix: "prefix",
    firstName: "first_name",
    middlename: "middle_name",
    lastName: "last_name",
    genders: "gender",
    dob: "dob",
    age: "age",
    personalemail: "personal_email",
    alternative_email: "alternative_email_id",
    email: "email",
    mobilenumber: "mobile_no",
    emergencyPhone: "emergency_contact_no",
    hometown: "hometown",
    nationality: "nationality",
    mothertongue: "mother_tongue",
    religion: "religion",
    category: "caste_category",
    birthplace: "birth_place",
    birthdistrict: "birth_district",
    birthstate: "birth_state",
    country: "country",
    aadhaarnumber: "aadhaar_no",
    pannumber: "pan_card_no",
    fathername: "father_name",
    mothername: "mother_name",
    maritalStatus: "marital_status",
    spouse_name: "spouse_name",
    isphysicallychanlleged: "is_physically_challenged",
    percentageofdisabilty: "percentage_of_disability",
    natureofdisability: "nature_of_disability",
    identification_marks: "identification_marks",
    identification_marks_2: "identification_marks_2",
    bankName: "bank_name",
    bank_acct_no: "bank_acct_no",
    ifsc: "ifsc_code",
    branch_name: "branch_name",
    employeename: "employee_name",
    employeetype: "employee_type",
    department: "department",
    designation: "designation",
    section: "section",
    routeto: "route_to",
    grade: "grade",
    emp_group: "emp_group",
    payinfo: "pay_info",
    basicpay: "basic_pay",
    nonpracticepay: "non_practice_pay",
    name_of_pay_band: "name_of_pay_band",
    doj: "date_of_joining",
    doc: "date_of_confirmation",
    dor: "date_of_retirement",
    roomno: "office_room_no",
    office_extension_no: "office_extension_no",
    isactive: "is_active",
    employee_status: "employee_status",
    effective_date: "effective_date",
  };

  const apiToUiFieldMap = Object.entries(uiToApiFieldMap).reduce(
    (acc, [key, value]) => {
      acc[value] = key;
      return acc;
    },
    {}
  );

  useEffect(() => {
    if (serverModifiedData && serverModifiedData.length > 0) {
      const backendHighlights = {};
      serverModifiedData.forEach((rec) => {
        const uiName = apiToUiFieldMap[rec.modified_field];
        if (uiName) backendHighlights[uiName] = true;
        else backendHighlights[rec.modified_field] = true;
      });
      setBackendModifiedFields(backendHighlights);
    } else {
      setBackendModifiedFields({});
    }
  }, [serverModifiedData]);

  useEffect(() => {
    if (formData && Object.keys(formData).length > 0) {
      setForm((prev) => ({ ...prev, ...formData }));
    }
  }, [formData]);

  const showToast = async (title, text = "", icon = "success") => {
    return Swal.fire({
      title,
      text,
      icon,
      position: "center",
      showConfirmButton: true,
      confirmButtonText: "OK",
      timer: 1000,
      timerProgressBar: true,
      allowOutsideClick: false,
    });
  };

  /* --- Lifecycle: Initialization --- */
  useEffect(() => {
    const loadAllMasters = async () => {
      try {
        const langs = await fetchMaster("LanguageMaster");
        const langOptions = (langs || [])
          .filter((r) => r.isactive == 1 || r.isactive === "1")
          .map((r) => ({ label: r.langname, value: r.langname }));

        setApiSectionData((prev) => ({ ...prev, languages: langOptions }));

        await Promise.all([
          fetchCountries(),
          fetchSimpleMaster("ComboValueMaster", "prefix", "Suffix"),
          fetchSimpleMaster("ComboValueMaster", "genders", "Gender"),
          fetchSimpleMaster("ComboValueMaster", "maritalStatus", "MaritalStatus"),
          fetchSimpleMaster("ComboValueMaster", "employeeType", "EmployeeType"),
          fetchSimpleMaster("ComboValueMaster", "employee_status", "EmployeeStatus"),
          fetchSimpleMaster("ComboValueMaster", "nationality", "Nationality"),
          fetchSimpleMaster("ComboValueMaster", "natureofdisability", "PhysicallyChallenged"),
          fetchSimpleMaster("DesignationMaster", "designation", null, "designationname"),
          fetchSimpleMaster("DepartmentMaster", "department", null, "departmentname"),
          fetchSimpleMaster("Religion", "religion", null, "name"),
          fetchSimpleMaster("CasteCategory", "category", null, "name"),
          fetchSimpleMaster("BankMaster", "bankName", null, "bankname"),
        ]);
      } catch (e) {
      }
    };
    loadAllMasters();

    const cookieEmpId = Cookies.get("EmpId");
    if (cookieEmpId) {
      loadEmployeeData(cookieEmpId);
    } else {
      const fallbackId = Cookies.get("employeeid") || Cookies.get("empid");
      if (fallbackId) loadEmployeeData(fallbackId);
    }
  }, []);

  const fetchSimpleMaster = async (
    endpoint,
    stateKey,
    comboName = null,
    labelKey = "combovalue"
  ) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", session_id };
      if (comboName) payload.comboname = comboName;
      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      const respJson = await response.json();
      const decrypted = await decryptData(respJson.Data);
      if (decrypted.Status === 200 && Array.isArray(decrypted.Data)) {
        const options = decrypted.Data.map((rec) => ({
          label: rec[labelKey] || rec.combovalue,
          value: rec[labelKey] || rec.combovalue,
        }));
        setApiSectionData((prev) => ({ ...prev, [stateKey]: options }));
      }
    } catch (err) {
    }
  };

  /**
   * Logic: Check Task Status
   * Determines if a workflow task is already active for this employee.
   * This prevents overlapping modification requests.
   */
  const checkTaskStatus = async (employeeId) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeId?.split("-")[0]?.trim();
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        employeeid: pureId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/Taskstatuscheck_sad`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const respJson = await response.json();
      let decrypted = await decryptData(respJson.Data);
      if (typeof decrypted === "string") {
        try {
          decrypted = JSON.parse(decrypted);
        } catch (e) {}
      }

      if (
        decrypted?.Status === 200 &&
        Array.isArray(decrypted?.Data) &&
        decrypted.Data.length > 0
      ) {
        return {
          taskId: decrypted.Data[0].task_id,
          message: decrypted.Data[0].message,
        };
      }
      return null;
    } catch (err) {
      return null;
    }
  };

  /**
   * Logic: Discard Draft
   * If a user chooses to "Create New", this function calls the cleanup API 
   * to delete the existing draft task from the workflow engine.
   */
  const deleteExistingDraft = async (taskIdToDel) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      const payload = {
        P_id: session_id,
        process_id: 2,
        task_id: taskIdToDel,
        token: "HRFGVJISOVp1fncC",
      };
      const encrypted = await encryptPayloadForGo(payload);

      const response = await fetch(
        `${HostName}/nocstatusdelete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encrypted }),
        }
      );

      const respJson = await response.json();
      let actualResp = respJson;
      if (respJson.Data) {
        try {
          let decrypted = await decryptData(respJson.Data);
          if (typeof decrypted === "string") actualResp = JSON.parse(decrypted);
          else actualResp = decrypted;
        } catch (decErr) {}
      }

      const isSuccess =
        (actualResp && (actualResp.Status == 200 || actualResp.status == 200)) ||
        (actualResp &&
          typeof actualResp.Message === "string" &&
          actualResp.Message.toLowerCase().includes("success")) ||
        (actualResp &&
          typeof actualResp.message === "string" &&
          actualResp.message.toLowerCase().includes("success"));

      if (isSuccess) return true;

      const errorMsg = actualResp?.Message || actualResp?.message || "Failed to delete task";
      throw new Error(errorMsg);
    } catch (err) {
      throw err;
    }
  };

  /**
   * Logic: Remote Audit Fetch
   * Retrieves specific field rejections associated with a Task ID.
   */
  const fetchModifiedFields = async (taskId) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: taskId,
        process_id: 2,
      };

      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(
        `${HostName}/sad_modifiedfields`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encrypted }),
        }
      );

      const respJson = await response.json();
      let decrypted = await decryptData(respJson.Data);
      if (typeof decrypted === "string") decrypted = JSON.parse(decrypted);

      if (decrypted.Status === 200 && Array.isArray(decrypted.Data)) {
        const backendHighlights = {};
        decrypted.Data.forEach((rec) => {
          const uiName = apiToUiFieldMap[rec.modified_field];
          if (uiName) backendHighlights[uiName] = true;
        });
        setBackendModifiedFields(backendHighlights);
      }
    } catch (err) {
    }
  };

  const fetchEmployeeDetails = async (
    endpoint,
    employeeid,
    extraParams = {}
  ) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");
    const pureId = employeeid?.split("-")[0]?.trim();
    const payload = {
      token: "HRFGVJISOVp1fncC",
      session_id,
      employeeid: pureId,
      ...extraParams,
    };

    const encrypted = await encryptPayloadForGo(payload);
    const response = await fetch(`${HostName}/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encrypted }),
    });
    const rawText = await response.text();
    let responseData = JSON.parse(rawText);
    let finalData = responseData.Data;
    if (typeof finalData === "string") {
      try {
        const decrypted = await decryptData(finalData);
        finalData =
          typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
      } catch (e) {}
    }
    return finalData || responseData || {};
  };

  /**
   * Logic: Multi-Endpoint Orchestrator
   * Combines data from Personal, Family, Bank, and Appointment APIs into a unified 
   * flat structure for the form state.
   */
  const loadFormData = async (
    personalData,
    appointmentData,
    selectedEmployeeId
  ) => {
    let p = {}, f = {}, b = {}, empInfo = {}, empDetails = {};
    if (personalData?.personal_details) {
      p = personalData.personal_details || {};
      f = personalData.family_details || {};
      b = personalData.bank_details || {};
    } else {
      p = personalData || {}; f = personalData || {}; b = personalData || {};
    }
    if (appointmentData?.employment_information) {
      empInfo = appointmentData.employment_information || {};
      empDetails = appointmentData.employment_details || {};
    } else {
      empInfo = appointmentData || personalData || {};
      empDetails = appointmentData || personalData || {};
    }
    
    const getIsPhysicallyChallenged = (val) => {
      if (typeof val === "boolean") return val;
      if (val === 1 || val === "1") return true;
      if (typeof val === "string" && val.trim().toUpperCase() === "YES") return true;
      return false;
    };
    
    const getIsActive = (val) => {
      if (val === 1 || val === "1" || val === true) return "Yes";
      if (val === 0 || val === "0" || val === false) return "No";
      return val;
    };

    const mergedData = {
      employeeid: selectedEmployeeId || form.employeeid,
      prefix: p.prefix || "",
      firstName: p.first_name || "",
      middlename: p.middle_name || "",
      lastName: p.last_name || "",
      genders: p.gender || "",
      dob: formatToYYYYMMDD(p.dob),
      age: p.age || "",
      hometown: p.hometown || "",
      religion: p.religion || "",
      category: (p.caste_category || "").trim(),
      personalemail: p.personal_email || "",
      alternative_email: p.alternative_email_id || "",
      email: p.email || p.personal_email || "",
      mothertongue: p.mother_tongue || "",
      nationality: p.nationality || "",
      isphysicallychanlleged: getIsPhysicallyChallenged(p.is_physically_challenged),
      percentageofdisabilty: p.percentage_of_disability || "",
      natureofdisability: p.nature_of_disability || "",
      identification_marks: p.identification_marks || "",
      identification_marks_2: p.identification_marks_2 || "",
      aadhaarnumber: p.aadhaar_no || "",
      pannumber: p.pan_card_no || "",
      mobilenumber: p.mobile_no || "",
      emergencyPhone: p.emergency_contact_no || "",
      maritalStatus: p.marital_status || "",
      fathername: f.father_name || "",
      mothername: f.mother_name || "",
      spousename: f.spouse_name || "",
      birthplace: p.birth_place || "",
      birthdistrict: p.birth_district || "", 
      birthstate: p.birth_state || "", 
      country: p.country || "",
      bankName: b.bank_name || "",
      bank_acct_no: b.bank_acct_no || "",
      ifsc: b.ifsc_code || "",
      branch_name: b.branch_name || "",
      employeename: empInfo.employee_name || "",
      employeetype: (empInfo.employee_type || "").trim(),
      department: (empInfo.department || "").trim(),
      designation: (empInfo.designation || "").trim(),
      section: empInfo.section || "",
      routeto: empInfo.route_to || "",
      grade: empInfo.grade || "",
      emp_group: empInfo.employee_group || empInfo.emp_group || "",
      isactive: getIsActive(empInfo.is_active),
      employee_status: empInfo.employee_status || "",
      payinfo: empDetails.pay_info || "",
      basicpay: empDetails.basic_pay || "",
      nonpracticepay: empDetails.non_practice_pay || "",
      name_of_pay_band: empDetails.name_of_pay_band || "",
      doj: formatToYYYYMMDD(empDetails.date_of_joining),
      doc: formatToYYYYMMDD(empDetails.date_of_confirmation),
      dor: formatToYYYYMMDD(empDetails.date_of_retirement),
      roomno: empDetails.office_room_no || "",
      office_extension_no: empDetails.office_extension_no || "",
      effective_date: "",
    };

    setForm(mergedData);
    onFormDataChange(mergedData);
    setLocalInitialData(mergedData);
    if (onInitialDataLoad) onInitialDataLoad(mergedData);
    setValidationErrors({});
    if (onEmployeeSelect) onEmployeeSelect(mergedData.employeeid);
    if (mergedData.country) {
      await fetchStates(mergedData.country);
      if (mergedData.birthstate) {
        await fetchDistricts(mergedData.country, mergedData.birthstate);
      }
    } else if (mergedData.nationality === "Indian") {
      const loadedCountries = await fetchCountries();
      const india = loadedCountries.find((c) => c.label.toLowerCase() === "india");
      if (india) {
        const updatedForm = { ...mergedData, country: india.value };
        setForm(updatedForm);
        await fetchStates(india.value);
        if (mergedData.birthstate) {
          await fetchDistricts(india.value, mergedData.birthstate);
        }
      }
    }
  };

  /**
   * Main Action: Employee Data Initialization
   * Orchestrates the task status check, draft management UI, and data loading.
   */
  const loadEmployeeData = async (employeeId) => {
    if (!employeeId) return;

    setLoading(true);
    setBackendModifiedFields({});
    reportedDirtyFieldsRef.current.clear();
    setForm((prev) => ({ ...prev, employeeid: employeeId }));

    try {
      const taskStatusResult = await checkTaskStatus(employeeId);
      const existingTaskId = taskStatusResult?.taskId;
      const statusMessage = taskStatusResult?.message || "";

      let requestType = "New";

      if (existingTaskId) {
        const isSaveAndHold = statusMessage.toLowerCase().includes("save & hold") ||
                             statusMessage.toLowerCase().includes("save and hold");

        if (isSaveAndHold) {
          const result = await Swal.fire({
            title: "Existing Draft Found",
            text: "There is already a 'Save and Hold' task for this employee. Please choose an option.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Continue Existing Task",
            cancelButtonText: "Create New Task",
            confirmButtonColor: "#10b981",
            cancelButtonColor: "#ef4444",
            reverseButtons: true,
            allowOutsideClick: false,
          });

          if (result.isConfirmed) {
            requestType = "Continue";
            setFetchedTaskId(existingTaskId);
          } else if (result.dismiss === Swal.DismissReason.cancel) {
            try {
              await deleteExistingDraft(existingTaskId);
              requestType = "New";
              setFetchedTaskId(null);
            } catch (delError) {
              await showToast("Error", "Failed to clear existing draft. Please try again.", "error");
              setLoading(false);
              return;
            }
          } else {
            setLoading(false);
            return;
          }
        } else {
          await Swal.fire({
            title: "Ongoing Task Exists",
            text: statusMessage || "An ongoing task already exists for this employee. Please check status.",
            icon: "warning",
            confirmButtonText: "OK",
            confirmButtonColor: "#10b981",
            allowOutsideClick: false,
          });
          setLoading(false);
          return;
        }
      } else {
        setFetchedTaskId(null);
      }

      if (onRequestTypeChange) onRequestTypeChange(requestType);
      const personalDataRaw = await fetchEmployeeDetails("EmployeeBasicDetails_sad", employeeId, { Type: requestType });
      const appointmentDataRaw = await fetchEmployeeDetails("EmployeeAppointmentDetails", employeeId);

      let personalData = personalDataRaw?.Data || personalDataRaw;
      if (Array.isArray(personalData) && personalData.length > 0) personalData = personalData[0];

      let appointmentData = appointmentDataRaw?.Data || appointmentDataRaw;
      if (Array.isArray(appointmentData) && appointmentData.length > 0) appointmentData = appointmentData[0];
      
      if (requestType === "Continue") {
        const tId = personalData?.task_id || personalDataRaw?.task_id || existingTaskId;
        if (tId) {
          setFetchedTaskId(tId);
          if (setTaskId) setTaskId(tId);
          await fetchModifiedFields(tId);
        }
      }

      if (!personalData || Object.keys(personalData).length === 0) {
        await showToast("No Data Found", "Data could not be loaded.", "info");
      } else {
        await loadFormData(personalData, appointmentData, employeeId);
      }
    } catch (err) {
      await showToast("Error", "Failed to fetch employee details.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleFieldBlur = (fieldName) => {
    setTouchedFields((prev) => ({ ...prev, [fieldName]: true }));
    let errorMsg = null;
    const rules = validationRules[fieldName];
    if (rules && rules.required && !form[fieldName]) {
      errorMsg = rules.message;
    }
    if (fieldName === "spousename") {
      const spouseRequired = form.maritalStatus === "Married";
      if (spouseRequired && !form.spousename?.trim()) {
        errorMsg = "Spouse Name is required when married";
      }
    }
    setValidationErrors((prev) => ({ ...prev, [fieldName]: errorMsg }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let updatedValue = type === "checkbox" ? checked : value;
    const updatedForm = { ...form, [name]: updatedValue };
    setForm(updatedForm);
    onFormDataChange(updatedForm);
    if (name === "maritalStatus" && updatedValue !== "Married") {
      setForm((prev) => ({ ...prev, spousename: "" }));
      setValidationErrors((prev) => ({ ...prev, spousename: null }));
    }
    if (name === "isphysicallychanlleged" && !updatedValue) {
      setForm((prev) => ({
        ...prev,
        percentageofdisabilty: "",
        natureofdisability: "",
      }));
      setValidationErrors((prev) => ({
        ...prev,
        percentageofdisabilty: null,
        natureofdisability: null,
      }));
    }
  };

  const handleCheckboxChange = (name, checked) => {
    handleChange({
      target: { name, value: checked, type: "checkbox", checked: checked },
    });
  };

  /**
   * Final Action: PERSISTENCE (Save as Draft)
   * 1. Performs exhaustive UI validation.
   * 2. Calculates specifically which fields were modified for the Audit Log.
   * 3. Constructs the secure payload and encrypts it.
   * 4. Updates the Task ID if the backend generates a new one.
   */
  const handleSave = async () => {
    const errors = {};
    const newTouchedFields = {};
    Object.keys(validationRules).forEach((field) => {
      if (validationRules[field].required && !form[field]) {
        errors[field] = validationRules[field].message;
        newTouchedFields[field] = true;
      }
    });
    if (form.maritalStatus === "Married" && !form.spousename?.trim()) {
      errors.spousename = "Spouse Name is required when married";
      newTouchedFields.spousename = true;
    }
    if (form.isphysicallychanlleged) {
      if (!form.percentageofdisabilty) {
        errors.percentageofdisabilty = "Percentage is required";
        newTouchedFields.percentageofdisabilty = true;
      }
      if (!form.natureofdisability) {
        errors.natureofdisability = "Nature of disability is required";
        newTouchedFields.natureofdisability = true;
      }
    }
    if (displayModifiedFields["employee_status"] && !form.effective_date) {
      errors.effective_date = "Effective date is required when employee status is modified";
      newTouchedFields.effective_date = true;
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setTouchedFields((prev) => ({ ...prev, ...newTouchedFields }));

      await Swal.fire({
        title: "Validation Error",
        text: "Please fill in all required fields marked with *",
        icon: "error",
        confirmButtonColor: color || "#10b981",
      });
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        setTimeout(() => {
          const elements = document.getElementsByName(firstErrorField);
          if (elements.length > 0) {
            elements[0].scrollIntoView({ behavior: "smooth", block: "center" });
            if (elements[0].tagName === "INPUT" && !elements[0].disabled) {
               elements[0].focus({ preventScroll: true });
            }
          }
        }, 300);
      }
      return;
    }

    setLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const modifiedApiFieldNames = Object.keys(displayModifiedFields)
        .filter((key) => displayModifiedFields[key])
        .map((uiKey) => uiToApiFieldMap[uiKey] || uiKey)
        .filter(Boolean);
      if (form.branch_name?.trim() && !modifiedApiFieldNames.includes("branch_name")) modifiedApiFieldNames.push("branch_name");
      if (form.bank_acct_no?.trim() && !modifiedApiFieldNames.includes("bank_acct_no")) modifiedApiFieldNames.push("bank_acct_no");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        action_type: "saveasdraft",
        process_id: 2,
        employee_id: form.employeeid.split("-")[0].trim(),
        employee_name: form.employeename,
        assign_to: "",
        initiated_by: "admin",
        module_name: "PERSONAL_DETAILS",
        modified_fields: modifiedApiFieldNames,
        prefix: form.prefix,
        first_name: form.firstName,
        middle_name: form.middlename,
        last_name: form.lastName,
        gender: form.genders,
        dob: formatToDDMMYYYY(form.dob),
        age: parseInt(form.age) || 0,
        personal_email: form.personalemail,
        alternative_email_id: form.alternative_email,
        email: form.email,
        mobile_no: form.mobilenumber,
        emergency_contact_no: form.emergencyPhone,
        hometown: form.hometown,
        nationality: form.nationality,
        mother_tongue: form.mothertongue,
        religion: form.religion,
        caste_category: form.category,
        birth_place: form.birthplace,
        birth_district: form.birthdistrict,
        birth_state: form.birthstate,
        country: form.country,
        aadhaar_no: form.aadhaarnumber,
        pan_card_no: form.pannumber,
        father_name: form.fathername,
        mother_name: form.mothername,
        marital_status: form.maritalStatus,
        spouse_name: form.spousename,
        is_physically_challenged: form.isphysicallychanlleged ? 1 : 0,
        percentage_of_disability: parseFloat(form.percentageofdisabilty) || 0,
        nature_of_disability: form.natureofdisability,
        identification_marks: form.identification_marks,
        identification_marks_2: form.identification_marks_2,
        bank_name: form.bankName,
        bank_acct_no: form.bank_acct_no,
        ifsc_code: form.ifsc,
        branch_name: form.branch_name,
        employee_type: form.employeetype,
        department: form.department,
        designation: form.designation,
        section: form.section,
        route_to: form.routeto,
        grade: form.grade,
        emp_group: form.emp_group,
        pay_info: form.payinfo,
        basic_pay: parseFloat(form.basicpay) || 0,
        non_practice_pay: parseFloat(form.nonpracticepay) || 0,
        name_of_pay_band: form.name_of_pay_band,
        date_of_joining: formatToDDMMYYYY(form.doj),
        date_of_confirmation: formatToDDMMYYYY(form.doc),
        date_of_retirement: formatToDDMMYYYY(form.dor),
        office_room_no: form.roomno,
        office_extension_no: form.office_extension_no,
        is_active: form.isactive === "Yes" ? 1 : 0,
        employee_status: form.employee_status,
        effective_date: formatToDDMMYYYY(form.effective_date),
        task_status_id: 6,
      };
      
      if (fetchedTaskId) payload.task_id = fetchedTaskId;

      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/SadBasicDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const respJson = await response.json();

      if (response.ok) {
        setIsSaved(true);
        await showToast("Saved Successfully!", "Data saved successfully", "success");
        setTimeout(() => setIsSaved(false), 1000);

        let decryptedData;
        try {
          decryptedData = await decryptData(respJson.Data);
          if (typeof decryptedData === "string") decryptedData = JSON.parse(decryptedData);
        } catch (error) {
          decryptedData = respJson;
        }

        const newTaskId = decryptedData?.Data?.task_id || decryptedData?.task_id;
        if (newTaskId && setTaskId) {
          setTaskId(newTaskId);
          setFetchedTaskId(newTaskId);
        }

        setLocalInitialData({ ...form });
        if (onInitialDataLoad) onInitialDataLoad({ ...form });
        if (onSectionSaveSuccess) onSectionSaveSuccess();
      } else {
        throw new Error(respJson.Message || "Failed to save");
      }
    } catch (err) {
      await showToast("Error", err.message || "An unexpected error occurred", "error");
    } finally {
      setLoading(false);
    }
  };
  
  const ValidationMessage = ({ error, touched }) => {
    if (!error || !touched) return null;
    return (
      <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>
        {error}
      </Typography>
    );
  };

  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  const SectionHeader = ({ icon: Icon, title, subtitle }) => (
    <Box sx={{ mb: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2.5, mb: 2 }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 3,
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon sx={{ color: "#fff" }} />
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
      <Box sx={{ height: 3, borderRadius: 2, background: color, opacity: 0.3 }} />
    </Box>
  );

  const gridItemProps = { xs: 12, sm: 6, md: 3 };

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ minHeight: "100vh", background: "white", py: 1, px: 1 }}>
      <Container maxWidth={false} sx={{ maxWidth: "1700px", px: 1 }}>
        {loading && (
          <Box sx={{ textAlign: "center", py: 1 }}>
            <FancyCircularLoader />
          </Box>
        )}

        <AnimatedSlide direction="up" in={true} timeout={1200}>
          
          {/* SECTION 1: Basic Information */}
          <DependentSectionCard color={color} height="auto">
            <SectionHeader
              icon={PersonOutlineOutlined}
              title="Basic Information"
              subtitle="Personal details and identification"
            />
            <div style={gridRowStyle}>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Employee ID<RequiredAsterisk /></>}
                  name="employeeid"
                  value={form.employeeid}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.prefix || []}
                  value={form.prefix ? { label: form.prefix, value: form.prefix } : null}
                  onChange={(s) => handleChange({ target: { name: "prefix", value: s?.value }})}
                  label={<>Prefix<RequiredAsterisk /></>}
                  name="prefix"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.prefix} touched={touchedFields.prefix} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>First Name<RequiredAsterisk /></>}
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  onBlur={() => handleFieldBlur("firstName")}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                <ValidationMessage error={validationErrors.firstName} touched={touchedFields.firstName} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Middle Name"
                  name="middlename"
                  value={form.middlename}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Last Name<RequiredAsterisk /></>}
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  onBlur={() => handleFieldBlur("lastName")}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                <ValidationMessage error={validationErrors.lastName} touched={touchedFields.lastName} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.genders || []}
                  value={form.genders ? { label: form.genders, value: form.genders } : null}
                  onChange={(s) => handleChange({ target: { name: "genders", value: s?.value }})}
                  label={<>Gender<RequiredAsterisk /></>}
                  name="genders"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.genders} touched={touchedFields.genders} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDatePicker
                  Component={DatePickerField}
                  label={<>Date of Birth<RequiredAsterisk /></>}
                  name="dob"
                  value={form.dob}
                  onChange={handleChange}
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.dob} touched={touchedFields.dob} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Age"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Father's Name"
                  name="fathername"
                  value={form.fathername}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Mother's Name"
                  name="mothername"
                  value={form.mothername}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.nationality || []}
                  value={form.nationality ? { label: form.nationality, value: form.nationality } : null}
                  onChange={handleNationalityChange}
                  label={<>Nationality<RequiredAsterisk /></>}
                  name="nationality"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.nationality} touched={touchedFields.nationality} />
              </Grid>

              {isForeign && (
                <Grid item {...gridItemProps}>
                  <TrackedDropdown
                    Component={Dropdown}
                    options={apiSectionData.country || []}
                    value={form.country ? {
                            label: apiSectionData.country.find((c) => c.value === form.country)?.label || form.country,
                            value: form.country,
                          } : null}
                    onChange={handleCountryChange}
                    label={<>Country of Residency<RequiredAsterisk /></>}
                    name="country"
                    modifiedFields={displayModifiedFields}
                    fullWidth
                  />
                </Grid>
              )}

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.birthState || []}
                  value={form.birthstate ? {
                          label: apiSectionData.birthState.find((s) => s.value === form.birthstate)?.label || form.birthstate,
                          value: form.birthstate,
                        } : null}
                  onChange={handleStateChange}
                  label={<>Birth State<RequiredAsterisk /></>}
                  name="birthstate"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.birthstate} touched={touchedFields.birthstate} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.birthDistrict || []}
                  value={form.birthdistrict ? {
                          label: apiSectionData.birthDistrict.find((d) => d.value === form.birthdistrict)?.label || form.birthdistrict,
                          value: form.birthdistrict,
                        } : null}
                  onChange={handleDistrictChange}
                  label={<>Birth District<RequiredAsterisk /></>}
                  name="birthdistrict"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.birthdistrict} touched={touchedFields.birthdistrict} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Birth Place (City/Town)<RequiredAsterisk /></>}
                  name="birthplace"
                  value={form.birthplace}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                <ValidationMessage error={validationErrors.birthplace} touched={touchedFields.birthplace} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Hometown"
                  name="hometown"
                  value={form.hometown}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.religion || []}
                  value={form.religion ? { label: form.religion, value: form.religion } : null}
                  onChange={(s) => handleChange({ target: { name: "religion", value: s?.value }})}
                  label={<>Religion<RequiredAsterisk /></>}
                  name="religion"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.languages || []}
                  value={form.mothertongue ? { label: form.mothertongue, value: form.mothertongue } : null}
                  onChange={(s) => handleChange({ target: { name: "mothertongue", value: s?.value }})}
                  label={<>Mother Tongue<RequiredAsterisk /></>}
                  name="mothertongue"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                <ValidationMessage error={validationErrors.mothertongue} touched={touchedFields.mothertongue} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.category || []}
                  value={form.category ? { label: form.category, value: form.category } : null}
                  onChange={(s) => handleChange({ target: { name: "category", value: s?.value }})}
                  label="Category"
                  name="category"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Mobile Number<RequiredAsterisk /></>}
                  name="mobilenumber"
                  value={form.mobilenumber}
                  onChange={handleChange}
                  fullWidth
                  inputProps={{ maxLength: 10 }}
                  modifiedFields={displayModifiedFields}
                />
                <ValidationMessage error={validationErrors.mobilenumber} touched={touchedFields.mobilenumber} />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Emergency Phone"
                  name="emergencyPhone"
                  value={form.emergencyPhone}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Personal Email"
                  name="personalemail"
                  value={form.personalemail}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Alternative Email ID"
                  name="alternative_email"
                  value={form.alternative_email}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.maritalStatus || []}
                  value={form.maritalStatus ? { label: form.maritalStatus, value: form.maritalStatus } : null}
                  onChange={(s) => handleChange({ target: { name: "maritalStatus", value: s?.value }})}
                  label="Marital Status"
                  name="maritalStatus"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
              </Grid>
              {form.maritalStatus === "Married" && (
                <Grid item {...gridItemProps}>
                  <TrackedTextField
                    label={<>Spouse Name<RequiredAsterisk /></>}
                    name="spousename"
                    value={form.spousename}
                    onChange={handleChange}
                    onBlur={() => handleFieldBlur("spousename")}
                    fullWidth
                    modifiedFields={displayModifiedFields}
                  />
                  <ValidationMessage error={validationErrors.spousename} touched={touchedFields.spousename} />
                </Grid>
              )}

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Office Room No"
                  name="roomno"
                  value={form.roomno}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Aadhaar Number<RequiredAsterisk /></>}
                  name="aadhaarnumber"
                  value={form.aadhaarnumber}
                  onChange={handleChange}
                  fullWidth
                  inputProps={{ maxLength: 12 }}
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="PAN Number"
                  name="pannumber"
                  value={form.pannumber}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Extension No"
                  name="office_extension_no"
                  value={form.office_extension_no}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Identification Marks"
                  name="identification_marks"
                  value={form.identification_marks}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Identification Marks 2"
                  name="identification_marks_2"
                  value={form.identification_marks_2}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedCheckbox
                  label="Is Physically Challenged"
                  name="isphysicallychanlleged"
                  checked={form.isphysicallychanlleged}
                  onChange={(val) => handleCheckboxChange("isphysicallychanlleged", val)}
                  modifiedFields={displayModifiedFields}
                />
              </Grid>

              {form.isphysicallychanlleged && (
                <>
                  <Grid item {...gridItemProps}>
                    <TrackedDropdown
                      Component={Dropdown}
                      options={apiSectionData.natureofdisability || []}
                      value={form.natureofdisability ? { label: form.natureofdisability, value: form.natureofdisability } : null}
                      onChange={(s) => handleChange({ target: { name: "natureofdisability", value: s?.value }})}
                      label={<>Nature of Disability<RequiredAsterisk /></>}
                      name="natureofdisability"
                      modifiedFields={displayModifiedFields}
                      fullWidth
                    />
                    <ValidationMessage error={validationErrors.natureofdisability} touched={touchedFields.natureofdisability} />
                  </Grid>

                  <Grid item {...gridItemProps}>
                    <TrackedDropdown
                      Component={Dropdown}
                      options={percentageOptions}
                      value={form.percentageofdisabilty ? 
                            percentageOptions.find((p) => p.value === String(form.percentageofdisabilty)) || 
                            { label: form.percentageofdisabilty + "%", value: form.percentageofdisabilty } : null}
                      onChange={(s) => handleChange({ target: { name: "percentageofdisabilty", value: s?.value }})}
                      label={<>Percentage (%)<RequiredAsterisk /></>}
                      name="percentageofdisabilty"
                      modifiedFields={displayModifiedFields}
                      fullWidth
                    />
                    <ValidationMessage error={validationErrors.percentageofdisabilty} touched={touchedFields.percentageofdisabilty} />
                  </Grid>
                </>
              )}
            </div>
          </DependentSectionCard>
        </AnimatedSlide>

        {/* SECTION 2: Bank Details */}
        <AnimatedSlide direction="up" in={true} timeout={1400}>
          <DependentSectionCard color={color}>
            <SectionHeader
              icon={CreditCard}
              title="Bank Details"
              subtitle="Account information for salary"
            />
            <div style={gridRowStyle}>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.bankName || []}
                  value={form.bankName ? { label: form.bankName, value: form.bankName } : null}
                  onChange={(s) => handleChange({ target: { name: "bankName", value: s?.value }})}
                  label={<>Bank Name<RequiredAsterisk /></>}
                  name="bankName"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                />
                 <ValidationMessage error={validationErrors.bankName} touched={touchedFields.bankName} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Account Number<RequiredAsterisk /></>}
                  name="bank_acct_no"
                  value={form.bank_acct_no}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                  <ValidationMessage error={validationErrors.bank_acct_no} touched={touchedFields.bank_acct_no} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>IFSC Code<RequiredAsterisk /></>}
                  name="ifsc"
                  value={form.ifsc}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                  <ValidationMessage error={validationErrors.ifsc} touched={touchedFields.ifsc} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Branch<RequiredAsterisk /></>}
                  name="branch_name"
                  value={form.branch_name}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={displayModifiedFields}
                />
                  <ValidationMessage error={validationErrors.branch_name} touched={touchedFields.branch_name} />
              </Grid>
            </div>
          </DependentSectionCard>
        </AnimatedSlide>

        {/* SECTION 3: Appointment Details (Read-Only) */}
        <AnimatedSlide direction="up" in={true} timeout={1600}>
          <DependentSectionCard color={color}>
            <SectionHeader
              icon={WorkOutlined}
              title="Appointment Details"
              subtitle="Employment information (Managed by HR)"
            />
            <div style={gridRowStyle}>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label={<>Employee Name<RequiredAsterisk /></>}
                  name="employeename"
                  value={form.employeename}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
                <ValidationMessage error={validationErrors.employeename} touched={touchedFields.employeename} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.employeeType || []}
                  value={form.employeetype ? { label: form.employeetype, value: form.employeetype } : null}
                  onChange={(s) => handleChange({ target: { name: "employeetype", value: s?.value }})}
                  label="Employee Type"
                  name="employeetype"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.department || []}
                  value={form.department ? { label: form.department, value: form.department } : null}
                  onChange={(s) => handleChange({ target: { name: "department", value: s?.value }})}
                  label="Department"
                  name="department"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.designation || []}
                  value={form.designation ? { label: form.designation, value: form.designation } : null}
                  onChange={(s) => handleChange({ target: { name: "designation", value: s?.value }})}
                  label="Designation"
                  name="designation"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Section"
                  name="section"
                  value={form.section}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Route To"
                  name="routeto"
                  value={form.routeto}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Grade"
                  name="grade"
                  value={form.grade}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Employee Group"
                  name="emp_group"
                  value={form.emp_group}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Pay Info"
                  name="payinfo"
                  value={form.payinfo}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Basic Pay"
                  name="basicpay"
                  value={form.basicpay}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Non Practice Pay"
                  name="nonpracticepay"
                  value={form.nonpracticepay}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedTextField
                  label="Name of Pay Band"
                  name="name_of_pay_band"
                  value={form.name_of_pay_band}
                  onChange={handleChange}
                  fullWidth
                  disabled={true}
                  modifiedFields={displayModifiedFields}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDatePicker
                  Component={DatePickerField}
                  label={<>Date of Joining<RequiredAsterisk /></>}
                  name="doj"
                  value={form.doj}
                  onChange={handleChange}
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
                <ValidationMessage error={validationErrors.doj} touched={touchedFields.doj} />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDatePicker
                  Component={DatePickerField}
                  label="Date of Confirmation"
                  name="doc"
                  value={form.doc}
                  onChange={handleChange}
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
              <Grid item {...gridItemProps}>
                <TrackedDatePicker
                  Component={DatePickerField}
                  label="Date of Retirement"
                  name="dor"
                  value={form.dor}
                  onChange={handleChange}
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={activeOptions}
                  value={form.isactive ? { label: form.isactive, value: form.isactive } : null}
                  onChange={(s) => handleChange({ target: { name: "isactive", value: s?.value }})}
                  label="Is Active"
                  name="isactive"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>

              <Grid item {...gridItemProps}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.employee_status || []}
                  value={form.employee_status ? { label: form.employee_status, value: form.employee_status } : null}
                  onChange={(s) => handleChange({ target: { name: "employee_status", value: s?.value }})}
                  label="Employee Status"
                  name="employee_status"
                  modifiedFields={displayModifiedFields}
                  fullWidth
                  disabled={true}
                  sx={getDisabledStyle(true)}
                />
              </Grid>
            </div>

            {/* Footer Actions */}
            <Box sx={{ mt: 4, display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <CancelButton
                onClick={() => setEditingIndex(null)}
                color={color}
                fullWidth={false}
              />
              <SaveButton
                onClick={handleSave}
                color={color}
                fullWidth={false}
                isEditing={editingIndex !== null}
              />
            </Box>

            {/* Success Feedback */}
            {isSaved && (
              <Fade in={isSaved} timeout={500}>
                <Box
                  sx={{
                    mt: 3, p: 2.5, borderRadius: 3,
                    background: alpha("#10b981", 0.1),
                    border: `2px solid ${alpha("#10b981", 0.3)}`,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5,
                  }}
                >
                  <CheckCircle sx={{ color: "#10b981" }} />
                  <Typography fontWeight={700} sx={{ color: "#059669", fontSize: "1.05rem", textAlign: "center" }}>
                    All changes have been saved successfully!
                  </Typography>
                </Box>
              </Fade>
            )}
          </DependentSectionCard>
        </AnimatedSlide>
      </Container>
    </Box>
  );
};

export default PersonalDetails;