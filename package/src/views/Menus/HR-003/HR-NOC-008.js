/**
 * @fileoverview Certificate Details component for NOC form
 * Handles certificate type selection and conditional fields
 * @module CertificateDetails
 * @author Rovita
 * @date 02/01/2026
 * @lastmodifiedby Rakshana
 * @since 1.0.0
 * @version 1.0.1
 */

import React, { useState, useEffect, useCallback } from "react";
import TextField from "@mui/material/TextField";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import Divider from "@mui/material/Divider";
import Dropdown from "src/components/ui/Dropdown";
import CountryDropdown from "src/components/DropdownData/CountryMaster.js";
import StateSelect from "src/components/DropdownData/StateMaster.js";
import CitySelect from "src/components/DropdownData/CityMaster.js";
import PurposeOfVisitSelect from "src/components/DropdownData/PurposeofVisit.js";
import CommonDataTable from "src/components/ui/Table";
import DependantDetailsGrid from "src/components/Process/DependantDetailsGrid";
import DateWithNextDayConstraint from "src/components/ui/DateWithNextDayConstraint";
import DatePickerField from "src/components/ui/Date";

import Cookies from "js-cookie";
import { HostName } from "src/assets/host/Host";
import {
  Typography,
  Checkbox,
  FormControlLabel,
  Box,
  Grid,
  FormControl,
  Radio,
  RadioGroup,
} from "@mui/material";
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";

