


/**
 * @fileoverview Certificate Details component for NOC form
 * Handles certificate type selection and conditional fields
 * @module CertificateDetails
 * @author Rovita
 * @date 02/01/2026
 * @lastmodifiedby Rakshana
 * @since 1.0.0
 * @version 1.0.3
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import TextField from "@mui/material/TextField";
import Dropdown from "src/components/ui/Dropdown";
import Dropdownwithfetch from "src/components/ui/Dropdownwithfetch";
import CountryDropdown from "src/components/DropdownData/CountryMaster.js";
import StateSelect from "src/components/DropdownData/StateMaster.js";
import CitySelect from "src/components/DropdownData/CityMaster.js";
import PurposeOfVisitSelect from "src/components/DropdownData/PurposeofVisit.js";
import CommonDataTable from "src/components/ui/Table";
import DependantDetailsGrid from "src/components/Process/DependantDetailsGrid";
import { Autocomplete } from "@mui/material";
import DatePickerField from "src/components/ui/Date";


import Cookies from "js-cookie";
import { Typography, Checkbox, FormControlLabel, Box } from "@mui/material";
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(250px, 1fr))",
  gap: "18px",
  marginBottom: "20px",
  maxWidth: "1600px",
};

const sectionBoxStyle = {
  marginTop: "20px",
  marginBottom: "20px",
  padding: "20px",
  border: "1px solid #e0e0e0",
  borderRadius: "8px",
};

const sectionHeadingStyle = {
  fontWeight: 600,
  mb: 3,
  color: "#333",
  fontSize: "1rem",
};

const DateWithNextDayConstraint = ({
  fromDateName,
  toDateName,
  fromDateLabel,
  toDateLabel,
  formData,
  onFormChange,
  fieldErrors,
  required,
}) => {
  const getMinDate = () => {
    const fromDateVal = formData[fromDateName];
    if (!fromDateVal) return "";

    const dateObj = new Date(fromDateVal);
    if (isNaN(dateObj.getTime())) return ""; // Invalid date check
    const nextDay = new Date(dateObj.getTime() + 86400000);
    return nextDay.toISOString().split("T")[0];
  };

  return (
    <>
      <DatePickerField
        type="date"
        label={fromDateLabel}
        name={fromDateName}
        value={formData[fromDateName] || ""}
        onChange={(e) => onFormChange(e)}
        required={required}
        error={!!fieldErrors?.[fromDateName]}
        helperText={fieldErrors?.[fromDateName]}
      />
      <DatePickerField
        type="date"
        label={toDateLabel}
        name={toDateName}
        value={formData[toDateName] || ""}
        onChange={(e) => onFormChange(e)}
        required={required}
        inputProps={{
          min: getMinDate(),
        }}
        error={!!fieldErrors?.[toDateName]}
        helperText={fieldErrors?.[toDateName]}
      />
    </>
  );
};

const CertificateDetails = ({
  formData,
  onFormChange,
  fieldErrors,
  triggerDocumentMove,
  taskId,
  isReadOnly = false,
}) => {
  const [apiData, setApiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasFetched = useRef(false);
  const sessionId = Cookies.get("session_id");
  const jwtToken = Cookies.get("HRToken");
  const [employeeId, setEmployeeId] = useState("");
  const [token, setToken] = useState("HRFGVJISOVp1fncC");
  const [P_id, setP_id] = useState("");
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [certificateTypes, setCertificateTypes] = useState([]);
  const [nocPurposes, setNocPurposes] = useState([]);
  const [servicePurposes, setServicePurposes] = useState([]);
  const [residentialPurposes, setResidentialPurposes] = useState([]);
  const [forwardingPurposes, setForwardingPurposes] = useState([]);
  const [passportOptions, setPassportOptions] = useState([]);
  const [loadingCertificateTypes, setLoadingCertificateTypes] = useState(false);
  const [loadingNocPurposes, setLoadingNocPurposes] = useState(false);
  const [loadingServicePurposes, setLoadingServicePurposes] = useState(false);
  const [loadingResidentialPurposes, setLoadingResidentialPurposes] =
    useState(false);
  const [loadingForwardingPurposes, setLoadingForwardingPurposes] =
    useState(false);
  const [loadingPassportOptions, setLoadingPassportOptions] = useState(false);
  const [loadingDesignationHistory, setLoadingDesignationHistory] =
    useState(false);
  const [tableData, setTableData] = useState([]);
  const [financialAssistanceOptions, setFinancialAssistanceOptions] = useState(
    [],
  );
  const [financialDetailsOptions, setFinancialDetailsOptions] = useState([]);
  const [natureOfPostOptions, setNatureOfPostOptions] = useState([]);
  const [postAppliedUnderOptions, setPostAppliedUnderOptions] = useState([]);

  const [loadingFinancialAssistance, setLoadingFinancialAssistance] =
    useState(false);
  const [loadingFinancialDetails, setLoadingFinancialDetails] = useState(false);
  const [loadingNatureOfPost, setLoadingNatureOfPost] = useState(false);
  const [loadingPostAppliedUnder, setLoadingPostAppliedUnder] = useState(false);
  const [dependentNameOptions, setDependentNameOptions] = useState([]);
  const [loadingDependentNames, setLoadingDependentNames] = useState(false);
  const [modeOfStudyOptions, setModeOfStudyOptions] = useState([]);
  const [loadingModeOfStudy, setLoadingModeOfStudy] = useState(false);
  const [intimationDetailsLoaded, setIntimationDetailsLoaded] = useState(false);
  const [originalDesignationHistory, setOriginalDesignationHistory] = useState(
    [],
  );
  const [apiDesignationHistory, setApiDesignationHistory] = useState([]);
  const [autoPopulatedFields, setAutoPopulatedFields] = useState(new Set());
  const designationFetchedRef = useRef(false);
  const addressFetchedRef = useRef(false);
  const [referenceOptions, setReferenceOptions] = useState([]);
  const [loadingReferences, setLoadingReferences] = useState(false);

  const convertToDateInputFormat = (dateStr) => {
    if (!dateStr || dateStr === "null" || dateStr === "NULL") return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
      const [dd, mm, yyyy] = dateStr.split("-");
      return `${yyyy}-${mm}-${dd}`;
    }

    return dateStr;
  };

  const fetchCertificateTypes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingCertificateTypes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/noc_certificate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        const formattedData = decrypted.Data.Records.map((record) => ({
          value: record.certificate_type,
          label: record.certificate_type,
          id: record.certificate_id,
          originalData: record,
        }));
        setCertificateTypes(formattedData);
      }
    } catch (error) {
      console.error("Error fetching certificate types:", error);
    } finally {
      setLoadingCertificateTypes(false);
    }
  }, [token, P_id]);

  const fetchComboValues = useCallback(
    async (comboname) => {
      if (!token || !P_id) return [];

      try {
        const jwtToken = Cookies.get("HRToken");
        const payload = {
          token: token,
          P_id: P_id,
          comboname: comboname,
        };

        const encrypted = await encryptPayloadForGo(payload);

        const res = await fetch(`${HostName}/ComboValueMaster`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encrypted }),
        });

        const json = await res.json();
        const decrypted = await decryptData(json.Data);

        if (decrypted?.Data && Array.isArray(decrypted.Data)) {
          const sortedData = decrypted.Data.sort((a, b) => {
            const seqA = parseInt(a.displayseq) || 0;
            const seqB = parseInt(b.displayseq) || 0;
            return seqA - seqB;
          });

          return sortedData
            .filter((item) => item.isactive === "1")
            .map((item) => ({
              value: item.combovalue,
              label: item.combovalue,
            }));
        }

        return [];
      } catch (error) {
        console.error(`Error fetching ${comboname} options:`, error);
        return [];
      }
    },
    [token, P_id],
  );

  const fetchFinancialAssistanceOptions = useCallback(async () => {
    setLoadingFinancialAssistance(true);
    try {
      const options = await fetchComboValues("Financial Assistance");
      setFinancialAssistanceOptions(options);
    } catch (error) {
      console.error("Error fetching Financial Assistance options:", error);
    } finally {
      setLoadingFinancialAssistance(false);
    }
  }, [fetchComboValues]);

  const fetchFinancialDetailsOptions = useCallback(async () => {
    setLoadingFinancialDetails(true);
    try {
      const options = await fetchComboValues("With Financial Assistance");
      setFinancialDetailsOptions(options);
    } catch (error) {
      console.error("Error fetching Financial Assistance Details:", error);
    } finally {
      setLoadingFinancialDetails(false);
    }
  }, [fetchComboValues]);

  const fetchNatureOfPostOptions = useCallback(async () => {
    setLoadingNatureOfPost(true);
    try {
      const options = await fetchComboValues("Nature Of Post");
      setNatureOfPostOptions(options);
    } catch (error) {
      console.error("Error fetching Nature of Post options:", error);
    } finally {
      setLoadingNatureOfPost(false);
    }
  }, [fetchComboValues]);

  const updateFormField = (fieldName, value, populatedFields) => {
    if (value !== undefined && value !== null && value !== "") {
      onFormChange({ target: { name: fieldName, value } });
      populatedFields.add(fieldName);
    }
  };

  const mapSpecificCertificateFields = useCallback(
    (apiRecord, populatedFields) => {
      const certificateType = apiRecord.certificate_type_name;
      const purpose = apiRecord.purpose_name;
      if (apiRecord.dependent_info?.dependents?.length > 0) {
        const formattedDependants = apiRecord.dependent_info.dependents.map(
          (dep) => ({
            name: dep["01_name"] || dep.name || "",
            relationship:
              dep["02_relation"] || dep.relation || dep.relationship || "",
            relation: dep["02_relation"] || dep.relation || "",
            age: dep.age || "", // Keep if API sends age, otherwise it defaults to empty
          }),
        );

        updateFormField("dependants", formattedDependants, populatedFields);
      }

      if (
        apiRecord.previous_designation_history &&
        Array.isArray(apiRecord.previous_designation_history)
      ) {
        setApiDesignationHistory(apiRecord.previous_designation_history);
        const formattedTableData = apiRecord.previous_designation_history.map(
          (item, index) => ({
            id: index + 1,
            postName: item["01_post"] || item.post || "-",
            fromDate: item["02_from"] || item.from || "-",
            toDate: item["03_to"] || item.to || "-",
            originalData: item,
          }),
        );

        setTableData(formattedTableData);
      }

      if (apiRecord.choice) {
        const choices = apiRecord.choice.split(",").map((c) => c.trim());
        const checkboxStates = {
          is_service_certificate_needed: choices.includes(
            "Service Certificate",
          ),
          is_vigilance_certificate_needed: choices.includes(
            "Vigilance Certificate",
          ),
          is_noc_needed: choices.includes("No Objection Certificate"),
          is_forward_by_email: choices.includes(
            "Application Forwarding (By Post/ Email)",
          ),
        };
        Object.keys(checkboxStates).forEach((field) => {
          updateFormField(field, checkboxStates[field], populatedFields);
        });
      } else {
        updateFormField(
          "is_service_certificate_needed",
          apiRecord.is_service_certificate_needed === 1 ||
            apiRecord.is_service_certificate_needed === true ||
            apiRecord.is_service_certificate_needed === "1",
          populatedFields,
        );

        updateFormField(
          "is_vigilance_certificate_needed",
          apiRecord.is_vigilance_certificate_needed === 1 ||
            apiRecord.is_vigilance_certificate_needed === true ||
            apiRecord.is_vigilance_certificate_needed === "1",
          populatedFields,
        );

        updateFormField(
          "is_noc_needed",
          apiRecord.is_noc_needed === 1 ||
            apiRecord.is_noc_needed === true ||
            apiRecord.is_noc_needed === "1",
          populatedFields,
        );

        updateFormField(
          "is_forward_by_email",
          apiRecord.is_forward_by_email === 1 ||
            apiRecord.is_forward_by_email === true ||
            apiRecord.is_forward_by_email === "1",
          populatedFields,
        );
      }
      if (certificateType === "No Objection / Identity Certificate") {
        switch (purpose) {
          case "Passport": {
            updateFormField(
              "passportType",
              apiRecord.noc_for || "",
              populatedFields,
            );
            updateFormField(
              "passportNumber",
              apiRecord.passport_number || "",
              populatedFields,
            );
            updateFormField(
              "passportIssueDate",
              convertToDateInputFormat(apiRecord.issued_date || ""),
              populatedFields,
            );
            updateFormField(
              "passportTillDate",
              convertToDateInputFormat(apiRecord.valid_till || ""),
              populatedFields,
            );

            break;
          }

          case "Higher Studies": {
            const typeOfStudy = apiRecord.type_of_study || ""; // Map API "type_of_study" to UI "higher_studies_type"

            updateFormField(
              "higher_studies_type",
              typeOfStudy,
              populatedFields,
            );
            updateFormField(
              "university_name",
              apiRecord.university_name || "",
              populatedFields,
            );
            updateFormField(
              "duration",
              apiRecord.duration || "",
              populatedFields,
            ); // Base duration

            if (typeOfStudy === "Programme") {
              updateFormField(
                "name_programme",
                apiRecord.programme_or_course || "",
                populatedFields,
              );
              updateFormField(
                "mode_of_study",
                apiRecord.type_of_programme || "",
                populatedFields,
              ); // Type of Programme
              updateFormField(
                "program_delivery_mode",
                apiRecord.mode_of_study || "",
                populatedFields,
              ); // Mode of Study
              updateFormField(
                "academic_year",
                apiRecord.academic_year || "",
                populatedFields,
              );
              updateFormField(
                "start_of_program",
                convertToMonthInput(apiRecord.start_of_the_program),
                populatedFields,
              );
              updateFormField(
                "duration",
                apiRecord.duration || "",
                populatedFields,
              );
            } else if (typeOfStudy === "Course") {
              updateFormField(
                "course_name",
                apiRecord.programme_or_course || "",
                populatedFields,
              );
              updateFormField(
                "course_delivery_mode",
                apiRecord.mode_of_study || "",
                populatedFields,
              ); // Mode of study
              updateFormField(
                "duration_hours",
                apiRecord.duration || "",
                populatedFields,
              ); // Duration maps to duration_hours for Course UI
              updateFormField(
                "university_name",
                apiRecord.university_name || "",
                populatedFields,
              );
            }
            break;
          }
          case "Outside Assignment": {
            updateFormField(
              "institution_name",
              apiRecord.institution_name || "",
              populatedFields,
            );
            updateFormField(
              "institution_address",
              apiRecord.institution_address || "",
              populatedFields,
            );
            updateFormField(
              "post_name",
              apiRecord.post_name || "",
              populatedFields,
            );
            updateFormField(
              "duration",
              apiRecord.duration || "",
              populatedFields,
            );
            updateFormField(
              "from_date",
              convertToDateInputFormat(apiRecord.from_date || ""),
              populatedFields,
            );
            updateFormField(
              "to_date",
              convertToDateInputFormat(apiRecord.to_date || ""),
              populatedFields,
            );
            updateFormField(
              "is_honorarium",
              apiRecord.is_honorarium || false,
              populatedFields,
            );
            updateFormField(
              "honorariumDetails",
              apiRecord.honorarium_details || "",
              populatedFields,
            );
            break;
          }

          case "Visa": {
            updateFormField(
              "passport_number",
              apiRecord.passport_number || "",
              populatedFields,
            );
            updateFormField(
              "issued_date",
              convertToDateInputFormat(apiRecord.issued_date || ""),
              populatedFields,
            );
            updateFormField(
              "valid_till",
              convertToDateInputFormat(apiRecord.valid_till || ""),
              populatedFields,
            );
            updateFormField(
              "visit_from_date",
              convertToDateInputFormat(apiRecord.visit_from_date || ""),
              populatedFields,
            );
            updateFormField(
              "visit_to_date",
              convertToDateInputFormat(apiRecord.visit_to_date || ""),
              populatedFields,
            );
            updateFormField(
              "country",
              apiRecord.country || "",
              populatedFields,
            );
            updateFormField("state", apiRecord.state || "", populatedFields);
            updateFormField("city", apiRecord.city || "", populatedFields);
            updateFormField(
              "purpose_of_visit",
              apiRecord.purpose_of_visit || "",
              populatedFields,
            );
            updateFormField(
              "financialassistance",
              apiRecord.financial_assistance || "",
              populatedFields,
            );
            updateFormField(
              "financialDetails",
              apiRecord.project_type || "",
              populatedFields,
            );
            if (
              apiRecord.project_type === "Others" &&
              apiRecord.other_purpose_details
            ) {
              updateFormField(
                "financialDetailsremarks",
                apiRecord.other_purpose_details,
                populatedFields,
              );
            }
            break;
          }
        }
      }

      if (certificateType === "Service Certificate") {
        switch (purpose) {
          case "School Admission": {
            updateFormField(
              "dependent_name",
              apiRecord.dependent_name || "",
              populatedFields,
            );
            updateFormField(
              "school_name",
              apiRecord.school_name || "",
              populatedFields,
            );
            updateFormField(
              "school_address",
              apiRecord.school_address || "",
              populatedFields,
            );
            updateFormField(
              "academic_year",
              apiRecord.academic_year || "",
              populatedFields,
            );
            break;
          }
        }
      }

      if (certificateType === "Forwarding of Application") {
        if (
          purpose === "Intimation" ||
          purpose === "Service Certificate" ||
          purpose === "Vigilance Certificate" ||
          purpose === "No Objection Certificate"
        ) {
          updateFormField(
            "referenceNo",
            apiRecord.reference_no || "",
            populatedFields,
          );

          updateFormField(
            "reference",
            apiRecord.reference_no || "",
            populatedFields,
          );
          updateFormField(
            "advertisement_no",
            apiRecord.advertisement_no || "",
            populatedFields,
          );
          updateFormField(
            "advertisement_date",
            convertToDateInputFormat(apiRecord.advertisement_date || ""),
            populatedFields,
          );
          updateFormField(
            "post_name",
            apiRecord.post_name || "",
            populatedFields,
          );
          updateFormField(
            "institution_name",
            apiRecord.institution_name || "",
            populatedFields,
          );
          updateFormField(
            "last_date_for_application",
            convertToDateInputFormat(apiRecord.last_date_for_application || ""),
            populatedFields,
          );
          updateFormField(
            "position_details",
            apiRecord.position_details || "",
            populatedFields,
          );
          updateFormField(
            "nature_of_post_applied",
            apiRecord.nature_of_post_applied || "",
            populatedFields,
          );
          updateFormField(
            "post_applied_under",
            apiRecord.post_applied_under || "",
            populatedFields,
          );
          if (purpose === "Intimation") {
            updateFormField(
              "is_service_certificate_needed",
              apiRecord.is_service_certificate_needed || false,
              populatedFields,
            );
            updateFormField(
              "is_vigilance_certificate_needed",
              apiRecord.is_vigilance_certificate_needed || false,
              populatedFields,
            );
            updateFormField(
              "is_noc_needed",
              apiRecord.is_noc_needed || false,
              populatedFields,
            );
            updateFormField(
              "is_forward_by_email",
              apiRecord.is_forward_by_email || false,
              populatedFields,
            );
            updateFormField(
              "applicationsForwardedYearly",
              apiRecord.applications_forwarded_yearly || "",
              populatedFields,
            );
            updateFormField(
              "trainingProgramsLastTwoYears",
              apiRecord.training_programs_last_2yrs || "",
              populatedFields,
            );
          }
        }
      }

      updateFormField(
        "poshTrainingCompletedOn",
        apiRecord.posh_training_completed_on || "",
        populatedFields,
      );
      updateFormField(
        "iprCompletedOn",
        apiRecord.ipr_completed_on || "",
        populatedFields,
      );
    },
    [updateFormField],
  );

  const fetchPostAppliedUnderOptions = useCallback(async () => {
    setLoadingPostAppliedUnder(true);
    try {
      const options = await fetchComboValues("Post Applied under");
      setPostAppliedUnderOptions(options);
    } catch (error) {
      console.error("Error fetching Post Applied Under options:", error);
    } finally {
      setLoadingPostAppliedUnder(false);
    }
  }, [fetchComboValues]);
  const fetchModeOfStudyOptions = useCallback(async () => {
    setLoadingModeOfStudy(true);
    try {
      const options = await fetchComboValues("Mode");
      setModeOfStudyOptions(options);
    } catch (error) {
      console.error("Error fetching Mode of Study options:", error);
    } finally {
      setLoadingModeOfStudy(false);
    }
  }, [fetchComboValues]);
  const fetchDependentNames = useCallback(async () => {
    if (!employeeId || !token || !P_id) return;

    setLoadingDependentNames(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        P_id: P_id,
        employeeid: employeeId,
        token: token,
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/EmployeeDependentDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (
        decrypted?.Data?.dependents &&
        Array.isArray(decrypted.Data.dependents)
      ) {
        const formattedData = decrypted.Data.dependents
          .filter((dependent) => dependent.is_currently_dependent === "YES")
          .map((dependent) => ({
            value: dependent.dependent_name,
            label: `${dependent.dependent_name} (${dependent.dependent_relationship})`,
            rawData: dependent,
          }));

        setDependentNameOptions(formattedData);

        if (formattedData.length === 0) {
          setDependentNameOptions([
            {
              value: "no_dependents",
              label: "No dependents found",
              disabled: true,
            },
          ]);
        }
      } else {
        setDependentNameOptions([
          {
            value: "no_data",
            label: "No dependent data available",
            disabled: true,
          },
        ]);
      }
    } catch (error) {
      console.error("Error fetching dependent names:", error);
      setDependentNameOptions([
        { value: "error", label: "Error loading dependents", disabled: true },
      ]);
    } finally {
      setLoadingDependentNames(false);
    }
  }, [employeeId, token, P_id]);
  useEffect(() => {
    if (
      formData.typeOfCertificate === "Service Certificate" &&
      formData.certificateType === "School Admission" &&
      employeeId &&
      token &&
      P_id
    ) {
      fetchDependentNames();
    } else {
      setDependentNameOptions([]);
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    employeeId,
    token,
    P_id,
    fetchDependentNames,
  ]);
  const fetchAllDropdownOptions = useCallback(async () => {
    if (token && P_id) {
      await Promise.all([
        fetchFinancialAssistanceOptions(),
        fetchFinancialDetailsOptions(),
        fetchNatureOfPostOptions(),
        fetchPostAppliedUnderOptions(),
        fetchModeOfStudyOptions(),
      ]);
    }
  }, [
    token,
    P_id,
    fetchFinancialAssistanceOptions,
    fetchFinancialDetailsOptions,
    fetchNatureOfPostOptions,
    fetchPostAppliedUnderOptions,
    fetchModeOfStudyOptions,
  ]);
  useEffect(() => {
    if (token && P_id) {
      fetchAllDropdownOptions();
      fetchCertificateTypes();
    }
  }, [token, P_id, fetchAllDropdownOptions, fetchCertificateTypes]);

  const parseChoiceToCheckboxes = (choiceString) => {
    if (!choiceString) return {};

    const choices = choiceString.split(",").map((c) => c.trim());

    return {
      is_service_certificate_needed: choices.includes("Service Certificate"),
      is_vigilance_certificate_needed: choices.includes(
        "Vigilance Certificate",
      ),
      is_noc_needed: choices.includes("No Objection Certificate"),
      is_forward_by_email: choices.includes(
        "Application Forwarding (By Post/ Email)",
      ),
    };
  };

  const fetchCertificateData = useCallback(async () => {
    const finalTaskId = taskId;
    if (!finalTaskId || hasFetched.current === finalTaskId) return;

    try {
      setLoading(true);
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        task_id: finalTaskId,
      };

      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/noc_approver`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const json = await response.json();
      const decrypted = await decryptData(json.Data);
      const parsed =
        typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;

      if (parsed?.Status === 200 && parsed?.Data?.Records?.length > 0) {
        const rawRecord = parsed.Data.Records[0];
        const certDetails = rawRecord.certificate_details || {};
        const empInfo = rawRecord.employee_info || {};
        const declarationDetails = rawRecord.declaration_details || [];
        const declarationIds = declarationDetails.map((d) =>
          d.declaration_id.toString(),
        );
        const hasDeclaration = declarationIds.length > 0;
        if (
          certDetails.previous_designation_history &&
          Array.isArray(certDetails.previous_designation_history)
        ) {
          setApiDesignationHistory(certDetails.previous_designation_history);
          const formattedTableData =
            certDetails.previous_designation_history.map((item, index) => ({
              id: index + 1,
              postName: item["01_post"] || item.post || "-",
              fromDate: item["02_from"] || item.from || "-",
              toDate: item["03_to"] || item.to || "-",
              originalData: item,
            }));
          setTableData(formattedTableData);

          if (onFormChange) {
            onFormChange({
              target: {
                name: "prev_desig",
                value: certDetails.previous_designation_history,
              },
            });
          }
        }

        const combinedRecord = {
          ...rawRecord,
          ...certDetails,
          ...empInfo,
          certificateId: certDetails.certificate_type?.toString(),
          purposeId: certDetails.purpose?.toString(),
          "Employee Group": empInfo["Employee Group"] || empInfo.EmployeeGroup,
          certificate_type_name: certDetails.certificate_type_name,
          purpose_name: certDetails.purpose_name,
        };

        setApiData(combinedRecord);
        hasFetched.current = finalTaskId;

        if (onFormChange) {
          const populatedFields = new Set();
          updateFormField(
            "typeOfCertificate",
            combinedRecord.certificate_type_name || "",
            populatedFields,
          );
          updateFormField(
            "certificateType",
            combinedRecord.purpose_name || "",
            populatedFields,
          );
          updateFormField(
            "certificateId",
            combinedRecord.certificateId || "",
            populatedFields,
          );
          updateFormField(
            "purposeId",
            combinedRecord.purposeId || "",
            populatedFields,
          );
          if (hasDeclaration) {
            updateFormField("nocDeclaration", declarationIds, populatedFields);
            updateFormField("is_declaration", true, populatedFields);
          }
          if (combinedRecord.other_purpose_details) {
            updateFormField(
              "others",
              combinedRecord.other_purpose_details,
              populatedFields,
            );
          }
          if (combinedRecord.choice) {
            const checkboxStates = parseChoiceToCheckboxes(
              combinedRecord.choice,
            );
            Object.keys(checkboxStates).forEach((field) => {
              updateFormField(field, checkboxStates[field], populatedFields);
            });
          }
          setTimeout(() => {
            mapSpecificCertificateFields(combinedRecord, populatedFields);
          }, 100);

          setAutoPopulatedFields(populatedFields);
        }

        const empId = combinedRecord.employee_id || combinedRecord.EmployeeId;
        if (empId) setEmployeeId(empId);
      }
    } catch (err) {
      setError(err.message);
      console.error("Error fetching draft certificate data:", err);
    } finally {
      setLoading(false);
    }
  }, [
    taskId,
    sessionId,
    jwtToken,
    onFormChange,
    parseChoiceToCheckboxes,
    mapSpecificCertificateFields,
  ]);

  const convertToMonthInput = (dateStr) => {
    if (!dateStr || dateStr === "null" || dateStr === "NULL") return "";
    if (/^\d{4}-\d{2}$/.test(dateStr)) return dateStr;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr.slice(0, 7);
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
      const [dd, mm, yyyy] = dateStr.split("-");
      return `${yyyy}-${mm}`;
    }
    try {
      const date = new Date(dateStr); // JS can parse "February 2026"
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        return `${year}-${month}`;
      }
    } catch (e) {}

    return "";
  };

  useEffect(() => {
    if (passportOptions.length > 0 && apiData?.noc_for) {
      const match = passportOptions.find(
        (opt) => opt.value === apiData.noc_for,
      );

      if (match) {
        handleDropdownChange("passportType", match);
      }
    }
  }, [passportOptions, apiData]);

  useEffect(() => {
    if (
      !apiData ||
      modeOfStudyOptions.length === 0 ||
      formData.typeOfCertificate !== "No Objection / Identity Certificate" ||
      formData.certificateType !== "Higher Studies"
    )
      return;

    const typeOfStudy = apiData.type_of_programme || "";

    if (typeOfStudy && !formData.higher_studies_type) {
      onFormChange({
        target: { name: "higher_studies_type", value: typeOfStudy },
      });
    }

    if (typeOfStudy === "Course") {
      if (apiData.programme_or_course && !formData.course_name) {
        onFormChange({
          target: { name: "course_name", value: apiData.programme_or_course },
        });
      }
      if (apiData.type_of_study && !formData.course_delivery_mode) {
        onFormChange({
          target: {
            name: "course_delivery_mode",
            value: apiData.type_of_study,
          },
        });
      }
      if (apiData.duration && !formData.duration_hours) {
        onFormChange({
          target: { name: "duration_hours", value: apiData.duration },
        });
      }
      if (apiData.university_name && !formData.university_name) {
        onFormChange({
          target: { name: "university_name", value: apiData.university_name },
        });
      }
    } else {
      if (apiData.programme_or_course && !formData.name_programme) {
        onFormChange({
          target: {
            name: "name_programme",
            value: apiData.programme_or_course,
          },
        });
      }
      if (apiData.type_of_study && !formData.mode_of_study) {
        onFormChange({
          target: { name: "mode_of_study", value: apiData.type_of_study },
        });
      }
      if (apiData.mode_of_study && !formData.program_delivery_mode) {
        onFormChange({
          target: {
            name: "program_delivery_mode",
            value: apiData.mode_of_study,
          },
        });
      }
      if (apiData.duration && !formData.duration) {
        onFormChange({ target: { name: "duration", value: apiData.duration } });
      }
    }
  }, [modeOfStudyOptions, apiData]);

  const fetchDesignationHistory = useCallback(async () => {
    if (!employeeId || !token || !P_id) {
      return [];
    }

    setLoadingDesignationHistory(true);
    try {
      const jwtToken = Cookies.get("HRToken");

      if (!jwtToken) {
        console.error("No HRToken found in cookies");
        return [];
      }

      const payload = {
        token: token,
        P_id: P_id,
        employeeid: employeeId,
      };

      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/noc_designation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        setOriginalDesignationHistory(decrypted.Data.Records);

        const syntheticEvent = {
          target: {
            name: "prev_desig",
            value: decrypted.Data.Records,
          },
        };
        if (onFormChange) {
          onFormChange(syntheticEvent);
        }

        return decrypted.Data.Records;
      }

      return [];
    } catch (error) {
      console.error("Error fetching designation history:", error);
      return [];
    } finally {
      setLoadingDesignationHistory(false);
    }
  }, [employeeId, token, P_id, onFormChange]);

  const mapDesignationData = useCallback((records) => {
    if (!records || !Array.isArray(records)) return [];

    return records.map((item, index) => ({
      id: index + 1,
      postName: item.post_name || "-",
      fromDate: item.from_date || "-",
      toDate: item.to_date || "-",
      originalData: item,
    }));
  }, []);

  useEffect(() => {
    const loadDesignationHistory = async () => {
      if (
        employeeId &&
        token &&
        P_id &&
        !taskId &&
        !designationFetchedRef.current
      ) {
        designationFetchedRef.current = true; // Mark as fetched immediately

        const records = await fetchDesignationHistory();

        if (records.length > 0) {
          const formattedData = mapDesignationData(records);
          setTableData(formattedData);
        } else {
          setTableData([]);
        }
      }
    };

    loadDesignationHistory();
  }, [
    employeeId,
    token,
    P_id,
    fetchDesignationHistory,
    mapDesignationData,
    taskId,
  ]);
  useEffect(() => {
    if (taskId) {
      fetchCertificateData();
    }
  }, [taskId, fetchCertificateData]);

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === "academic_year") {
      value = value.replace(/\D/g, "");
      e.target.value = value;
    }
    if (
      name === "applicationsForwardedYearly" ||
      name === "trainingProgramsLastTwoYears"
    ) {
      value = value.replace(/\D/g, "").slice(0, 3);
      e.target.value = value;
    }

    if (autoPopulatedFields.has(name)) {
      const newSet = new Set(autoPopulatedFields);
      newSet.delete(name);
      setAutoPopulatedFields(newSet);
    }
    onFormChange(e);
  };

  const handleDropdownChange = (name, selected) => {
    const value = selected?.value ?? "";
    if (autoPopulatedFields.has(name)) {
      const newSet = new Set(autoPopulatedFields);
      newSet.delete(name);
      setAutoPopulatedFields(newSet);
    }

    const syntheticEvent = {
      target: {
        name,
        value,
        selectedOption: selected,
      },
    };

    if (name === "referenceNo") {
      onFormChange({ target: { name: "reference_no", value: value } });
    }
    onFormChange(syntheticEvent);
  };

  const shouldBeReadOnly = (fieldName) => {
    const isTaskMode = !!taskId;
    const isAutoPopulated = autoPopulatedFields.has(fieldName);
    if (isTaskMode) return isReadOnly;

    return isAutoPopulated && isReadOnly;
  };
  const getFieldProps = (fieldName, isDropdown = false) => {
    const readOnly = shouldBeReadOnly(fieldName);

    if (isDropdown) {
      return {
        sx: readOnly,
      };
    } else {
      return {
        sx: readOnly,
      };
    }
  };
  const fetchResidentialAddress = useCallback(async () => {
    if (!employeeId || !token || !P_id) return;

    setIsLoadingAddress(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        P_id: P_id,
        token: token,
        employeeid: employeeId,
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/Employeequartersaddress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (
        decrypted &&
        decrypted.Data &&
        Array.isArray(decrypted.Data) &&
        decrypted.Data.length > 0
      ) {
        const addressData = decrypted.Data[0];
        return addressData;
      }
      return null;
    } catch (error) {
      console.error("Error fetching residential address:", error);
      return null;
    } finally {
      setIsLoadingAddress(false);
    }
  }, [employeeId, token, P_id]);
  const formatAddress = (addressData) => {
    if (!addressData) return "";

    const parts = [];

    if (
      addressData.present_address1 &&
      addressData.present_address1 !== "NULL"
    ) {
      parts.push(addressData.present_address1.trim());
    }

    if (
      addressData.present_address2 &&
      addressData.present_address2 !== "NULL"
    ) {
      parts.push(addressData.present_address2.trim());
    }

    if (addressData.present_city && addressData.present_city.trim()) {
      parts.push(addressData.present_city.trim());
    }

    if (addressData.present_state && addressData.present_state.trim()) {
      parts.push(addressData.present_state.trim());
    }

    if (addressData.present_country && addressData.present_country.trim()) {
      parts.push(addressData.present_country.trim());
    }

    if (addressData.present_pincode && addressData.present_pincode !== "NULL") {
      parts.push(addressData.present_pincode.trim());
    }

    return parts.join(", ");
  };

  const fetchServicePurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingServicePurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        certificate_type: "Service Certificate",
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/noc_certificate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        const serviceCertificateType = certificateTypes.find(
          (ct) => ct.value === "Service Certificate",
        );
        const certificateId = serviceCertificateType?.id || "";

        const formattedData = decrypted.Data.Records.map((record) => ({
          value: record.purpose,
          label: record.purpose,
          id: record.purpose_id,
          certificate_id: certificateId,
          originalData: { ...record, certificate_id: certificateId },
        }));

        setServicePurposes(formattedData);
      }
    } catch (error) {
      console.error("Error fetching Service Certificate purposes:", error);
    } finally {
      setLoadingServicePurposes(false);
    }
  }, [token, P_id, certificateTypes]);
  const fetchResidentialPurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingResidentialPurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        certificate_type: "Residential Certificate",
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/noc_certificate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        const formattedData = decrypted.Data.Records.map((record) => ({
          value: record.purpose,
          label: record.purpose,
          id: record.purpose_id,
          originalData: record,
        }));
        setResidentialPurposes(formattedData);
      }
    } catch (error) {
      console.error("Error fetching Residential Certificate purposes:", error);
    } finally {
      setLoadingResidentialPurposes(false);
    }
  }, [token, P_id]);
  const fetchForwardingPurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingForwardingPurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        certificate_type: "Forwarding of Application",
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/noc_certificate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        const formattedData = decrypted.Data.Records.map((record) => ({
          value: record.purpose,
          label: record.purpose,
          id: record.purpose_id,
          originalData: record,
        }));
        setForwardingPurposes(formattedData);
      }
    } catch (error) {
      console.error("Error fetching Forwarding Application purposes:", error);
    } finally {
      setLoadingForwardingPurposes(false);
    }
  }, [token, P_id]);

  const fetchPassportOptions = useCallback(
    async (purpose) => {
      if (!token || !P_id || !purpose) return;

      setLoadingPassportOptions(true);
      try {
        const jwtToken = Cookies.get("HRToken");
        const payload = {
          token: token,
          P_id: P_id,
          purpose: purpose,
        };

        const encrypted = await encryptPayloadForGo(payload);

        const res = await fetch(`${HostName}/noc_certificate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encrypted }),
        });

        const json = await res.json();
        const decrypted = await decryptData(json.Data);

        if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
          const formattedData = decrypted.Data.Records.map((record) => ({
            value: record.additional_option,
            label: record.additional_option,
          }));
          setPassportOptions(formattedData);
        }
      } catch (error) {
        console.error("Error fetching Passport options:", error);
      } finally {
        setLoadingPassportOptions(false);
      }
    },
    [token, P_id],
  );
  const fetchReferenceNumbers = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingReferences(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        employee_id: employeeId,
        status: "Completed", // Filter for completed intimations
      };

      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/noc_completed_intimations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted?.Data?.Records && Array.isArray(decrypted.Data.Records)) {
        const formattedData = decrypted.Data.Records.map((record) => ({
          value: record.reference_no,
          label: `${record.reference_no} - ${record.post_name || "N/A"}`,
          originalData: record,
        }));
        setReferenceOptions(formattedData);
      } else {
        setReferenceOptions([]);
      }
    } catch (error) {
      console.error("Error fetching Reference Numbers:", error);
      setReferenceOptions([]);
    } finally {
      setLoadingReferences(false);
    }
  }, [token, P_id, employeeId]);
  
  useEffect(() => {
    if (
      formData.typeOfCertificate === "Forwarding of Application" &&
      formData.certificateType !== "Intimation" &&
      token &&
      P_id
    ) {
      fetchReferenceNumbers();
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    token,
    P_id,
    fetchReferenceNumbers,
  ]);

  useEffect(() => {
    const empIdFromCookies = Cookies.get("EmpId");
    if (empIdFromCookies) {
      setEmployeeId(empIdFromCookies);
    }

    const sessionId = Cookies.get("session_id");
    if (sessionId) {
      setP_id(sessionId);
    } else {
      setP_id("e179887b-559c-4aa3-822d-9c9ff51889a4");
    }
  }, []);
  useEffect(() => {
    if (token && P_id && !taskId) {
      fetchCertificateTypes();
    }
  }, [token, P_id, fetchCertificateTypes, taskId]);

  useEffect(() => {
    if (formData.typeOfCertificate === "Service Certificate" && token && P_id) {
      fetchServicePurposes();
    }
  }, [formData.typeOfCertificate, token, P_id, fetchServicePurposes]);
  useEffect(() => {
    if (
      formData.typeOfCertificate === "Residential Certificate" &&
      token &&
      P_id
    ) {
      fetchResidentialPurposes();
    }
  }, [formData.typeOfCertificate, token, P_id, fetchResidentialPurposes]);
  useEffect(() => {
    if (
      formData.typeOfCertificate === "Forwarding of Application" &&
      token &&
      P_id
    ) {
      fetchForwardingPurposes();
    }
  }, [formData.typeOfCertificate, token, P_id, fetchForwardingPurposes]);
  useEffect(() => {
    if (
      formData.typeOfCertificate === "No Objection / Identity Certificate" &&
      formData.certificateType === "Passport" &&
      token &&
      P_id
    ) {
      fetchPassportOptions("Passport");
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    token,
    P_id,
    fetchPassportOptions,
  ]);

  useEffect(() => {
    const loadAddressIfNeeded = async () => {
      if (
        formData.typeOfCertificate === "Residential Certificate" &&
        (!formData.residential_address ||
          formData.residential_address === "") &&
        employeeId &&
        token &&
        P_id &&
        !addressFetchedRef.current // ✅ Check ref
      ) {
        addressFetchedRef.current = true; // ✅ Mark as fetched

        const addressData = await fetchResidentialAddress();
        if (addressData) {
          const formattedAddress = formatAddress(addressData);
          if (formattedAddress) {
            const syntheticEvent = {
              target: {
                name: "residential_address",
                value: formattedAddress,
              },
            };
            onFormChange(syntheticEvent);
          }
        }
      }
    };

    loadAddressIfNeeded();
  }, [
    formData.typeOfCertificate,
    formData.residential_address,
    employeeId,
    token,
    P_id,
    fetchResidentialAddress,
    onFormChange,
  ]);
  const handleCertificateTypeChange = (selected) => {
    const value = selected?.value ?? "";
    const id = selected?.id ?? "";
    const originalData = selected?.originalData ?? {};

    if (originalData.certificate_id) {
      const certIdEvent = {
        target: {
          name: "certificateId",
          value: originalData.certificate_id,
        },
      };
      onFormChange(certIdEvent);
    }

    if (id) {
      const purposeIdEvent = {
        target: {
          name: "purposeId",
          value: id,
        },
      };
      onFormChange(purposeIdEvent);
    }

    handleDropdownChange("certificateType", selected);
  };

  const handleCountryChange = (e) => {
    onFormChange(e);
  };

  const handleStateChange = (e) => {
    onFormChange(e);
  };

  const handleCityChange = (e) => {
    onFormChange(e);
  };

  const handlePurposeChange = (e) => {
    onFormChange(e);
  };

  const handleTypeOfCertificateChange = (selected) => {
    addressFetchedRef.current = false; // ✅ Reset ref here
    if (triggerDocumentMove) {
      triggerDocumentMove();
    }
    const resetFields = {
      certificateType: "",
      forwardingOption: "",
      residentialAddress: "",
      residentialPurpose: "",
      residingWith: [],
      residentialCertification: false,
      passportType: "",
      passportNumber: "",
      passportIssueDate: "",
      passportTillDate: "",
      dependants: [],
      is_declaration: false,
      nocDeclaration: [],
      referenceNo: "", // Reset reference number too
    };

    Object.keys(resetFields).forEach((field) => {
      const resetEvent = {
        target: {
          name: field,
          value: resetFields[field],
        },
      };
      onFormChange(resetEvent);
      if (autoPopulatedFields.has(field)) {
        const newSet = new Set(autoPopulatedFields);
        newSet.delete(field);
        setAutoPopulatedFields(newSet);
      }
    });

    handleDropdownChange("typeOfCertificate", selected);
  };

  const handleDependantsChange = useCallback(
    (data) => {
      onFormChange({
        target: {
          name: "dependants",
          value: data, // DO NOT FILTER HERE
        },
      });
    },
    [onFormChange],
  );
  const tableColumns = [
    {
      key: "postName",
      label: "Post Name",
    },
    {
      key: "fromDate",
      label: "From Date",
    },
    {
      key: "toDate",
      label: "To Date",
    },
  ];
  if (loading && !apiData) {
    return (
      <Box p={3} sx={{ textAlign: "center" }}>
        <Typography variant="body1">Loading certificate details...</Typography>
      </Box>
    );
  }
  if (error) {
    return (
      <Box p={3} sx={{ color: "error.main" }}>
        <Typography variant="body1">Error: {error}</Typography>
      </Box>
    );
  }
  const isTaskMode = !!taskId;
  const getTodayDateString = () => {
    return new Date().toISOString().split("T")[0];
  };

  return (
    <>
      <div style={gridRowStyle}>
        {/* Type of Certificate */}
        {isTaskMode && apiData ? (
          <TextField
            label="Type of Certificate"
            value={apiData.certificate_type_name || ""}
            fullWidth
            required
            InputProps={{ readOnly: true }}
          />
        ) : (
          <Dropdown
            label="Type of Certificate"
            options={certificateTypes}
            value={formData.typeOfCertificate || ""}
            onChange={handleTypeOfCertificateChange}
            fullWidth
            required
            error={!!fieldErrors.typeOfCertificate}
            helperText={fieldErrors.typeOfCertificate}
            isLoading={loadingCertificateTypes}
            placeholder="Select certificate type..."
            {...getFieldProps("typeOfCertificate", true)}
            InputProps={{ readOnly: true }}
          />
        )}

        {/* Purpose */}
        {isTaskMode && apiData ? (
          <TextField
            label="Purpose"
            value={apiData.purpose_name || ""}
            fullWidth
            required
            InputProps={{ readOnly: true }}
          />
        ) : (
          <>
            {/* Certificates Dropdown (hidden for forwarding) */}
            {formData.typeOfCertificate !== "Forwarding of Application" &&
              formData.typeOfCertificate !== "Residential Certificate" &&
              formData.typeOfCertificate ===
                "No Objection / Identity Certificate" && (
                <Dropdown
                  label="Purpose *"
                  options={nocPurposes}
                  value={formData.certificateType || ""}
                  onChange={handleCertificateTypeChange}
                  fullWidth
                  required
                  error={!!fieldErrors.certificateType}
                  helperText={fieldErrors.certificateType}
                  isLoading={loadingNocPurposes}
                  placeholder="Select purpose..."
                  {...getFieldProps("certificateType", true)}
                />
              )}

            {formData.typeOfCertificate === "Forwarding of Application" && (
              <Dropdown
                label="Purpose *"
                options={forwardingPurposes}
                value={formData.certificateType || ""}
                onChange={(selected) => handleCertificateTypeChange(selected)}
                fullWidth
                required
                error={!!fieldErrors.certificateType}
                helperText={fieldErrors.certificateType}
                isLoading={loadingForwardingPurposes}
                placeholder="Select purpose..."
                {...getFieldProps("certificateType", true)}
              />
            )}

            {/* Service Certificate Purpose Dropdown */}
            {formData.typeOfCertificate === "Service Certificate" && (
              <Dropdown
                label="Purpose *"
                options={servicePurposes}
                value={formData.certificateType || ""}
                onChange={(selected) => handleCertificateTypeChange(selected)}
                fullWidth
                required
                error={!!fieldErrors.certificateType}
                helperText={fieldErrors.certificateType}
                isLoading={loadingServicePurposes}
                placeholder="Select purpose..."
                {...getFieldProps("certificateType", true)}
              />
            )}

            {formData.typeOfCertificate === "Residential Certificate" && (
              <Dropdown
                label="Purpose *"
                options={residentialPurposes}
                value={formData.certificateType || ""}
                onChange={(selected) => {
                  handleCertificateTypeChange(selected);
                  const resetEvent = {
                    target: {
                      name: "dependants",
                      value: [],
                    },
                  };
                  onFormChange(resetEvent);
                }}
                fullWidth
                required
                error={!!fieldErrors.certificateType}
                helperText={fieldErrors.certificateType}
                isLoading={loadingResidentialPurposes}
                placeholder="Select purpose..."
                {...getFieldProps("certificateType", true)}
              />
            )}
          </>
        )}

        {/* Reference Number: Moved to Top Row */}
        {formData.typeOfCertificate === "Forwarding of Application" &&
          formData.certificateType !== "Intimation" && (
            <Dropdown
              label="Reference Number *"
              options={referenceOptions}
              value={formData.referenceNo || formData.reference_no || ""}
              onChange={(selected) => {
                handleDropdownChange("referenceNo", selected);
              }}
              fullWidth
              required
              error={!!fieldErrors.referenceNo && !formData.referenceNo}
              helperText={fieldErrors.referenceNo}
              isLoading={loadingReferences}
              placeholder={
                loadingReferences ? "Loading..." : "Select Reference Number"
              }
              {...getFieldProps("referenceNo", true)}
            />
          )}

        {/* Others field */}
        {((formData.typeOfCertificate === "Service Certificate" &&
          formData.certificateType === "Others") ||
          (formData.typeOfCertificate === "Residential Certificate" &&
            formData.certificateType === "Others") ||
          (formData.typeOfCertificate ===
            "No Objection / Identity Certificate" &&
            formData.certificateType === "Others")) && (
          <TextField
            label="Others"
            name="others"
            value={formData.others || ""}
            onChange={handleChange}
            fullWidth
            required
            {...getFieldProps("others")}
          />
        )}

        {/* ... Passport Dropdown logic ... */}
        {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
          formData.certificateType === "Passport" && (
            <Dropdownwithfetch
              label="NOC Passport for "
              options={passportOptions}
              value={formData.passportType || ""}
              onChange={(selected) => {
                handleDropdownChange("passportType", selected);

                if (selected?.value === "New") {
                  const resetEvents = [
                    { name: "passportNumber", value: "" },
                    { name: "passportIssueDate", value: "" },
                    { name: "passportTillDate", value: "" },
                  ];

                  resetEvents.forEach((field) => {
                    const resetEvent = {
                      target: {
                        name: field.name,
                        value: field.value,
                      },
                    };
                    onFormChange(resetEvent);
                  });
                }
              }}
              fullWidth
              required
              error={!!fieldErrors.passportType}
              helperText={fieldErrors.passportType}
              isLoading={loadingPassportOptions}
              placeholder="Select passport type..."
              {...getFieldProps("passportType", true)}
            />
          )}

        {/* Show passport fields only when selected type requires it */}
        {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
          formData.certificateType === "Passport" &&
          ["Additional Booklet", "Renewal", "Others"].includes(
            formData.passportType,
          ) && (
            <>
              <TextField
                label="Passport Number"
                name="passportNumber"
                value={formData.passportNumber || ""}
                onChange={handleChange}
                fullWidth
                required
                error={!!fieldErrors.passportNumber}
                helperText={fieldErrors.passportNumber}
                {...getFieldProps("passportNumber")}
              />

              <DatePickerField
                type="date"
                label="Issued Date"
                name="passportIssueDate"
                value={formData.passportIssueDate || ""}
                onChange={handleChange}
                required
                error={!!fieldErrors.passportIssueDate}
                helperText={fieldErrors.passportIssueDate}
                {...getFieldProps("passportIssueDate")}
              />

              <DatePickerField
                type="date"
                label="Valid Till"
                name="passportTillDate"
                value={formData.passportTillDate || ""}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  inputProps: {
                    min: getTodayDateString(),
                  },
                  ...getFieldProps("passportTillDate").InputProps,
                }}
                required
                error={!!fieldErrors.passportTillDate}
                helperText={fieldErrors.passportTillDate}
              />
            </>
          )}
      </div>

      {/* ... Higher Studies Logic ... */}
      {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
        formData.certificateType === "Higher Studies" && (
          <div
            style={{
              gridColumn: "1 / -1",
              border: "1px solid #ddd",
              padding: "20px",
              borderRadius: "8px",
              marginTop: "16px",
            }}
          >
            <h3 style={{ marginBottom: "25px" }}>Higher Studies Details</h3>

            {/* Type of Study (The Master Toggle) */}
            <div style={gridRowStyle}>
              <Autocomplete
                options={[
                  { value: "Programme", label: "Programme" },
                  { value: "Course", label: "Course" },
                ]}
                value={
                  [
                    { value: "Programme", label: "Programme" },
                    { value: "Course", label: "Course" },
                  ].find((opt) => opt.value === formData.higher_studies_type) ||
                  null
                }
                onChange={(e, newValue) => {
                  onFormChange({
                    target: {
                      name: "higher_studies_type",
                      value: newValue?.value || "",
                    },
                  });
                }}
                disableClearable
                fullWidth
                renderInput={(params) => (
                  <TextField {...params} label="Type of Study *" required />
                )}
              />
            </div>

            {/* ... Rest of Higher Studies Fields ... */}
            {formData.higher_studies_type === "Programme" && (
              <>
                <div style={gridRowStyle}>
                  <TextField
                    label="Name of the Programme"
                    name="name_programme"
                    value={formData.name_programme || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                  />
                  <Autocomplete
                    options={modeOfStudyOptions}
                    value={
                      modeOfStudyOptions.find(
                        (opt) => opt.value === formData.mode_of_study,
                      ) || null
                    }
                    onChange={(e, newValue) =>
                      onFormChange({
                        target: {
                          name: "mode_of_study",
                          value: newValue?.value || "",
                        },
                      })
                    }
                    fullWidth
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Type of Programme *"
                        required
                      />
                    )}
                  />
                  <Autocomplete
                    options={[
                      { value: "Online", label: "Online" },
                      { value: "Offline", label: "Offline" },
                      { value: "Both", label: "Both" },
                    ]}
                    value={
                      [
                        { value: "Online", label: "Online" },
                        { value: "Offline", label: "Offline" },
                        { value: "Both", label: "Both" },
                      ].find(
                        (opt) => opt.value === formData.program_delivery_mode,
                      ) || null
                    }
                    onChange={(e, newValue) =>
                      onFormChange({
                        target: {
                          name: "program_delivery_mode",
                          value: newValue?.value || "",
                        },
                      })
                    }
                    fullWidth
                    renderInput={(params) => (
                      <TextField {...params} label="Mode of Study *" required />
                    )}
                  />
                  <TextField
                    label="Duration in Years"
                    name="duration"
                    type="number"
                    value={formData.duration || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                  />
                </div>
                <div style={gridRowStyle}>
                  <TextField
                    label="Name of University / Institute"
                    name="university_name"
                    value={formData.university_name || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                  />
                  <TextField
                    label="Academic Year"
                    name="academic_year"
                    value={formData.academic_year || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                  />
                  <TextField
                    type="month"
                    label="Start of the Programme"
                    name="start_of_program"
                    value={formData.start_of_program || ""}
                    onChange={handleChange}
                    InputLabelProps={{ shrink: true }}
                    fullWidth
                    required
                  />
                </div>
              </>
            )}

            {formData.higher_studies_type === "Course" && (
              <div style={gridRowStyle}>
                <TextField
                  label="Name of the Course"
                  name="course_name"
                  value={formData.course_name || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                />
                <TextField
                  label="Name of University / Institute"
                  name="university_name"
                  value={formData.university_name || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                />
                <Autocomplete
                  options={[
                    { value: "Online", label: "Online" },
                    { value: "Offline", label: "Offline" },
                    { value: "Both", label: "Both" },
                  ]}
                  value={
                    [
                      { value: "Online", label: "Online" },
                      { value: "Offline", label: "Offline" },
                      { value: "Both", label: "Both" },
                    ].find(
                      (opt) => opt.value === formData.course_delivery_mode,
                    ) || null
                  }
                  onChange={(e, newValue) =>
                    onFormChange({
                      target: {
                        name: "course_delivery_mode",
                        value: newValue?.value || "",
                      },
                    })
                  }
                  fullWidth
                  renderInput={(params) => (
                    <TextField {...params} label="Mode of Study *" required />
                  )}
                />
                <TextField
                  label="Duration (in Hours)"
                  name="duration_hours"
                  type="number"
                  value={formData.duration_hours || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                />
              </div>
            )}
          </div>
        )}

      {/* ... Outside Assignment ... */}
      {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
        formData.certificateType === "Outside Assignment" && (
          <>
            <div
              style={{
                gridColumn: "1 / -1",
                border: "1px solid #ddd",
                padding: "20px",
                borderRadius: "8px",
                marginTop: "16px",
                marginBottom: "16px",
              }}
            >
              <h3 style={{ marginBottom: "25px", marginTop: "-5px" }}>
                Outside Assignment Details
              </h3>

              {/* First Row: 4 fields */}
              <div style={gridRowStyle}>
                <TextField
                  label="Name of the Institution / Organisation"
                  name="institution_name"
                  value={formData.institution_name || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.institution_name}
                  helperText={fieldErrors.institution_name}
                  {...getFieldProps("institution_name")}
                />

                <TextField
                  label="Address of Institution / Organisation"
                  name="institution_address"
                  value={formData.institution_address || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.institution_address}
                  helperText={fieldErrors.institution_address}
                  {...getFieldProps("institution_address")}
                />

                <TextField
                  label="Post Name"
                  name="post_name"
                  value={formData.post_name || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.post_name}
                  helperText={fieldErrors.post_name}
                  {...getFieldProps("post_name")}
                />

                <TextField
                  label="Duration"
                  name="duration"
                  value={formData.duration || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.duration}
                  helperText={fieldErrors.duration}
                  {...getFieldProps("duration")}
                />
              </div>

              {/* Second Row: 2 date fields + Honorarium section */}
              <div style={gridRowStyle}>
                <DateWithNextDayConstraint
                  fromDateName="from_date"
                  toDateName="to_date"
                  fromDateLabel="From Date"
                  toDateLabel="To Date"
                  formData={formData}
                  onFormChange={onFormChange}
                  fieldErrors={fieldErrors}
                  required
                />

                {/* Honorarium Radio Buttons - Takes remaining 2 columns */}
                <div
                  style={{
                    gridColumn: "span 2",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      mb: 1,
                      fontSize: "0.875rem",
                      color: "rgba(0, 0, 0, 0.6)",
                    }}
                  >
                    Is Honorarium / Monetary benefit *
                  </Typography>

                  <div
                    style={{
                      display: "flex",
                      gap: "30px",
                      alignItems: "center",
                    }}
                  >
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={
                            formData.is_honorarium === "Yes" ||
                            formData.is_honorarium === true ||
                            formData.is_honorarium === 1 ||
                            formData.is_honorarium === "1"
                          }
                          onChange={(e) => {
                            const newValue = e.target.checked ? "Yes" : "No";
                            const syntheticEvent = {
                              target: {
                                name: "is_honorarium",
                                value: newValue,
                              },
                            };
                            onFormChange(syntheticEvent);
                            if (newValue === "No") {
                              onFormChange({
                                target: {
                                  name: "honorariumDetails",
                                  value: "",
                                },
                              });
                            }
                          }}
                          sx={{
                            "&.Mui-checked": {
                              color: "#1976d2",
                            },
                          }}
                        />
                      }
                      label={
                        <Typography variant="body1" sx={{ fontWeight: 500 }}>
                          Yes
                        </Typography>
                      }
                    />

                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={
                            formData.is_honorarium === "No" ||
                            formData.is_honorarium === false ||
                            formData.is_honorarium === 0 ||
                            formData.is_honorarium === "0"
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              onFormChange({
                                target: { name: "is_honorarium", value: "No" },
                              });
                              onFormChange({
                                target: {
                                  name: "honorariumDetails",
                                  value: "",
                                },
                              });
                            }
                          }}
                          sx={{ "&.Mui-checked": { color: "#1976d2" } }}
                        />
                      }
                      label={
                        <Typography variant="body1" sx={{ fontWeight: 500 }}>
                          No
                        </Typography>
                      }
                    />
                  </div>

                  {/* Show error if required but not selected */}
                  {fieldErrors.is_honorarium && (
                    <Typography
                      variant="caption"
                      color="error"
                      sx={{ display: "block", mt: 1 }}
                    >
                      {fieldErrors.is_honorarium}
                    </Typography>
                  )}
                </div>
              </div>

              {/* Conditional Honorarium Details Field - Full Width */}
              {(formData.is_honorarium === "Yes" ||
                formData.is_honorarium === true ||
                formData.is_honorarium === 1 ||
                formData.is_honorarium === "1") && (
                <div style={{ marginTop: "20px" }}>
                  <TextField
                    label="Please Specify the Details of Honorarium / Monetary benefit"
                    name="honorariumDetails"
                    value={formData.honorariumDetails || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                    multiline
                    rows={2}
                    error={!!fieldErrors.honorariumDetails}
                    helperText={fieldErrors.honorariumDetails}
                    {...getFieldProps("honorariumDetails")}
                  />
                </div>
              )}
            </div>
          </>
        )}

      {/* Visa Section */}
      {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
        formData.certificateType === "Visa" && (
          <>
            <div
              style={{
                gridColumn: "1 / -1",
                border: "1px solid #ddd",
                padding: "20px",
                borderRadius: "8px",
                marginTop: "16px",
                marginBottom: "16px",
              }}
            >
              <h3 style={{ marginBottom: "25px", marginTop: "-5px" }}>
                Passport/Visa Details
              </h3>
              {/* ... Visa form fields ... */}
              <div style={gridRowStyle}>
                <TextField
                  label="Passport Number"
                  name="passport_number"
                  value={formData.passport_number || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.passport_number}
                  helperText={fieldErrors.passport_number}
                  {...getFieldProps("passport_number")}
                />
                <DatePickerField
                  type="date"
                  label="Issued Date"
                  name="issued_date"
                  value={formData.issued_date || ""}
                  onChange={handleChange}
                  required
                  error={!!fieldErrors.issued_date}
                  helperText={fieldErrors.issued_date}
                  {...getFieldProps("issued_date")}
                />
                <DatePickerField
                  type="date"
                  label="Valid Till"
                  name="valid_till"
                  value={formData.valid_till || ""}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    inputProps: { min: getTodayDateString() },
                    ...getFieldProps("valid_till").InputProps,
                  }}
                  required
                  error={!!fieldErrors.valid_till}
                  helperText={fieldErrors.valid_till}
                />
                <DatePickerField
                  type="date"
                  label="From Date"
                  name="visit_from_date"
                  value={formData.visit_from_date || ""}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  required
                  error={!!fieldErrors.visit_from_date}
                  helperText={fieldErrors.visit_from_date}
                  {...getFieldProps("visit_from_date")}
                />
                <DatePickerField
                  type="date"
                  label="To Date"
                  name="visit_to_date"
                  value={formData.visit_to_date || ""}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    inputProps: { min: getTodayDateString() },
                    ...getFieldProps("visit_to_date").InputProps,
                  }}
                  required
                  error={!!fieldErrors.visit_to_date}
                  helperText={fieldErrors.visit_to_date}
                />
                <CountryDropdown
                  value={formData.country || ""}
                  required
                  onChange={handleCountryChange}
                  error={!!fieldErrors.country}
                  helperText={fieldErrors.country}
                  disabled={shouldBeReadOnly("country")}
                />
                {formData.countrycode ? (
                  <StateSelect
                    value={formData.state || ""}
                    required
                    countrycode={formData.countrycode}
                    onChange={handleStateChange}
                    error={!!fieldErrors.state}
                    helperText={fieldErrors.state}
                    disabled={shouldBeReadOnly("state")}
                  />
                ) : (
                  <TextField
                    label="State *"
                    value={formData.state || ""}
                    fullWidth
                    InputProps={{ readOnly: true }}
                  />
                )}
                {formData.countrycode && formData.stateid ? (
                  <CitySelect
                    value={formData.city || ""}
                    required
                    countrycode={formData.countrycode}
                    stateid={formData.stateid || ""}
                    stateName={formData.state || ""}
                    onChange={handleCityChange}
                    error={!!fieldErrors.city}
                    helperText={fieldErrors.city}
                    disabled={shouldBeReadOnly("city")}
                  />
                ) : (
                  <TextField
                    label="City *"
                    value={formData.city || ""}
                    fullWidth
                    InputProps={{ readOnly: true }}
                  />
                )}
                <PurposeOfVisitSelect
                  value={formData.purpose_of_visit || ""}
                  onChange={handlePurposeChange}
                  error={!!fieldErrors.purpose_of_visit}
                  helperText={fieldErrors.purpose_of_visit}
                  disabled={shouldBeReadOnly("purpose_of_visit")}
                  required
                />
                <Dropdownwithfetch
                  label="Financial Assistance"
                  options={financialAssistanceOptions}
                  value={formData.financialassistance || ""}
                  onChange={(selected) => {
                    const syntheticEvent = {
                      target: {
                        name: "financialassistance",
                        value: selected?.value || "",
                        selectedOption: selected,
                      },
                    };
                    onFormChange(syntheticEvent);
                  }}
                  required
                  error={!!fieldErrors.financialassistance}
                  helperText={fieldErrors.financialassistance}
                  placeholder="Select option..."
                  sx={{ flex: 1 }}
                  isLoading={loadingFinancialAssistance}
                  {...getFieldProps("financialassistance", true)}
                />
                {formData.financialassistance ===
                  "With Financial Assistance" && (
                  <Dropdownwithfetch
                    label="Financial Assistance Details"
                    options={financialDetailsOptions}
                    value={formData.financialDetails || ""}
                    onChange={(selected) =>
                      handleDropdownChange("financialDetails", selected)
                    }
                    required
                    error={!!fieldErrors.financialDetails}
                    helperText={fieldErrors.financialDetails}
                    fullWidth
                    isLoading={loadingFinancialDetails}
                    placeholder="Select financial assistance details..."
                    {...getFieldProps("financialDetails", true)}
                  />
                )}
                {formData.financialDetails === "Others" && (
                  <TextField
                    label="Others Remarks"
                    name="financialDetailsremarks"
                    value={formData.financialDetailsremarks || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                    error={!!fieldErrors.financialDetailsremarks}
                    helperText={fieldErrors.financialDetailsremarks}
                    placeholder="Enter details of other financial assistance..."
                    {...getFieldProps("financialDetailsremarks")}
                  />
                )}
              </div>
            </div>
          </>
        )}

      {/* Residential Cert */}
      {formData.typeOfCertificate === "Residential Certificate" && (
        <div
          style={{
            gridColumn: "1 / -1",
            marginTop: "20px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(250px, 1fr))",
              gap: "18px",
              width: "208%",
            }}
          >
            <div style={{ gridColumn: "span 2" }}>
              <TextField
                label="Residential Address"
                name="residential_address"
                value={formData.residential_address || ""}
                onChange={handleChange}
                required
                fullWidth
                InputProps={{
                  readOnly: true,
                  endAdornment: isLoadingAddress ? (
                    <span style={{ color: "#666", fontSize: "12px" }}>
                      Loading...
                    </span>
                  ) : null,
                }}
                error={!!fieldErrors.residential_address}
                placeholder={
                  isLoadingAddress
                    ? "Fetching address..."
                    : "Address will be auto-filled"
                }
              />
              <Typography
                variant="caption"
                color="textSecondary"
                sx={{
                  display: "block",
                  mt: 0.5,
                  ml: 0.5,
                  fontSize: "0.75rem",
                  fontStyle: "italic",
                  color: "#e60b0bff",
                }}
              >
                Note: If any changes to address, kindly modify through Profile
                correction in workflow.
              </Typography>
            </div>
          </div>
        </div>
      )}

      {formData.typeOfCertificate === "Residential Certificate" && (
        <div
          style={{
            gridColumn: "1 / -1",
            border: "1px solid #ddd",
            padding: "20px",
            borderRadius: "8px",
            marginTop: "20px",
          }}
        >
          <DependantDetailsGrid
            dependants={formData.dependants || []}
            apiDependantData={apiData} // Pass the full apiData
            onChange={handleDependantsChange}
            employeeid={employeeId}
            token={token}
            P_id={P_id}
          />
        </div>
      )}

      {/* Service Certificate - School Admission Section */}
      {formData.typeOfCertificate === "Service Certificate" &&
        formData.certificateType === "School Admission" && (
          <>
            <div
              style={{
                gridColumn: "1 / -1",
                border: "1px solid #ddd",
                padding: "20px",
                borderRadius: "8px",
                marginTop: "16px",
                marginBottom: "16px",
              }}
            >
              <h3 style={{ marginBottom: "25px", marginTop: "-5px" }}>
                School Admission Details
              </h3>

              <div style={gridRowStyle}>
                <Dropdownwithfetch
                  label="Dependent Name *"
                  options={dependentNameOptions}
                  value={formData.dependent_name || ""}
                  onChange={(selected) => {
                    if (selected?.value && !selected.disabled) {
                      handleDropdownChange("dependent_name", selected);

                      if (selected.rawData) {
                        const dependentInfoEvent = {
                          target: {
                            name: "selectedDependentData",
                            value: selected.rawData,
                          },
                        };
                        onFormChange(dependentInfoEvent);
                      }
                    }
                  }}
                  fullWidth
                  required
                  error={!!fieldErrors.dependent_name}
                  helperText={fieldErrors.dependent_name}
                  isLoading={loadingDependentNames}
                  placeholder={
                    loadingDependentNames
                      ? "Loading dependent names..."
                      : "Select a dependent..."
                  }
                  {...getFieldProps("dependent_name", true)}
                />

                <TextField
                  label="School Name"
                  name="school_name"
                  value={formData.school_name || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.school_name}
                  helperText={fieldErrors.school_name}
                  {...getFieldProps("school_name")}
                />

                <TextField
                  label="School Address"
                  name="school_address"
                  value={formData.school_address || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.school_address}
                  helperText={fieldErrors.school_address}
                  {...getFieldProps("school_address")}
                />

                <TextField
                  label="Academic Year"
                  name="academic_year"
                  value={formData.academic_year || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.academic_year}
                  helperText={fieldErrors.academic_year}
                  {...getFieldProps("academic_year")}
                />
              </div>
            </div>
          </>
        )}

      {/* Forwarding/Intimation Details Section */}
      {formData.typeOfCertificate === "Forwarding of Application" && (
        <>
          {/* --- Logic for Intimation Type (Creating the Ref No) --- */}
          {formData.certificateType === "Intimation" && (
            <div
              style={{
                marginTop: "20px",
                padding: "20px",
                border: "1px solid #e0e0e0",
                borderRadius: "8px",
              }}
            >
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, mb: 3, color: "#333" }}
              >
                Additional Documents Required
              </Typography>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.is_service_certificate_needed || false}
                    onChange={(e) => {
                      const syntheticEvent = {
                        target: {
                          name: "is_service_certificate_needed",
                          value: e.target.checked,
                        },
                      };
                      onFormChange(syntheticEvent);
                    }}
                  />
                }
                label={
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Service Certificate
                  </Typography>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.is_vigilance_certificate_needed || false}
                    onChange={(e) => {
                      const syntheticEvent = {
                        target: {
                          name: "is_vigilance_certificate_needed",
                          value: e.target.checked,
                        },
                      };
                      onFormChange(syntheticEvent);
                    }}
                  />
                }
                label={
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Vigilance Certificate
                  </Typography>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.is_noc_needed || false}
                    onChange={(e) => {
                      const syntheticEvent = {
                        target: {
                          name: "is_noc_needed",
                          value: e.target.checked,
                        },
                      };
                      onFormChange(syntheticEvent);
                    }}
                  />
                }
                label={
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    No Objection Certificate
                  </Typography>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.is_forward_by_email || false}
                    onChange={(e) => {
                      const syntheticEvent = {
                        target: {
                          name: "is_forward_by_email",
                          value: e.target.checked,
                        },
                      };
                      onFormChange(syntheticEvent);
                    }}
                  />
                }
                label={
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Application Forwarding (By Post/ Email)
                  </Typography>
                }
              />

              {/* Show vigilance certificate fields when checked (for intimation) */}
              {formData.is_vigilance_certificate_needed && (
                <div
                  style={{
                    marginTop: "20px",
                    padding: "20px",
                    border: "1px solid #d0d0d0",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                  }}
                >
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, mb: 2, color: "#333" }}
                  >
                    Additional Information for Vigilance Certificate
                  </Typography>

                  <div style={gridRowStyle}>
                    <TextField
                      label="No. of Applications Forwarded (Yearly)"
                      fullWidth
                      name="applicationsForwardedYearly"
                      value={formData.applicationsForwardedYearly || ""}
                      onChange={handleChange}
                      inputProps={{
                        inputMode: "numeric",
                        pattern: "[0-9]*",
                        maxLength: 3,
                      }}
                      {...getFieldProps("applicationsForwardedYearly")}
                    />

                    <TextField
                      label="No. of Training Programs (Last 2 yrs)"
                      fullWidth
                      name="trainingProgramsLastTwoYears"
                      value={formData.trainingProgramsLastTwoYears || ""}
                      onChange={handleChange}
                      inputProps={{
                        inputMode: "numeric",
                        pattern: "[0-9]*",
                        maxLength: 3,
                      }}
                      {...getFieldProps("trainingProgramsLastTwoYears")}
                    />
                    <TextField
                      label="Posh Training"
                      name="poshTrainingCompletedOn"
                      value={formData.poshTrainingCompletedOn || ""}
                      onChange={handleChange}
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />

                    <TextField
                      label="Previous IPR"
                      name="iprCompletedOn"
                      value={formData.iprCompletedOn || ""}
                      onChange={handleChange}
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Forwarding / Intimation Details Box */}
          <Box sx={sectionBoxStyle}>
            <Typography variant="h6" sx={sectionHeadingStyle}>
              Forwarding / Intimation Details
            </Typography>

            <div style={gridRowStyle}>
              <TextField
                label="Advertisement No"
                name="advertisement_no"
                value={formData.advertisement_no || ""}
                onChange={handleChange}
                fullWidth
                required
                error={!!fieldErrors.advertisement_no}
                helperText={fieldErrors.advertisement_no}
                {...getFieldProps("advertisement_no")}
              />

              <DatePickerField
                type="date"
                label="Advertisement Date"
                name="advertisement_date"
                value={formData.advertisement_date || ""}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
                required
                error={!!fieldErrors.advertisement_date}
                helperText={fieldErrors.advertisement_date}
                {...getFieldProps("advertisement_date")}
              />

              <TextField
                label="Name of the Post"
                name="post_name"
                value={formData.post_name || ""}
                onChange={handleChange}
                fullWidth
                required
                error={!!fieldErrors.post_name}
                helperText={fieldErrors.post_name}
                {...getFieldProps("post_name")}
              />

              <TextField
                label="Name of the Institution / Organisation"
                name="institution_name"
                value={formData.institution_name || ""}
                onChange={handleChange}
                fullWidth
                required
                error={!!fieldErrors.institution_name}
                helperText={fieldErrors.institution_name}
                {...getFieldProps("institution_name")}
              />
            </div>

            <div style={gridRowStyle}>
              <DatePickerField
                type="date"
                label="Last Date for Receipt of Application"
                name="last_date_for_application"
                value={formData.last_date_for_application || ""}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
                required
                error={!!fieldErrors.last_date_for_application}
                helperText={fieldErrors.last_date_for_application}
                {...getFieldProps("last_date_for_application")}
              />

              <TextField
                label="Details of Position Applied For"
                name="position_details"
                value={formData.position_details || ""}
                onChange={handleChange}
                fullWidth
                required
                error={!!fieldErrors.position_details}
                helperText={fieldErrors.position_details}
                {...getFieldProps("position_details")}
              />

              <Dropdownwithfetch
                label="Nature of Post Applied *"
                options={natureOfPostOptions}
                value={formData.nature_of_post_applied || ""}
                onChange={(selected) =>
                  handleDropdownChange("nature_of_post_applied", selected)
                }
                fullWidth
                required
                error={!!fieldErrors.nature_of_post_applied}
                helperText={fieldErrors.nature_of_post_applied}
                isLoading={loadingNatureOfPost}
                sx={{
                  "& .MuiInputBase-root": intimationDetailsLoaded
                    ? { backgroundColor: "#f5f5f5" }
                    : {},
                }}
                {...getFieldProps("nature_of_post_applied", true)}
              />

              <Dropdownwithfetch
                label="Post Applied Under *"
                options={postAppliedUnderOptions}
                value={formData.post_applied_under || ""}
                onChange={(selected) =>
                  handleDropdownChange("post_applied_under", selected)
                }
                fullWidth
                {...getFieldProps("post_applied_under", true)}
              />
            </div>
          </Box>

          {/* Previous Designation History Box */}
          <Box sx={sectionBoxStyle}>
            <Typography variant="h6" sx={sectionHeadingStyle}>
              Previous Designation History
            </Typography>

            {loadingDesignationHistory && !isTaskMode ? (
              <Typography variant="body2" sx={{ textAlign: "center", py: 3 }}>
                Loading designation history...
              </Typography>
            ) : tableData.length > 0 || apiDesignationHistory.length > 0 ? (
              <CommonDataTable
                columns={tableColumns}
                data={
                  tableData.length > 0
                    ? tableData
                    : apiDesignationHistory.map((item, index) => ({
                        id: index + 1,
                        postName: item["01_post"] || item.post || "-",
                        fromDate: item["02_from"] || item.from || "-",
                        toDate: item["03_to"] || item.to || "-",
                      }))
                }
                readOnly={true}
              />
            ) : (
              <Typography
                variant="body2"
                sx={{ textAlign: "center", py: 3, color: "text.secondary" }}
              >
                No previous designation history found.
              </Typography>
            )}
          </Box>
        </>
      )}
    </>
  );
};

export default CertificateDetails;