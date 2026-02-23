

/**
 * @fileoverview StaffAdditionalDetails Component
 * @module StaffAdditionalDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * MASTER ORCHESTRATOR: STAFF ADDITIONAL DETAILS (SAD) WORKFLOW
 * -------------------------------------------------------------------------
 * This component acts as the central "brain" for the employee profile update process. 
 * It manages a complex multi-tab environment where users can update various 
 * facets of their professional and personal life.
 * 
 * Primary Responsibilities:
 * 1. State Orchestration: 
 *    Maintains the primary Task ID, selected Employee ID, and a consolidated 
 *    snapshot of all form data across 9+ distinct sections.
 * 
 * 2. Workflow Validation: 
 *    Implements a strict "Save First" policy. Users cannot navigate away 
 *    from a section if it contains unsaved local changes, ensuring data 
 *    integrity before moving to the next logical step.
 * 
 * 3. Centralized Modification Tracking: 
 *    Aggregates "dirty" field reports from all sub-components. This allows 
 *    the system to know exactly what has changed globally, which is 
 *    essential for the final audit review.
 * 
 * 4. Responsive Navigation: 
 *    Wraps sub-components in a standard UI shell that provides a 
 *    consistent look and feel across desktop and mobile devices.
 * 
 * @author Rakshana
 * @version 1.1.0
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Paper,
  Fade,
  Container,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import Swal from "sweetalert2";
import Cookies from "js-cookie";
import {
  User,
  GraduationCap,
  Briefcase,
  Users,
  UserPlus,
  Award,
  MapPin,
  Languages,
  FileText,
  Star,
} from "lucide-react";
import PersonalDetails from "src/views/Menus/HR-002/HR-EPC-003.js";
import EducationalDetails from "src/views/Menus/HR-002/HR-EPC-008.js";
import ExperienceDetails from "src/views/Menus/HR-002/HR-EPC-007.js";
import Dependents from "src/views/Menus/HR-002/HR-EPC-010.js";
import NonDependentsDetails from "src/views/Menus/HR-002/HR-EPC-004.js";
import NomineeDetails from "src/views/Menus/HR-002/HR-EPC-005.js";
import AddressDetails from "src/views/Menus/HR-002/HR-EPC-005.js";
import LanguageDetails from "src/views/Menus/HR-002/HR-EPC-006.js";
import DocumentsDetails from "src/views/Menus/HR-002/HR-EPC-006.js";
import IconNavigationSection from "src/components/ui/IconNavigationSection";
import ReviewAndSubmit from "./HR-EPC-002";
import { HostName } from "src/assets/host/Host";

import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

/**
 * Custom Hook: useResponsive
 * Provides standardized breakpoints for the SAD layout.
 * Used to adjust icon spacing and container widths dynamically.
 */
const useResponsive = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  return { isMobile, isTablet, isDesktop };
};

/* ==============================================================================
 * MAIN COMPONENT: StaffAdditionalDetails
 * ============================================================================== */