const CertificateDetails = ({
  formData,
  onFormChange,
  fieldErrors,
  triggerDocumentMove,
}) => {
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "academic_year") {
      e.target.value = value.replace(/\D/g, "");
    }
    if (name === "others") {
    }

    onFormChange(e);
  };
  const [employeeId, setEmployeeId] = useState("");
  const [token, setToken] = useState("HRFGVJISOVp1fncC"); // Default token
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
  const [referenceOptions, setReferenceOptions] = useState([]);
  const [loadingReferenceOptions, setLoadingReferenceOptions] = useState(false);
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
  const [loadingIntimationDetails, setLoadingIntimationDetails] =
    useState(false);
  const [intimationDetailsLoaded, setIntimationDetailsLoaded] = useState(false);
  const [originalDesignationHistory, setOriginalDesignationHistory] = useState(
    [],
  );
  const [certificateStatusMap, setCertificateStatusMap] = useState({});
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
          originalData: record, // Include the full record
        }));
        setCertificateTypes(formattedData);
        const certificateMap = {};
        decrypted.Data.Records.forEach((record) => {
          certificateMap[record.certificate_type] = {
            id: record.certificate_id,
            purpose: record.purpose,
            purpose_id: record.purpose_id,
          };
        });
      }
    } catch (error) {
      console.error("Error fetching certificate types:", error);
    } finally {
      setLoadingCertificateTypes(false);
    }
  }, [token, P_id]);

  const fetchNocPurposes = useCallback(
    async (certificateType) => {
      if (!token || !P_id) return;

      setLoadingNocPurposes(true);
      try {
        const jwtToken = Cookies.get("HRToken");
        const payload = {
          token: token,
          P_id: P_id,
          employee_id: employeeId, // Add employee_id to payload
          certificate_type: certificateType,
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
          const statusMap = {};

          const formattedData = decrypted.Data.Records.map((record) => {
            const purpose = record.purpose;
            const purposeId = record.purpose_id;
            const statusMessage = record.status_message;
            const taskStatusId = record.task_status_id;
            const hasPendingTask =
              statusMessage === "Save and Hold" || statusMessage === "Ongoing"|| record.status_message === "return";

            statusMap[purpose] = {
              hasPendingTask,
              statusMessage,
              taskStatusId,
            };

            return {
              value: purpose,
              label: purpose,
              id: purposeId,
              disabled: hasPendingTask, // Will be false if taskStatusId is 6
              originalData: record,
            };
          });

          setCertificateStatusMap((prev) => ({
            ...prev,
            [certificateType]: statusMap,
          }));

          setNocPurposes(formattedData);

          const disabledPurposes = formattedData.filter(
            (item) => item.disabled,
          );
          if (disabledPurposes.length > 0) {
            const disabledCount = disabledPurposes.length;
            const totalCount = formattedData.length;
          }
        }
      } catch (error) {
        console.error("Error fetching NOC purposes:", error);
        Swal.fire({
          title: "Error!",
          text: "Failed to load certificate purposes. Please try again.",
          icon: "error",
          confirmButtonText: "OK",
          confirmButtonColor: "#d33",
        });
      } finally {
        setLoadingNocPurposes(false);
      }
    },
    [token, P_id, employeeId],
  );

  const fetchServicePurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingServicePurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        employee_id: employeeId, // Add employee_id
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

        const statusMap = {};

        const formattedData = decrypted.Data.Records.map((record) => {
          const purpose = record.purpose;
          const hasPendingTask =
            record.status_message === "Save and Hold" ||
            record.status_message === "Ongoing" ||
             record.status_message === "return";

          statusMap[purpose] = {
            hasPendingTask,
            statusMessage: record.status_message,
            taskStatusId: record.task_status_id,
          };

          return {
            value: purpose,
            label: purpose,
            id: record.purpose_id,
            certificate_id: certificateId,
            disabled: hasPendingTask,
            originalData: { ...record, certificate_id: certificateId },
          };
        });

        setCertificateStatusMap((prev) => ({
          ...prev,
          "Service Certificate": statusMap,
        }));

        setServicePurposes(formattedData);
        const disabledPurposes = formattedData.filter((item) => item.disabled);
        if (disabledPurposes.length > 0) {
        }
      }
    } catch (error) {
      console.error("Error fetching Service Certificate purposes:", error);
    } finally {
      setLoadingServicePurposes(false);
    }
  }, [token, P_id, certificateTypes, employeeId]);

  const fetchResidentialPurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingResidentialPurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        employee_id: employeeId, // Add employee_id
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
        const statusMap = {};

        const formattedData = decrypted.Data.Records.map((record) => {
          const purpose = record.purpose;
          const hasPendingTask =
            record.status_message === "Save and Hold" ||
            record.status_message === "Ongoing" ||
 record.status_message === "return";
          statusMap[purpose] = {
            hasPendingTask,
            statusMessage: record.status_message,
            taskStatusId: record.task_status_id,
          };

          return {
            value: purpose,
            label: purpose,
            id: record.purpose_id,
            disabled: hasPendingTask,
            originalData: record,
          };
        });

        setCertificateStatusMap((prev) => ({
          ...prev,
          "Residential Certificate": statusMap,
        }));

        setResidentialPurposes(formattedData);
      }
    } catch (error) {
      console.error("Error fetching Residential Certificate purposes:", error);
    } finally {
      setLoadingResidentialPurposes(false);
    }
  }, [token, P_id, employeeId]);

  const fetchForwardingPurposes = useCallback(async () => {
    if (!token || !P_id) return;

    setLoadingForwardingPurposes(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        employee_id: employeeId, // Add employee_id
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
        const statusMap = {};

        const formattedData = decrypted.Data.Records.map((record) => {
          const purpose = record.purpose;
          const hasPendingTask =
            record.status_message === "Save and Hold" ||
            record.status_message === "Ongoing" ||
             record.status_message === "return";

          statusMap[purpose] = {
            hasPendingTask,
            statusMessage: record.status_message,
            taskStatusId: record.task_status_id,
          };

          return {
            value: purpose,
            label: purpose,
            id: record.purpose_id,
            disabled: hasPendingTask,
            originalData: record,
          };
        });

        setCertificateStatusMap((prev) => ({
          ...prev,
          "Forwarding of Application": statusMap,
        }));

        setForwardingPurposes(formattedData);
        const disabledPurposes = formattedData.filter((item) => item.disabled);
        if (disabledPurposes.length > 0) {
        }
      }
    } catch (error) {
      console.error("Error fetching Forwarding Application purposes:", error);
    } finally {
      setLoadingForwardingPurposes(false);
    }
  }, [token, P_id, employeeId]);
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

  useEffect(() => {
    const empIdFromCookies = Cookies.get("EmpId");
    if (empIdFromCookies) {
      setEmployeeId(empIdFromCookies);
    }
    const sessionId = Cookies.get("session_id");
    if (sessionId) {
      setP_id(sessionId);
    }
  }, []);
  useEffect(() => {
    if (token && P_id) {
      fetchCertificateTypes();
    }
  }, [token, P_id, fetchCertificateTypes]);
  useEffect(() => {
    if (
      formData.typeOfCertificate === "No Objection / Identity Certificate" &&
      token &&
      P_id
    ) {
      fetchNocPurposes("No Objection / Identity Certificate");
    }
  }, [formData.typeOfCertificate, token, P_id, fetchNocPurposes]);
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
        P_id
      ) {
        const addressData = await fetchResidentialAddress();
        if (addressData) {
          const formattedAddress = formatAddress(addressData);

          const syntheticEvent = {
            target: {
              name: "residential_address",
              value: formattedAddress,
            },
          };
          onFormChange(syntheticEvent);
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
  ]);

  const [dropdownsInitialized, setDropdownsInitialized] = useState(false);

  useEffect(() => {
    const updateDropdownsFromDraft = async () => {
      if (formData.typeOfCertificate && !dropdownsInitialized) {
        if (
          formData.typeOfCertificate === "No Objection / Identity Certificate"
        ) {
          await fetchNocPurposes("No Objection / Identity Certificate");
        } else if (formData.typeOfCertificate === "Service Certificate") {
          await fetchServicePurposes();
        } else if (formData.typeOfCertificate === "Residential Certificate") {
          await fetchResidentialPurposes();
        } else if (formData.typeOfCertificate === "Forwarding of Application") {
          await fetchForwardingPurposes();
        }

        setDropdownsInitialized(true);
      }
    };

    updateDropdownsFromDraft();
  }, [
    formData.typeOfCertificate,
    dropdownsInitialized,
    fetchNocPurposes,
    fetchServicePurposes,
    fetchResidentialPurposes,
    fetchForwardingPurposes,
  ]);

  const handleDropdownChange = (name, selected) => {
    const value = selected?.value ?? "";
    const syntheticEvent = {
      target: {
        name,
        value,
        selectedOption: selected,
      },
    };
    if (name === "typeOfCertificate") {
      const resetFields = [
        "certificateType",
        "certificateId",
        "purposeId",
        "passportType",
        "passportNumber",
        "passportIssueDate",
        "passportTillDate",
        "others",
      ];

      resetFields.forEach((field) => {
        const resetEvent = {
          target: {
            name: field,
            value: "",
          },
        };
        onFormChange(resetEvent);
      });
    }

    onFormChange(syntheticEvent);
  };

  const handleCertificateTypeChange = (selected) => {
    const value = selected?.value ?? "";
    const id = selected?.id ?? "";
    const originalData = selected?.originalData ?? {};
    if (selected?.disabled) {
      const certType = formData.typeOfCertificate;
      const statusInfo = certificateStatusMap[certType]?.[value];

      let title = "Task Pending!";
      let text = "This option is currently unavailable.";
      let icon = "error";

      if (statusInfo?.statusMessage) {
        if (statusInfo.statusMessage === "Save and Hold") {
          title = "Save and Hold Task Exists!";
          text =
            "There is a 'Save and Hold' task pending for this certificate type. Please complete or delete the existing task before applying for a new one.";
          icon = "warning";
        } else if (statusInfo.statusMessage === "Ongoing") {
          title = "Ongoing Task Exists!";
          text =
            "There is an ongoing task pending for this certificate type. Please complete the existing task before applying for a new one.";
          icon = "warning";
        }  else if (statusInfo.statusMessage === "return") {
          title = "Return Task Exists!";
          text =
            "There is an return task pending for this certificate type. Please complete the existing task before applying for a new one.";
          icon = "warning";
        }else {
          title = "Task in Progress!";
          text = `Cannot select this option. There is a ${statusInfo.statusMessage} task pending.`;
          icon = "info";
        }
      }

      Swal.fire({
        title: title,
        text: text,
        icon: icon,
        timer: 5000,
        showConfirmButton: true,
        confirmButtonText: "OK",
        confirmButtonColor: "#3085d6",
      });
      return;
    }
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
    const syntheticEvent = {
      target: {
        name: "certificateType",
        value,
        selectedOption: selected,
      },
    };

    onFormChange(syntheticEvent);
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
  useEffect(() => {
    if (tableData.length > 0) {
      const syntheticEvent = {
        target: {
          name: "previousDesignationHistory",
          value: tableData,
        },
      };
      onFormChange(syntheticEvent);
    }
  }, [tableData]);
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
        onFormChange(syntheticEvent);

        return decrypted.Data.Records;
      }

      return [];
    } catch (error) {
      console.error("Error fetching designation history:", error);
      return [];
    } finally {
      setLoadingDesignationHistory(false);
    }
  }, [employeeId, token, P_id]);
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
      if (employeeId && token && P_id) {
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
  }, [employeeId, token, P_id, fetchDesignationHistory, mapDesignationData]);
  const handleTypeOfCertificateChange = (selected) => {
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
      dependants: [], // Add this to clear dependants when certificate type changes
      is_declaration: false, // Add this to reset declaration
    };
    Object.keys(resetFields).forEach((field) => {
      const resetEvent = {
        target: {
          name: field,
          value: resetFields[field],
        },
      };
      onFormChange(resetEvent);
    });
    handleDropdownChange("typeOfCertificate", selected);
  };

  const handleDependantsChange = useCallback(
    (data) => {
      const syntheticEvent = {
        target: {
          name: "dependants",
          value: data,
        },
      };

      onFormChange(syntheticEvent);
    },
    [onFormChange],
  );
  const fetchReferenceNumbers = useCallback(async () => {
    if (!token || !P_id || !employeeId) return;

    setLoadingReferenceOptions(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const payload = {
        token: token,
        P_id: P_id,
        employeeid: employeeId,
      };

      const encrypted = await encryptPayloadForGo(payload);

      const res = await fetch(`${HostName}/noc_reference`, {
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
          value: record.reference_number,
          label: record.reference_number,
        }));
        setReferenceOptions(formattedData);
      } else {
        setReferenceOptions([]);
      }
    } catch (error) {
      console.error("Error fetching reference numbers:", error);
      setReferenceOptions([]);
    } finally {
      setLoadingReferenceOptions(false);
    }
  }, [token, P_id, employeeId]);
  useEffect(() => {
    if (employeeId && token && P_id) {
      fetchReferenceNumbers();
    }
  }, [employeeId, token, P_id, fetchReferenceNumbers]);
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
            .filter((item) => item.isactive === "1") // Only active items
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
            rawData: dependent, // Keep raw data for reference if needed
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
      formData.certificateType === "School Admission" && // ✅ Changed from certificateType to serviceOptions
      employeeId &&
      token &&
      P_id
    ) {
      fetchDependentNames();
    } else {
      setDependentNameOptions((prev) => (prev.length > 0 ? [] : prev));
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    employeeId,
    token,
    P_id,
    fetchDependentNames,
  ]);
  const fetchIntimationDetails = useCallback(
    async (orderNo) => {
      if (!token || !P_id || !orderNo) return;

      setLoadingIntimationDetails(true);
      try {
        const jwtToken = Cookies.get("HRToken");
        const payload = {
          token: token,
          P_id: P_id,
          order_no: orderNo,
        };

        const encrypted = await encryptPayloadForGo(payload);

        const res = await fetch(`${HostName}/noc_intimationdetails`, {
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
          decrypted?.Data?.Records &&
          Array.isArray(decrypted.Data.Records) &&
          decrypted.Data.Records.length > 0
        ) {
          const record = decrypted.Data.Records[0];
          const convertDate = (dateStr) => {
            if (!dateStr || dateStr === "NULL") return "";
            const [dd, mm, yyyy] = dateStr.split("-");
            return `${yyyy}-${mm}-${dd}`;
          };
          const fieldsToUpdate = {
            advertisement_no: record.advertisement_no || "",
            advertisement_date: convertDate(record.advertisement_date),
            post_name: record.post_name || "",
            institution_name: record.institution_name || "",
            last_date_for_application: convertDate(
              record.last_date_for_application,
            ),
            position_details: record.position_details || "",
            nature_of_post_applied: record.nature_of_post_applied || "",
            post_applied_under: record.post_applied_under || "",
            reference_no: record.reference_no || "",
          };
          Object.keys(fieldsToUpdate).forEach((field) => {
            const syntheticEvent = {
              target: {
                name: field,
                value: fieldsToUpdate[field],
              },
            };
            onFormChange(syntheticEvent);
          });

          setIntimationDetailsLoaded(true);
          return true;
        } else {
          return false;
        }
      } catch (error) {
        console.error("Error fetching intimation details:", error);
        return false;
      } finally {
        setLoadingIntimationDetails(false);
      }
    },
    [token, P_id, onFormChange],
  );
  const handleReferenceNumberChange = async (selected) => {
    const value = selected?.value || "";
    handleDropdownChange("reference", selected);
    if (!value) {
      clearIntimationDetails();
      return;
    }
    setIntimationDetailsLoaded(false);
    const success = await fetchIntimationDetails(value);

    if (!success) {
      clearIntimationDetails();
    }
  };
  const clearIntimationDetails = () => {
    const fieldsToClear = {
      advertisement_no: "",
      advertisement_date: "",
      post_name: "",
      institution_name: "",
      last_date_for_application: "",
      position_details: "",
      nature_of_post_applied: "",
      post_applied_under: "",
      reference_no: "",
    };

    Object.keys(fieldsToClear).forEach((field) => {
      const syntheticEvent = {
        target: {
          name: field,
          value: fieldsToClear[field],
        },
      };
      onFormChange(syntheticEvent);
    });

    setIntimationDetailsLoaded(false);
  };
  useEffect(() => {
    const fetchAllComboValues = async () => {
      if (token && P_id) {
        await Promise.all([
          fetchFinancialAssistanceOptions(),
          fetchFinancialDetailsOptions(),
          fetchNatureOfPostOptions(),
          fetchPostAppliedUnderOptions(),
          fetchModeOfStudyOptions(),
        ]);
      }
    };

    fetchAllComboValues();
  }, [
    token,
    P_id,
    fetchFinancialAssistanceOptions,
    fetchFinancialDetailsOptions,
    fetchNatureOfPostOptions,
    fetchPostAppliedUnderOptions,
    fetchDependentNames,
  ]);

  return (
    <>
      <div style={gridRowStyle}>
        {/* Type of Certificate Dropdown */}
        <Dropdown
          label="Type of Certificate *"
          options={certificateTypes}
          value={formData.typeOfCertificate}
          onChange={handleTypeOfCertificateChange}
          fullWidth
          required
          error={!!fieldErrors.typeOfCertificate}
          helperText={fieldErrors.typeOfCertificate}
          isLoading={loadingCertificateTypes}
          placeholder="Select certificate type..."
        />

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
              renderOption={(option, { selected }) => (
                <Box
                  component="li"
                  sx={{
                    opacity: option.disabled ? 0.5 : 1,
                    cursor: option.disabled ? "not-allowed" : "default",
                    backgroundColor: option.disabled ? "#fff3cd" : "inherit",
                  }}
                >
                  {option.label}
                  {option.disabled && (
                    <span
                      style={{
                        color: "#856404",
                        fontSize: "0.75em",
                        marginLeft: "8px",
                        fontWeight: "bold",
                      }}
                    >
                      (Task Pending)
                    </span>
                  )}
                </Box>
              )}
            />
          )}

        {formData.typeOfCertificate === "Forwarding of Application" && (
          <Dropdown
            label="Purpose *"
            options={forwardingPurposes}
            value={formData.certificateType}
            onChange={(selected) => {
              if (selected?.disabled) {
                const certType = "Forwarding of Application";
                const statusInfo =
                  certificateStatusMap[certType]?.[selected.value];

                let title = "Forwarding Task Pending!";
                let text =
                  "This forwarding option has a pending task. Please complete the existing task first.";

                if (statusInfo?.statusMessage === "Save and Hold") {
                  title = "Save and Hold Forwarding Task!";
                  text =
                    "There is a 'Save and Hold' Forwarding task pending. Please complete or delete it before creating a new one.";
                }

                Swal.fire({
                  title: title,
                  text: text,
                  icon: "info",
                  timer: 5000,
                  showConfirmButton: true,
                  confirmButtonText: "OK",
                  confirmButtonColor: "#4caf50",
                });
                return;
              }

              handleCertificateTypeChange(selected);
            }}
            fullWidth
            required
            error={!!fieldErrors.certificateType}
            helperText={fieldErrors.certificateType}
            isLoading={loadingForwardingPurposes}
            placeholder="Select purpose..."
            renderOption={(option, { selected }) => (
              <Box
                component="li"
                sx={{
                  opacity: option.disabled ? 0.5 : 1,
                  cursor: option.disabled ? "not-allowed" : "default",
                  backgroundColor: option.disabled ? "#e8f5e9" : "inherit",
                }}
              >
                {option.label}
                {option.disabled && (
                  <span
                    style={{
                      color: "#388e3c",
                      fontSize: "0.75em",
                      marginLeft: "8px",
                      fontWeight: "bold",
                    }}
                  >
                    (Task Pending)
                  </span>
                )}
              </Box>
            )}
          />
        )}

        {(formData.certificateType === "Service Certificate" ||
          formData.certificateType === "Vigilance Certificate" ||
          formData.certificateType === "No Objection Certificate" ||
          formData.certificateType ===
            "Application Forwarding (By Post/ Email)") && (
          <Dropdown
            label="Reference Number *"
            options={referenceOptions}
            value={formData.reference}
            onChange={handleReferenceNumberChange}
            fullWidth
            required
            error={!!fieldErrors.reference}
            helperText={fieldErrors.reference}
            isLoading={loadingReferenceOptions}
            placeholder={
              loadingReferenceOptions
                ? "Loading reference numbers..."
                : "Select reference number..."
            }
            disabled={referenceOptions.length === 0}
          />
        )}

        {/* Service Certificate Purpose Dropdown */}
        {formData.typeOfCertificate === "Service Certificate" && (
          <Dropdown
            label="Purpose *"
            options={servicePurposes}
            value={formData.certificateType}
            onChange={(selected) => {
              if (selected?.disabled) {
                const certType = "Service Certificate";
                const statusInfo =
                  certificateStatusMap[certType]?.[selected.value];

                Swal.fire({
                  title: "Service Certificate Task Pending!",
                  text: `There is a ${statusInfo?.statusMessage || "pending"} task for this Service Certificate. Please complete the existing task before applying for a new one.`,
                  icon: "warning",
                  timer: 5000,
                  showConfirmButton: true,
                  confirmButtonText: "OK",
                  confirmButtonColor: "#ff9800",
                });
                return;
              }

              handleCertificateTypeChange(selected);
            }}
            fullWidth
            required
            error={!!fieldErrors.certificateType}
            helperText={fieldErrors.certificateType}
            isLoading={loadingServicePurposes}
            placeholder="Select purpose..."
            renderOption={(option, { selected }) => (
              <Box
                component="li"
                sx={{
                  opacity: option.disabled ? 0.5 : 1,
                  cursor: option.disabled ? "not-allowed" : "default",
                  backgroundColor: option.disabled ? "#f0f7ff" : "inherit",
                }}
              >
                {option.label}
                {option.disabled && (
                  <span
                    style={{
                      color: "#1976d2",
                      fontSize: "0.75em",
                      marginLeft: "8px",
                      fontWeight: "bold",
                    }}
                  >
                    (Task Pending)
                  </span>
                )}
              </Box>
            )}
          />
        )}

        {formData.typeOfCertificate === "Service Certificate" &&
          formData.certificateType === "Others" && (
            <TextField
              label="Others"
              name="others"
              value={formData.others || ""}
              onChange={handleChange}
              fullWidth
              required
            />
          )}

        {formData.typeOfCertificate === "Residential Certificate" && (
          <Dropdown
            label="Purpose *"
            options={residentialPurposes}
            value={formData.certificateType || ""}
            onChange={(selected) => {
              if (selected?.disabled) {
                const certType = "Residential Certificate";
                const statusInfo =
                  certificateStatusMap[certType]?.[selected.value];

                let title = "Task Pending!";
                let text =
                  "This Residential Certificate option has a pending task. Please complete or cancel the existing task first.";
                let icon = "error";

                if (statusInfo?.statusMessage) {
                  if (statusInfo.statusMessage === "Save and Hold") {
                    title = "Save and Hold Task Exists!";
                    text =
                      "There is a 'Save and Hold' Residential Certificate task pending. Please complete or delete the existing task.";
                  } else if (statusInfo.statusMessage === "Ongoing") {
                    title = "Ongoing Task Exists!";
                    text =
                      "There is an ongoing Residential Certificate task pending. Please complete the existing task.";
                  }
                  else if (statusInfo.statusMessage === "return") {
                    title = "Return Task Exists!";
                    text =
                      "There is an return Residential Certificate task pending. Please complete the existing task.";
                  }
                }

                Swal.fire({
                  title: title,
                  text: text,
                  icon: icon,
                  timer: 5000,
                  showConfirmButton: true,
                  confirmButtonText: "OK",
                  confirmButtonColor: "#3085d6",
                });
                return;
              }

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
            renderOption={(option, { selected }) => (
              <Box
                component="li"
                sx={{
                  opacity: option.disabled ? 0.5 : 1,
                  cursor: option.disabled ? "not-allowed" : "default",
                  backgroundColor: option.disabled ? "#fff8e1" : "inherit",
                }}
              >
                {option.label}
                {option.disabled && (
                  <span
                    style={{
                      color: "#ff6f00",
                      fontSize: "0.75em",
                      marginLeft: "8px",
                      fontWeight: "bold",
                    }}
                  >
                    (Task Pending)
                  </span>
                )}
              </Box>
            )}
          />
        )}

        {formData.typeOfCertificate === "Residential Certificate" &&
          formData.certificateType === "Others" && (
            <TextField
              label="Others"
              name="others"
              value={formData.others || ""}
              onChange={handleChange}
              fullWidth
              required
            />
          )}

        {/* Close the current grid row and create a new one for Residential Address */}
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

        {/* Passport Type (only for NOC > Passport) */}
        {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
          formData.certificateType === "Passport" && (
            <Dropdown
              label="NOC Passport for *"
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
            />
          )}

        {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
          formData.certificateType === "Others" && (
            <TextField
              label="Others"
              name="others"
              value={formData.others || ""}
              onChange={handleChange}
              fullWidth
              required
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
              />

              <DateWithNextDayConstraint
                fromDateName="passportIssueDate"
                toDateName="passportTillDate"
                fromDateLabel="Issued Date"
                toDateLabel="Valid Till"
                formData={formData}
                onFormChange={onFormChange}
                fieldErrors={fieldErrors}
                required
                sx={{ mt: 2 }}
              />
            </>
          )}
      </div>

      {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
        formData.certificateType === "Higher Studies" && (
          <>
            {/* Higher Studies Section */}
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
                Higher Studies Details
              </h3>

              {/* First row: Type of Study dropdown */}
              <div style={gridRowStyle}>
                <Dropdown
                  label="Type of Study *"
                  options={[
                    { value: "Programme", label: "Programme" },
                    { value: "Course", label: "Course" },
                  ]}
                  value={formData.higher_studies_type || ""}
                  onChange={(selected) => {
                    handleDropdownChange("higher_studies_type", selected);
                    const fieldsToClear = {
                      programme: "",
                      mode_of_study: "",
                      duration: "",
                      university_name: "",
                      academic_year: "",
                      start_of_program: "",
                      course_name: "",
                      duration_hours: "",
                      name_programme: "",
                    };

                    Object.keys(fieldsToClear).forEach((field) => {
                      const resetEvent = {
                        target: {
                          name: field,
                          value: fieldsToClear[field],
                        },
                      };
                      onFormChange(resetEvent);
                    });
                  }}
                  fullWidth
                  required
                  error={!!fieldErrors.higher_studies_type}
                  helperText={fieldErrors.higher_studies_type}
                />
              </div>

              {/* Show Program fields when Program is selected */}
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
                      error={!!fieldErrors.name_programme}
                      helperText={fieldErrors.name_programme}
                    />

                    <Dropdown
                      label="Type of Programme *"
                      options={modeOfStudyOptions}
                      value={formData.mode_of_study || ""}
                      onChange={(selected) => {
                        handleDropdownChange("mode_of_study", selected);
                      }}
                      fullWidth
                      required
                      error={!!fieldErrors.mode_of_study}
                      helperText={fieldErrors.mode_of_study}
                      isLoading={loadingModeOfStudy}
                      disabled={loadingModeOfStudy}
                      placeholder="Select mode of study..."
                    />

                    <Dropdown
                      label="Mode of Study *"
                      options={[
                        { value: "Online", label: "Online" },
                        { value: "Offline", label: "Offline" },
                        { value: "Both", label: "Both" },
                      ]}
                      value={formData.program_delivery_mode || ""}
                      onChange={(selected) => {
                        handleDropdownChange("program_delivery_mode", selected);
                      }}
                      fullWidth
                      required
                      error={!!fieldErrors.program_delivery_mode}
                      helperText={fieldErrors.program_delivery_mode}
                      placeholder="Select delivery mode..."
                    />

                    <TextField
                      label="Duration in Years"
                      name="duration"
                      type="number"
                      value={formData.duration || ""}
                      onChange={handleChange}
                      fullWidth
                      required
                      error={!!fieldErrors.duration}
                      helperText={fieldErrors.duration}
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
                      error={!!fieldErrors.university_name}
                      helperText={fieldErrors.university_name}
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
                      inputProps={{
                        inputMode: "numeric",
                        pattern: "[0-9]*",
                      }}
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
                      error={!!fieldErrors.start_of_program}
                      helperText={fieldErrors.start_of_program}
                      inputProps={{
                        pattern: "[0-9]{4}-[0-9]{2}",
                        placeholder: "YYYY-MM",
                      }}
                    />
                  </div>
                </>
              )}

              {/* Show Course fields when Course is selected */}
              {formData.higher_studies_type === "Course" && (
                <div style={gridRowStyle}>
                  <TextField
                    label="Name of the Course"
                    name="course_name"
                    value={formData.course_name || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                    error={!!fieldErrors.course_name}
                    helperText={fieldErrors.course_name}
                  />

                  <TextField
                    label="Name of University / Institute"
                    name="university_name"
                    value={formData.university_name || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                    error={!!fieldErrors.university_name}
                    helperText={fieldErrors.university_name}
                  />

                  <Dropdown
                    label="Mode of Study"
                    options={[
                      { value: "Online", label: "Online" },
                      { value: "Offline", label: "Offline" },
                      { value: "Both", label: "Both" },
                    ]}
                    value={formData.course_delivery_mode || ""}
                    onChange={(selected) => {
                      handleDropdownChange("course_delivery_mode", selected);
                    }}
                    fullWidth
                    required
                    error={!!fieldErrors.course_delivery_mode}
                    helperText={fieldErrors.course_delivery_mode}
                  />

                  <TextField
                    label="Duration (in Hours)"
                    name="duration_hours"
                    value={formData.duration_hours || ""}
                    onChange={handleChange}
                    fullWidth
                    required
                    type="number"
                    error={!!fieldErrors.duration_hours}
                    helperText={fieldErrors.duration_hours}
                  />
                </div>
              )}
            </div>
          </>
        )}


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
                />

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

                <div>
                  <Typography variant="body1" sx={{ fontWeight: 500, mt: 2 }}>
                    Is Honorarium / Monetary benefit *
                  </Typography>
                </div>

                <div style={{ marginLeft: "-140px" }}>

                  <div>
                   

                    <FormControl component="fieldset">
                      <RadioGroup
                        row
                        name="is_honorarium"
                        value={formData.is_honorarium || ""}
                        onChange={(e) => {
                          const syntheticEvent = {
                            target: {
                              name: "is_honorarium",
                              value: e.target.value,
                            },
                          };
                          onFormChange(syntheticEvent);
                        }}
                        style={{
                          display: "flex",
                          gap: "30px",
                          marginTop: "5px",
                        }}
                      >
                        <FormControlLabel
                          value="Yes"
                          control={
                            <Radio
                              sx={{
                                "&.Mui-checked": {
                                  color: "#1976d2",
                                },
                              }}
                            />
                          }
                          label={
                            <Typography
                              variant="body1"
                              sx={{ fontWeight: 500 }}
                            >
                              Yes
                            </Typography>
                          }
                        />

                        <FormControlLabel
                          value="No"
                          control={
                            <Radio
                              sx={{
                                "&.Mui-checked": {
                                  color: "#1976d2",
                                },
                              }}
                            />
                          }
                          label={
                            <Typography
                              variant="body1"
                              sx={{ fontWeight: 500 }}
                            >
                              No
                            </Typography>
                          }
                        />
                      </RadioGroup>
                    </FormControl>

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

                {formData.is_honorarium === "Yes" && (
                  <div
                    style={{
                      width: "100%",
                      gridColumn: "1 / -1",
                    }}
                  >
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
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

      {/* Visa Section (only for NOC > Visa) */}
      {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
        formData.certificateType === "Visa" && (
          <>
            {/* Passport Details for Visa */}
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
                />

                <DateWithNextDayConstraint
                  fromDateName="issued_date"
                  toDateName="valid_till"
                  fromDateLabel="Issued Date"
                  toDateLabel="Valid Till"
                  formData={formData}
                  onFormChange={onFormChange}
                  fieldErrors={fieldErrors}
                  required
                />

                <DateWithNextDayConstraint
                  fromDateName="visit_from_date"
                  toDateName="visit_to_date"
                  fromDateLabel="From Date"
                  toDateLabel="To Date"
                  formData={formData}
                  onFormChange={onFormChange}
                  fieldErrors={fieldErrors}
                  required
                />

                <CountryDropdown
                  value={formData.country || ""}
                  required
                  onChange={handleCountryChange}
                  error={!!fieldErrors.country}
                  helperText={fieldErrors.country}
                />

                {formData.countrycode ? (
                  <StateSelect
                    value={formData.state || ""}
                    required
                    countrycode={formData.countrycode}
                    onChange={handleStateChange}
                    error={!!fieldErrors.state}
                    helperText={fieldErrors.state}
                  />
                ) : (
                  <TextField
                    label="State"
                    value={formData.state || ""}
                    fullWidth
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
                  />
                ) : (
                  <TextField
                    label="City"
                    value={formData.city || ""}
                    fullWidth
                  />
                )}

                <PurposeOfVisitSelect
                  value={formData.purpose_of_visit}
                  onChange={handlePurposeChange}
                  error={!!fieldErrors.purpose_of_visit}
                  helperText={fieldErrors.purpose_of_visit}
                />

                <Dropdown
                  label="Financial Assistance *"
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
                  disabled={loadingFinancialAssistance}
                />
                {formData.financialassistance ===
                  "With Financial Assistance" && (
                  <Dropdown
                    label="Financial Assistance Details *"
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
                    disabled={loadingFinancialDetails}
                    placeholder="Select financial assistance details..."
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
                  />
                )}
              </div>
            </div>
          </>
        )}

      {/* Residential Certificate Section */}
      {formData.typeOfCertificate === "Residential Certificate" && (
        <div
          style={{
            gridColumn: "1 / -1",
            border: "1px solid #ddd",
            padding: "20px",
            borderRadius: "8px",
          }}
        >
          <DependantDetailsGrid
            dependants={formData.dependents || []}
            onChange={handleDependantsChange}
            employeeid={employeeId}
            token={token}
            P_id={P_id}
          />
        </div>
      )}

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
                <Dropdown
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
                  disabled={
                    loadingDependentNames ||
                    (dependentNameOptions.length > 0 &&
                      dependentNameOptions[0]?.disabled)
                  }
                  placeholder={
                    loadingDependentNames
                      ? "Loading dependent names..."
                      : "Select a dependent..."
                  }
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
                />
              </div>
            </div>
          </>
        )}

      {formData.typeOfCertificate === "Forwarding of Application" &&
        formData.certificateType === "Intimation" && (
          <div
            style={{
              marginTop: "20px",
              marginBottom: "20px",
              padding: "20px",
              border: "1px solid #e0e0e0",
              borderRadius: "8px",
            }}
          >
            {/* Show Additional Documents Required section */}
            {!formData.reference ? (
              <>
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
                      checked={
                        formData.is_vigilance_certificate_needed || false
                      }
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
  onChange={(e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 3);
    const syntheticEvent = {
      target: {
        name: "applicationsForwardedYearly",
        value: value
      }
    };
    onFormChange(syntheticEvent);
  }}
  onKeyDown={(e) => {
    if (['e', 'E', '+', '-', '.'].includes(e.key)) {
      e.preventDefault();
    }
  }}
  inputProps={{
    inputMode: "numeric",
    pattern: "[0-9]*",
    maxLength: 3
  }}
  disabled={!!formData.reference}
/>

<TextField
  label="No. of Training Programs (Last 2 yrs)"
  fullWidth
  name="trainingProgramsLastTwoYears"
  value={formData.trainingProgramsLastTwoYears || ""}
  onChange={(e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 3);
    const syntheticEvent = {
      target: {
        name: "trainingProgramsLastTwoYears",
        value: value
      }
    };
    onFormChange(syntheticEvent);
  }}
  onKeyDown={(e) => {
    if (['e', 'E', '+', '-', '.'].includes(e.key)) {
      e.preventDefault();
    }
  }}
  inputProps={{
    inputMode: "numeric",
    pattern: "[0-9]*",
    maxLength: 3
  }}
  disabled={!!formData.reference}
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
              </>
            ) : (
              <>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 600, mb: 3, color: "#333" }}
                >
                  Additional Documents Required
                </Typography>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <Typography variant="body1">
                    <strong>Service Certificate:</strong>{" "}
                    {formData.is_service_certificate_needed ? "Yes" : "No"}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Vigilance Certificate:</strong>{" "}
                    {formData.is_vigilance_certificate_needed ? "Yes" : "No"}
                  </Typography>
                  <Typography variant="body1">
                    <strong>No Objection Certificate:</strong>{" "}
                    {formData.is_noc_needed ? "Yes" : "No"}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Application Forwarding:</strong>{" "}
                    {formData.is_forward_by_email ? "Yes" : "No"}
                  </Typography>
                </div>

                {formData.is_vigilance_certificate_needed && (
                  <div
                    style={{
                      marginTop: "20px",
                      padding: "20px",
                      border: "1px solid #d0d0d0",
                      borderRadius: "6px",
                      backgroundColor: "#f9f9f9",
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
                        value={formData.applicationsForwardedYearly || ""}
                        fullWidth
                        InputProps={{ readOnly: true }}
                      />

                      <TextField
                        label="No. of Training Programs (Last 2 yrs)"
                        value={formData.trainingProgramsLastTwoYears || ""}
                        fullWidth
                        InputProps={{ readOnly: true }}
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
              </>
            )}

            {/* Always show the Forwarding/Intimation Details section */}
            <Divider sx={{ mt: 2 }} />
            <br />

            <Typography
              variant="h6"
              sx={{ fontWeight: 600, mb: 3, color: "#333" }}
            >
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
                InputProps={{
                  readOnly: intimationDetailsLoaded,
                  style: intimationDetailsLoaded
                    ? { backgroundColor: "#f5f5f5" }
                    : {},
                }}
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
              />

              <Dropdown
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
                disabled={loadingNatureOfPost || intimationDetailsLoaded}
                sx={{
                  "& .MuiInputBase-root": intimationDetailsLoaded
                    ? { backgroundColor: "#f5f5f5" }
                    : {},
                }}
              />

              <Dropdown
                label="Post Applied Under *"
                options={postAppliedUnderOptions}
                value={formData.post_applied_under || ""}
                onChange={(selected) =>
                  handleDropdownChange("post_applied_under", selected)
                }
                fullWidth
              />
            </div>

            {loadingDesignationHistory ? (
              <Typography variant="body2" sx={{ textAlign: "center", py: 3 }}>
                Loading designation history...
              </Typography>
            ) : tableData.length > 0 ? (
              <CommonDataTable
                columns={tableColumns}
                data={tableData}
                title="Previous Designation History"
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
          </div>
        )}

      {/* Forwarding/Intimation Details Section */}
      {formData.typeOfCertificate === "Forwarding of Application" &&
      ((formData.certificateType === "Service Certificate" &&
        formData.reference) ||
        (formData.certificateType === "Vigilance Certificate" &&
          formData.reference) ||
        (formData.certificateType === "No Objection Certificate" &&
          formData.reference) ||
        (formData.certificateType ===
          "Application Forwarding (By Post/ Email)" &&
          formData.reference)) ? (
        <div
          style={{
            marginTop: "20px",
            marginBottom: "20px",
            padding: "20px",
            border: "1px solid #e0e0e0",
            borderRadius: "8px",
          }}
        >
          {formData.certificateType === "Intimation" && (
            <>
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
                      type="number"
                      name="applicationsForwardedYearly"
                      value={formData.applicationsForwardedYearly || ""}
                      onChange={onFormChange}
                    />

                    <TextField
                      label="No. of Training Programs (Last 2 yrs)"
                      fullWidth
                      type="number"
                      name="trainingProgramsLastTwoYears"
                      value={formData.trainingProgramsLastTwoYears || ""}
                      onChange={onFormChange}
                    />

                    <TextField
                      label="Posh Training"
                      name="poshTraining"
                      value={formData.poshTraining || ""}
                      onChange={handleChange}
                      fullWidth
                      required
                      error={!!fieldErrors.poshTraining}
                      helperText={fieldErrors.poshTraining}
                    />

                    <TextField
                      label="Previous IPR"
                      name="previousIPR"
                      value={formData.previousIPR || ""}
                      onChange={handleChange}
                      fullWidth
                      InputProps={{
                        readOnly: true,
                      }}
                      error={!!fieldErrors.previousIPR}
                      helperText={fieldErrors.previousIPR}
                    />
                  </div>
                </div>
              )}

              <Divider sx={{ mt: 2 }} />
            </>
          )}

          {/* Show Additional Information for Vigilance Certificate for vigilance forwarding */}
          {formData.certificateType === "vigilance certificate" && (
            <div>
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
                  type="number"
                  name="applicationsForwardedYearly"
                  value={formData.applicationsForwardedYearly || ""}
                  onChange={onFormChange}
                />

                <TextField
                  label="No. of Training Programs (Last 2 yrs)"
                  fullWidth
                  type="number"
                  name="trainingProgramsLastTwoYears"
                  value={formData.trainingProgramsLastTwoYears || ""}
                  onChange={onFormChange}
                />

                <TextField
                  label="Posh Training"
                  name="poshTraining"
                  value={formData.poshTraining || ""}
                  onChange={handleChange}
                  fullWidth
                  required
                  error={!!fieldErrors.poshTraining}
                  helperText={fieldErrors.poshTraining}
                />

                <TextField
                  label="Previous IPR"
                  name="previousIPR"
                  value={formData.previousIPR || ""}
                  onChange={handleChange}
                  fullWidth
                  InputProps={{
                    readOnly: true,
                  }}
                  error={!!fieldErrors.previousIPR}
                  helperText={fieldErrors.previousIPR}
                />
              </div>
            </div>
          )}
          <br />
          <Typography
            variant="h6"
            sx={{ fontWeight: 600, mb: 3, color: "#333" }}
          >
            Forwarding / Intimation Details
          </Typography>

          <div style={gridRowStyle}>
            <TextField
              label="Advertisement No"
              value={formData.advertisement_no || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Advertisement Date"
              value={formData.advertisement_date || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Name of the Post"
              value={formData.post_name || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Name of the Institution / Organisation"
              value={formData.institution_name || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          </div>

          <div style={gridRowStyle}>
            <TextField
              label="Last Date for Receipt of Application"
              value={formData.last_date_for_application || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Details of Position Applied For"
              value={formData.position_details || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Nature of Post Applied *"
              value={formData.nature_of_post_applied || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Post Applied Under *"
              value={formData.post_applied_under || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          </div>

          {loadingDesignationHistory ? (
            <Typography variant="body2" sx={{ textAlign: "center", py: 3 }}>
              Loading designation history...
            </Typography>
          ) : tableData.length > 0 ? (
            <CommonDataTable
              columns={tableColumns}
              data={tableData}
              title="Previous Designation History"
              readOnly={true} // Make it read-only since it's auto-populated
            />
          ) : (
            <Typography
              variant="body2"
              sx={{ textAlign: "center", py: 3, color: "text.secondary" }}
            >
              No previous designation history found.
            </Typography>
          )}
        </div>
      ) : null}
    </>
  );
};

const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(250px, 1fr))",
  gap: "18px",
  marginBottom: "20px",
  maxWidth: "1600px",
};

export default CertificateDetails;