const StaffAdditionalDetails = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [allFormData, setAllFormData] = useState({});
  const [backendHighlightsByModule, setBackendHighlightsByModule] = useState({});
  const [persistentHighlights, setPersistentHighlights] = useState({});
  const [unsavedFieldsByTab, setUnsavedFieldsByTab] = useState({});
  const [initialDataByTab, setInitialDataByTab] = useState({});

  /**
   * State: sectionStates
   * Why this exists: Each sub-form (Education, Experience, etc.) has its own
   * UI toggle state (form vs table) and its own internal list. This object 
   * caches that state so that if a user switches tabs and returns, the 
   * component remembers if they were mid-edit.
   */
  const [sectionStates, setSectionStates] = useState({
    personal: { showForm: false, editingIndex: null, formData: {} },
    education: { showForm: false, editingIndex: null, formData: {}, educationList: [] },
    experience: { showForm: false, editingIndex: null, formData: {}, experienceList: [] },
    dependents: { showForm: false, editingIndex: null, formData: {}, dependentsList: [] },
    nondependents: { showForm: false, editingIndex: null, formData: {}, nonDependentsList: [] },
    nominee: { showForm: false, editingIndex: null, editingScheme: null, formData: {}, nomineeList: { gratuity: [], nps: [], gtis: [], gpf: [] } },
    address: { showForm: false, editingIndex: null, formData: {}, addressList: [] },
    language: { showForm: false, editingIndex: null, formData: {}, languageList: [] },
    documents: { showForm: false, editingIndex: null, formData: {}, documentsList: [] },
    review: { showForm: false, editingIndex: null, formData: {}, reviewDetails: [] },
  });

  const { isMobile, isTablet } = useResponsive();

  /**
   * Configuration: sections
   * Defines the metadata for the navigation bar, including the mapping 
   * between the UI label and the backend module name.
   */
  const sections = [
    { id: "personaldetails", label: "Personal Details", icon: <User size={22} />, color: "#1976d2", category: "personalDetails", sectionKey: "personal", moduleName: "PERSONAL_DETAILS" },
    { id: "educationdetails", label: "Education", icon: <GraduationCap size={22} />, color: "#ed6c02", category: "educationDetails", sectionKey: "education", moduleName: "EDUCATION_DETAILS" },
    { id: "experiencedetails", label: "Experience", icon: <Briefcase size={22} />, color: "#d32f2f", category: "experienceDetails", sectionKey: "experience", moduleName: "EXPERIENCE_DETAILS" },
    { id: "dependentdetails", label: "Dependents", icon: <Users size={22} />, color: "#0288d1", category: "dependentDetails", sectionKey: "dependents", moduleName: "DEPENDENT_DETAILS" },
    { id: "nondependentdetails", label: "Non-Dependents", icon: <UserPlus size={22} />, color: "#0097a7", category: "nonDependentDetails", sectionKey: "nondependents", moduleName: "NON_DEPENDENT_DETAILS" },
    { id: "nomineedetails", label: "Nominee", icon: <Award size={22} />, color: "#7b1fa2", category: "nomineeDetails", sectionKey: "nominee", moduleName: "NOMINEE_DETAILS" },
    { id: "addressdetails", label: "Address", icon: <MapPin size={22} />, color: "#f57c00", category: "addressDetails", sectionKey: "address", moduleName: "ADDRESS_DETAILS" },
    { id: "language", label: "Languages", icon: <Languages size={22} />, color: "#388e3c", category: "languageDetails", sectionKey: "language", moduleName: "LANGUAGE_DETAILS" },
    { id: "documents", label: "Documents", icon: <FileText size={22} />, color: "#5d4037", category: "documentsDetails", sectionKey: "documents", moduleName: "DOCUMENT_DETAILS" },
    { id: "review", label: "Review & Submit", icon: <Star size={22} />, color: "#ed6c02", category: "reviewDetails" },
  ];

  /**
   * Logic: Global Modification Fetcher
   * Retrieves the audit trail for the current Task ID. 
   * This function populates the 'Orange' highlights that indicate a field
   * was rejected by a manager in a previous workflow step.
   */
  const fetchGlobalModifiedFields = useCallback(async (taskId) => {
    if (!taskId) return;
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: taskId
      };

      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}/sad_modifiedfields`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const respJson = await response.json();
      let decryptedData = respJson;

      if (respJson.Data) {
        try {
          decryptedData = await decryptData(respJson.Data);
          if (typeof decryptedData === "string") decryptedData = JSON.parse(decryptedData);
        } catch (e) {
        }
      }

      if (decryptedData?.status === 200 || decryptedData?.Status === 200) {
        const records = decryptedData.data?.records || decryptedData.Data?.records || [];
        const grouped = {};
        records.forEach(rec => {
          const module = rec.module_name;
          if (!grouped[module]) grouped[module] = [];
          grouped[module].push(rec);
        });

        setBackendHighlightsByModule(grouped);
      }
    } catch (err) {
    }
  }, []);
  useEffect(() => {
    if (currentTaskId) {
      fetchGlobalModifiedFields(currentTaskId);
    }
  }, [currentTaskId, activeTab, fetchGlobalModifiedFields]);

  const updateFormData = (section, data) => {
    setAllFormData((prev) => ({ ...prev, [section]: data }));
  };

  const updateSectionState = (sectionKey, updates) => {
    setSectionStates((prev) => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], ...updates },
    }));
  };

  /**
   * Handler: handleEmployeeSelect
   * Executed when a new employee is chosen. Resets all local modification 
   * flags and cached task IDs to ensure a clean state for the new session.
   */
  const handleEmployeeSelect = (employeeId) => {
    setSelectedEmployeeId(employeeId);
    if (employeeId) {
      localStorage.setItem("selectedEmployeeId", employeeId);
      sessionStorage.setItem("selectedEmployeeId", employeeId);

      setPersistentHighlights({});
      setUnsavedFieldsByTab({});
      setBackendHighlightsByModule({});
      setCurrentTaskId(null);
    }
  };

  /**
   * Logic: handleTabSwitch
   * Why this exists: Navigation guard.
   * 1. Prevents leaving tab 0 (Personal Details) without saving, as tab 0 
   *    is responsible for generating the Task ID required by all other tabs.
   * 2. Prevents tab switching if the user has typed changes but hasn't 
   *    clicked 'Save', preventing accidental data loss.
   */
  const handleTabSwitch = (sectionId) => {
    const targetIndex = sections.findIndex((s) => s.id === sectionId);
    if (targetIndex === -1) return;

    const currentTabObj = sections[activeTab];
    const currentCategory = currentTabObj.category;
    if (activeTab === 0 && targetIndex !== 0 && !currentTaskId) {
      Swal.fire({
        icon: "warning",
        title: "Save Required",
        text: "Please save Personal Details before proceeding to generate a Task ID.",
      });
      return;
    }
    const currentUnsavedFields = unsavedFieldsByTab[currentCategory] || {};
    if (Object.keys(currentUnsavedFields).length > 0) {
      Swal.fire({
        icon: "warning",
        title: "Unsaved Changes",
        text: "You have unsaved changes. Please save your data before switching tabs.",
      });
      return;
    }

    setActiveTab(targetIndex);
  };

  /**
   * Logic: handleReportModifiedField
   * Synchronizes the "Dirty" status of fields from child forms to the parent.
   * This updates the navigation bar with visual indicators if a tab has 
   * unsaved work.
   */
  const handleReportModifiedField = (category, fieldKey, isModified) => {
    setUnsavedFieldsByTab((prev) => {
      const currentCategory = prev[category] || {};
      if (!isModified) {
        const updatedCategory = { ...currentCategory };
        delete updatedCategory[fieldKey];
        if (Object.keys(updatedCategory).length === 0) {
          const newState = { ...prev };
          delete newState[category];
          return newState;
        }
        return { ...prev, [category]: updatedCategory };
      } else {
        return { ...prev, [category]: { ...currentCategory, [fieldKey]: true } };
      }
    });

    setPersistentHighlights((prev) => {
      const categoryHighlights = prev[category] || {};
      if (isModified) {
        return {
          ...prev,
          [category]: { ...categoryHighlights, [fieldKey]: true }
        };
      } else {
        const updatedCategory = { ...categoryHighlights };
        delete updatedCategory[fieldKey];
        return {
          ...prev,
          [category]: updatedCategory
        };
      }
    });
  };

  const handleInitialDataLoad = (category, data) => {
    setInitialDataByTab((prev) => ({ ...prev, [category]: data }));
  };

  /**
   * Logic: handleSectionSaveComplete
   * Cleans up the "unsaved changes" tracker for a tab after a successful 
   * API persistence operation.
   */
  const handleSectionSaveComplete = (category, taskId) => {
    setUnsavedFieldsByTab((prev) => {
      const newState = { ...prev };
      delete newState[category];
      return newState;
    });

    if (taskId) {
      if (taskId !== currentTaskId) {
        setCurrentTaskId(taskId);
      } else {
        fetchGlobalModifiedFields(taskId);
      }
    }
  };

  const handlePrevious = () => {
    setActiveTab((prev) => Math.max(prev - 1, 0));
  };

  /**
   * Logic: handleFinalSubmitSuccess
   * Full session reset after the final workflow submission is accepted.
   */
  const handleFinalSubmitSuccess = (response) => {
    Swal.fire({
      title: "Success",
      text: response.Message || "Changes submitted successfully!",
      icon: "success"
    }).then(() => {
      setPersistentHighlights({});
      setUnsavedFieldsByTab({});
      setCurrentTaskId(null);
      setActiveTab(0);
    });
  };

  /**
   * Technical Helper: buildCommonProps
   * Reduces code duplication. Aggregates standardized props (taskId, employeeId, 
   * modification handlers) that every child form requires to operate correctly.
   */
  const buildCommonProps = (currentTab) => {
    const sectionKey = currentTab.sectionKey;
    const category = currentTab.category;
    const moduleName = currentTab.moduleName;

    const sectionState = sectionStates[sectionKey] || {};
    const serverRecords = backendHighlightsByModule[moduleName] || [];

    const visualHighlights = {
      ...(persistentHighlights[category] || {}),
      ...(unsavedFieldsByTab[category] || {})
    };

    return {
      isMobile,
      isTablet,
      color: currentTab.color,
      formData: allFormData[currentTab.category],
      onFormDataChange: (data) => updateFormData(currentTab.category, data),
      taskId: currentTaskId,
      employeeid: selectedEmployeeId,

      modifiedFields: visualHighlights,
      serverModifiedData: serverRecords,
      initialApiData: initialDataByTab[category] || {},

      showForm: sectionState.showForm || false,
      editingIndex: sectionState.editingIndex || null,
      form: sectionState.formData || {},

      onUpdateForm: (formData) => updateSectionState(sectionKey, { formData }),
      onSetShowForm: (showForm) => updateSectionState(sectionKey, { showForm }),
      onSetEditingIndex: (editingIndex) => updateSectionState(sectionKey, { editingIndex }),

      onSetEducationList: (educationList) => updateSectionState("education", { educationList }),
      onSetExperienceList: (experienceList) => updateSectionState("experience", { experienceList }),
      onSetDependentsList: (dependentsList) => updateSectionState("dependents", { dependentsList }),
      onSetNonDependentsList: (nonDependentsList) => updateSectionState("nondependents", { nonDependentsList }),
      onSetNomineeList: (nomineeList) => updateSectionState("nominee", { nomineeList }),
      onSetAddressList: (addressList) => updateSectionState("address", { addressList }),
      onSetLanguageList: (languageList) => updateSectionState("language", { languageList }),
      onSetDocumentsList: (documentsList) => updateSectionState("documents", { documentsList }),

      onModifiedFieldsChange: (fieldKey, isModified) => handleReportModifiedField(category, fieldKey, isModified),
      onInitialDataLoad: (data) => handleInitialDataLoad(category, data),
      onSectionSaveSuccess: (taskId) => handleSectionSaveComplete(category, taskId),
      onTaskIdUpdate: setCurrentTaskId
    };
  };

  /**
   * UI Component: renderContent
   * Dynamically renders the active tab based on index. 
   * Uses CSS 'display: none' rather than unmounting components to 
   * preserve internal sub-form states during navigation.
   */
  const renderContent = () => {
    const currentTab = sections[activeTab];

    return (
      <>
        {/* Sub-Form: Personal Details */}
        <Box sx={{ display: currentTab.id === "personaldetails" ? "block" : "none" }}>
          <PersonalDetails
            {...buildCommonProps(sections[0])}
            onEmployeeSelect={handleEmployeeSelect}
            setTaskId={setCurrentTaskId}
          />
        </Box>

        {/* Sub-Form: Education Details */}
        <Box sx={{ display: currentTab.id === "educationdetails" ? "block" : "none" }}>
          <EducationalDetails {...buildCommonProps(sections[1])} />
        </Box>

        {/* Sub-Form: Experience Details */}
        <Box sx={{ display: currentTab.id === "experiencedetails" ? "block" : "none" }}>
          <ExperienceDetails
            {...buildCommonProps(sections[2])}
            experienceList={sectionStates.experience?.experienceList || []}
          />
        </Box>

        {/* Sub-Form: Dependents */}
        <Box sx={{ display: currentTab.id === "dependentdetails" ? "block" : "none" }}>
          <Dependents
            {...buildCommonProps(sections[3])}
            dependentsList={sectionStates.dependents?.dependentsList || []}
            employeename={allFormData.personalDetails?.firstName || ""}
          />
        </Box>

        {/* Sub-Form: Non-Dependents */}
        <Box sx={{ display: currentTab.id === "nondependentdetails" ? "block" : "none" }}>
          <NonDependentsDetails
            {...buildCommonProps(sections[4])}
            nonDependentsList={sectionStates.nondependents?.nonDependentsList || []}
          />
        </Box>

        {/* Sub-Form: Nominee Details */}
        <Box sx={{ display: currentTab.id === "nomineedetails" ? "block" : "none" }}>
          <NomineeDetails
            {...buildCommonProps(sections[5])}
            nomineeList={sectionStates.nominee?.nomineeList || {}}
            editingScheme={sectionStates.nominee?.editingScheme}
          />
        </Box>

        {/* Sub-Form: Address Details */}
        <Box sx={{ display: currentTab.id === "addressdetails" ? "block" : "none" }}>
          <AddressDetails
            {...buildCommonProps(sections[6])}
            formData={sectionStates.address?.formData || {}}
            onFormDataChange={(formData) => updateSectionState("address", { formData })}
          />
        </Box>

        {/* Sub-Form: Language Details */}
        <Box sx={{ display: currentTab.id === "language" ? "block" : "none" }}>
          <LanguageDetails
            {...buildCommonProps(sections[7])}
            languageList={sectionStates.language?.languageList || []}
          />
        </Box>

        {/* Sub-Form: Documents Details */}
        <Box sx={{ display: currentTab.id === "documents" ? "block" : "none" }}>
          <DocumentsDetails
            {...buildCommonProps(sections[8])}
            documentsList={sectionStates.documents?.documentsList || []}
          />
        </Box>

        {/* Sub-Form: Review & Submit (Final Checkpoint) */}
        <Box sx={{ display: currentTab.id === "review" ? "block" : "none" }}>
          <Box sx={{ mt: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              Review Modifications
            </Typography>

            <ReviewAndSubmit
              taskId={currentTaskId}
              employeeId={selectedEmployeeId}
              onCancel={handlePrevious}
              onSubmit={handleFinalSubmitSuccess}
              isVisible={currentTab.id === "review"}
              empGroup={allFormData.personalDetails?.emp_group || ""}
            />
          </Box>
        </Box>
      </>
    );
  };

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column" }}>

      {/* Navigation Header */}
      <Container maxWidth="xl" sx={{ pt: 3 }}>
        <IconNavigationSection
          sections={sections}
          activeSection={sections[activeTab].id}
          onSectionClick={handleTabSwitch}
          onBackClick={handlePrevious}
          color={sections[activeTab]?.color}
        />
      </Container>

      {/* Primary Content Area */}
      <Container maxWidth="xl" sx={{ pb: 4 }}>
        <Paper elevation={1} sx={{ borderRadius: "1rem", p: 3 }}>
          <Fade in={true} timeout={500}>
            <Box>{renderContent()}</Box>
          </Fade>
        </Paper>
      </Container>
    </Box>
  );
};

export default StaffAdditionalDetails;