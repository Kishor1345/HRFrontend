/**
 * @fileoverview OverviewNoc Component
 * @description
 * Component for displaying an overview of NOC (No Objection Certificate) application details
 * in a structured grid format using GlassCard components.
 *
 * @author Rakshana
 * @version 2.1
 * @date 2025-12-11
 */

import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  Box,
  Grid,
  CardContent,
  Typography,
  TextField,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Checkbox,
} from "@mui/material";
import Cookies from "js-cookie";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName, HostName2 } from "src/assets/host/Host";
import {
  Person as PersonIcon,
  Description as DescriptionIcon,
  Verified as VerifiedIcon,
  Business as BusinessIcon,
  Work as WorkIcon,
  Phone as PhoneIcon,
  Event as EventIcon,
  EventAvailable as EventAvailableIcon,
  Home as HomeIcon,
  Badge as BadgeIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  Category as CategoryIcon,
  Straighten as StraightenIcon,
  Apartment as ApartmentIcon,
  CurrencyRupee as CurrencyIcon,
  WaterDrop as WaterDropIcon,
  Opacity as OpacityIcon,
  Build as BuildIcon,
  Security as SecurityIcon,
  Bolt as BoltIcon,
  LocalParking as LocalParkingIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";
/**
 * OverviewNoc component provides a read-only summary view of NOC application details
 * in a structured grid format using GlassCard components.
 *
 * @component
 * @param {Object} props - The component props
 * @param {Object} props.task - Task data object
 * @param {string} props.task.id - Task ID
 * @param {React.Component} props.GlassCard - Custom GlassCard component
 * @param {React.Component} props.InfoItem - Custom InfoItem component for displaying data
 * @returns {JSX.Element} A comprehensive overview of NOC application details
 */
const OverviewNoc = ({ task: propTask, GlassCard, InfoItem }) => {
  const location = useLocation();
  const task = propTask || location.state?.task;

  // State for main NOC data
  const [formData, setFormData] = useState({
    employeeid: "",
    facultyname: "",
    fathername: "",
    department: "",
    designation: "",
    employeegroup: "",
    EmployeeType: "",
    Category: "",
    GradePayPayInfo: "",
    DateofBirth: "",
    DateofJoining: "",
    serviceAtIITM: "",
    typeOfCertificate: "",
    certificateType: "",
    passportType: "",
    passportNumber: "",
    passportIssueDate: "",
    passportTillDate: "",
    country: "",
    reasonForVisit: "",
    nocDeclaration: "",
    dependants: [],
    ipr_completed_on: "",
    posh_training_completed_on: "",
  });

  // State for other data
  const [dynamicApiData, setDynamicApiData] = useState(null);
  const [checklistData, setChecklistData] = useState([]);
  const [checklistAnswers, setChecklistAnswers] = useState({});
  const [declarationRecords, setDeclarationRecords] = useState([]);
  const [previousDesignationHistory, setPreviousDesignationHistory] = useState(
    [],
  );
  const [certificateIds, setCertificateIds] = useState({
    certificate_id: "",
    purpose_id: "",
  });

  const sessionId = Cookies.get("session_id");
  const jwtToken = Cookies.get("HRToken");

  // Format date for display
  const formatDisplayDate = (dateStr) => {
    if (
      !dateStr ||
      dateStr === "null" ||
      dateStr === "undefined" ||
      dateStr === "NULL"
    )
      return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    if (dateStr.includes("-")) {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        if (
          parts[0].length === 2 &&
          parts[1].length === 2 &&
          parts[2].length === 4
        ) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
      }
    }
    if (dateStr.includes("T")) return dateStr.split("T")[0];
    return dateStr;
  };

  // Fetch NOC data
  const fetchNocData = async (taskId) => {
    if (!taskId) return;
    try {
      const payload = {
        P_id: sessionId,
        task_id: taskId,
        token: "HRFGVJISOVp1fncC",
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
      const encryptedResponse = await response.json();
      const decrypted = await decryptData(encryptedResponse.Data);
      let parsed =
        typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;

      const rootRecord = parsed?.Data?.Records?.[0];
      if (!rootRecord) return;

      const certDetails = rootRecord.certificate_details || {};
      const empInfo = rootRecord.employee_info || {};
      const questionInfo = rootRecord.question_info || {};

      // Parse previous designations
      const previousDesignations =
        certDetails.previous_designation_history || [];
      const formattedDesignations = previousDesignations.map((item, index) => ({
        id: index + 1,
        postName: item["01_post"] || item.post || "-",
        fromDate: item["02_from"] || item.from || "-",
        toDate: item["03_to"] || item.to || "-",
      }));
      setPreviousDesignationHistory(formattedDesignations);

      // Parse dependants
      let parsedDependants = [];
      try {
        const rawDep = certDetails.dependent_info;
        const depObj = typeof rawDep === "string" ? JSON.parse(rawDep) : rawDep;
        const rawArray =
          depObj?.dependents || (Array.isArray(depObj) ? depObj : []);
        parsedDependants = rawArray.map((item) => ({
          name: item["01_name"] || "-",
          relationship: item["02_relation"] || "-",
          age: item["03_age"] || "-",
        }));
      } catch (e) {
        console.error("Error parsing dependent info:", e);
      }

      // Set dynamic data
      const combinedRecord = {
        ...certDetails,
        employee_group: empInfo["Employee Group"]?.trim() || "",
        prospectus_enclosed: certDetails.hs_prospectus == 1,
        duties_affected: certDetails.hs_duty_affect == 1,
        hod_recommendation: certDetails.hs_hod_rec == 1,
      };
      setDynamicApiData(combinedRecord);

      // Set checklist answers
      const populatedAnswers = {};
      Object.keys(questionInfo || {}).forEach((key) => {
        const value = questionInfo[key];
        if (value == 2) {
          populatedAnswers[key] = "Yes";
        } else if (value == 1) {
          populatedAnswers[key] = "No";
        } else if (value == 0) {
          populatedAnswers[key] = "";
        }
      });
      setChecklistAnswers(populatedAnswers);

      // Set certificate IDs
      setCertificateIds({
        certificate_id: certDetails.certificate_type || "",
        purpose_id: certDetails.purpose || "",
      });

      // Set form data
      setFormData((prev) => ({
        ...prev,
        employeeid: empInfo.EmployeeId || certDetails.initiated_by || "",
        facultyname:
          empInfo["Employee Name"] || certDetails.employee_name || "",
        fathername: empInfo["Father's Name"] || "",
        department: empInfo.Department || "",
        designation: empInfo.Designation || "",
        employeegroup: empInfo["Employee Group"]?.trim() || "",
        EmployeeType: empInfo["Employee Type"] || "",
        Category: empInfo.Category?.trim() || "",
        GradePayPayInfo: empInfo["Grade Pay & Pay Info"] || "",
        serviceAtIITM:
          empInfo["Service at IITM"] || certDetails.service_at_iitm || "",
        DateofBirth: formatDisplayDate(empInfo["Date of Birth"]),
        DateofJoining: formatDisplayDate(empInfo["Date of Joining"]),
        typeOfCertificate: certDetails.certificate_type_name || "",
        certificateType: certDetails.purpose_name || "",
        passportType: certDetails.choice || "",
        passportNumber: certDetails.passport_number || "",
        passportIssueDate: formatDisplayDate(certDetails.issued_date),
        passportTillDate: formatDisplayDate(certDetails.valid_till),
        country: certDetails.country || "",
        reasonForVisit: certDetails.purpose_of_visit || "",
        nocDeclaration: certDetails.is_declaration === 1 ? "Yes" : "No",
        dependants: parsedDependants,
        ipr_completed_on: empInfo["IPR Completed On"],
        posh_training_completed_on: empInfo["Posh Training Completed On"],
      }));

      // Fetch questionnaire if passport type exists
      if (certDetails.choice) {
        await fetchQuestionnaire(certDetails.choice);
      }

      // Fetch declaration
      if (certDetails.purpose_name) {
        await fetchDeclarationContent(certDetails.purpose_name);
      }
    } catch (err) {
      console.error("Fetch Noc Data Error:", err);
    }
  };

  // Fetch questionnaire
  const fetchQuestionnaire = async (passportType) => {
    if (!passportType) return;
    try {
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        QuestionType: passportType,
      };
      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}/noc_questionnaire`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) return;

      const jsonResponse = await response.json();
      const decryptedData = await decryptData(jsonResponse.Data);
      const parsedData =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;
      const records = parsedData?.Data?.Records || [];
      setChecklistData(records);
    } catch (err) {
      console.error("Error fetching questionnaire:", err);
      setChecklistData([]);
    }
  };

  // Fetch declaration content
  const fetchDeclarationContent = async () => {
    const typeParam = formData.certificateType;
    if (!typeParam) return;
    try {
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: 3,
        Type: typeParam,
      };
      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName2}/DeclarationMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) return;

      const jsonResponse = await response.json();
      let responseData = jsonResponse?.Data;

      if (typeof responseData === "string") {
        const decrypted = await decryptData(responseData);
        responseData =
          typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
      }

      const records = responseData?.Records || responseData?.Data?.Records;
      if (records && records.length > 0) {
        setDeclarationRecords(records);
      } else {
        setDeclarationRecords([]);
      }
    } catch (err) {
      console.error("Error fetching declaration:", err);
      setDeclarationRecords([]);
    }
  };

  // Initialize data
  useEffect(() => {
    fetchNocData(task.id);
  }, [task?.id]);

  // Get checkbox states
  const checkboxStates = {
    is_service_certificate_needed:
      dynamicApiData?.choice?.includes("Service Certificate") || false,
    is_vigilance_certificate_needed:
      dynamicApiData?.choice?.includes("Vigilance Certificate") || false,
    is_noc_needed:
      dynamicApiData?.choice?.includes("No Objection Certificate") || false,
    is_forward_by_email:
      dynamicApiData?.choice?.includes(
        "Application Forwarding (By Post/ Email)",
      ) || false,
  };

  return (
    <Box sx={{ p: 3, position: "relative" }}>
      <Grid container spacing={2.5}>
        {/* EMPLOYEE INFORMATION SECTION */}
        <Grid item xs={12} sx={{ width: "100%" }}>
          <GlassCard gradient>
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    background:
                      "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PersonIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, fontSize: "1rem" }}
                >
                  EMPLOYEE INFORMATION
                </Typography>
              </Box>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Employee ID"
                    value={formData.employeeid}
                    icon={BadgeIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Employee Name"
                    value={formData.facultyname}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Father's Name"
                    value={formData.fathername}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Department"
                    value={formData.department}
                    icon={BusinessIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Designation"
                    value={formData.designation}
                    icon={WorkIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Employee Type"
                    value={formData.EmployeeType}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Category"
                    value={formData.Category}
                    icon={CategoryIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Grade Pay"
                    value={formData.GradePayPayInfo}
                    icon={CurrencyIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Date of Birth"
                    value={formData.DateofBirth}
                    icon={EventIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Joining Date"
                    value={formData.DateofJoining}
                    icon={EventAvailableIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Service at IITM"
                    value={formData.serviceAtIITM}
                    icon={ScheduleIcon}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </GlassCard>
        </Grid>

        {/* CERTIFICATE DETAILS SECTION */}
        <Grid item xs={12} sx={{ width: "100%" }}>
          <GlassCard gradient>
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    background:
                      "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <DescriptionIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, fontSize: "1rem" }}
                >
                  CERTIFICATE DETAILS
                </Typography>
              </Box>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Type of Certificate"
                    value={formData.typeOfCertificate}
                    icon={DescriptionIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Purpose"
                    value={formData.certificateType}
                    icon={VerifiedIcon}
                  />
                </Grid>

                {/* Additional fields based on certificate type */}
                {formData.certificateType === "Others" &&
                  dynamicApiData?.other_purpose_details && (
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Others"
                        value={dynamicApiData.other_purpose_details}
                        icon={DescriptionIcon}
                      />
                    </Grid>
                  )}

                {formData.typeOfCertificate ===
                  "No Objection / Identity Certificate" &&
                  formData.certificateType === "Passport" &&
                  ["Additional Booklet", "Renewal", "Others"].includes(
                    formData.passportType,
                  ) && (
                    <>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="NOC Passport for"
                          value={dynamicApiData?.choice}
                          icon={VerifiedIcon}
                        />
                      </Grid>
                      {dynamicApiData?.choice !== "New" && (
                        <>
                          <Grid item xs={12} sm={6} md={3}>
                            <InfoItem
                              label="Passport Number"
                              value={dynamicApiData?.passport_number}
                              icon={BadgeIcon}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6} md={3}>
                            <InfoItem
                              label="Issued Date"
                              value={formatDisplayDate(
                                dynamicApiData?.issued_date ||
                                  dynamicApiData?.passport_issue_date,
                              )}
                              icon={EventIcon}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6} md={3}>
                            <InfoItem
                              label="Valid Till"
                              value={formatDisplayDate(
                                dynamicApiData?.valid_till ||
                                  dynamicApiData?.passport_valid_till,
                              )}
                              icon={EventAvailableIcon}
                            />
                          </Grid>
                        </>
                      )}
                    </>
                  )}

                {/* Higher Studies Details */}
                {formData.certificateType === "Higher Studies" && (
                  <>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Type of Study"
                        value={dynamicApiData?.type_of_study}
                        icon={DescriptionIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Programme Name"
                        value={dynamicApiData?.programme_or_course}
                        icon={DescriptionIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Programme Type"
                        value={dynamicApiData?.type_of_programme}
                        icon={CategoryIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Mode of Study"
                        value={dynamicApiData?.mode_of_study}
                        icon={ScheduleIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Duration (Years)"
                        value={dynamicApiData?.duration}
                        icon={ScheduleIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="University/Institute"
                        value={dynamicApiData?.university_name}
                        icon={BusinessIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Academic Year"
                        value={dynamicApiData?.academic_year}
                        icon={ScheduleIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Program Start Date"
                        value={dynamicApiData?.start_of_the_program}
                        icon={EventIcon}
                      />
                    </Grid>
                  </>
                )}

                {/* Outside Assignment Details */}
                {formData.certificateType === "Outside Assignment" && (
                  <>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Institution/Organization"
                        value={dynamicApiData?.institution_name}
                        icon={BusinessIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Institution Address"
                        value={dynamicApiData?.institution_address}
                        icon={LocationIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Post Name"
                        value={dynamicApiData?.post_name}
                        icon={WorkIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Duration"
                        value={dynamicApiData?.duration}
                        icon={ScheduleIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="From Date"
                        value={formatDisplayDate(dynamicApiData?.from_date)}
                        icon={EventIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="To Date"
                        value={formatDisplayDate(dynamicApiData?.to_date)}
                        icon={EventAvailableIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Honorarium/Monetary Benefit"
                        value={
                          dynamicApiData?.is_honorarium === 1 ? "Yes" : "No"
                        }
                        icon={CurrencyIcon}
                      />
                    </Grid>
                    {dynamicApiData?.is_honorarium === 1 && (
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Honorarium Details"
                          value={dynamicApiData?.honorarium_details}
                          icon={DescriptionIcon}
                        />
                      </Grid>
                    )}
                  </>
                )}

                {/* School Admission Details */}
                {formData.typeOfCertificate === "Service Certificate" &&
                  formData.certificateType === "School Admission" && (
                    <>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Dependent Name"
                          value={dynamicApiData?.dependent_name}
                          icon={PersonIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="School Name"
                          value={dynamicApiData?.school_name}
                          icon={BusinessIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="School Address"
                          value={dynamicApiData?.school_address}
                          icon={LocationIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Academic Year"
                          value={dynamicApiData?.academic_year}
                          icon={ScheduleIcon}
                        />
                      </Grid>
                    </>
                  )}

                {/* Visa/Passport Details */}
                {formData.certificateType === "Visa" && (
                  <>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Passport Number"
                        value={dynamicApiData?.passport_number}
                        icon={BadgeIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Issued Date"
                        value={formatDisplayDate(dynamicApiData?.issued_date)}
                        icon={EventIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Valid Till"
                        value={formatDisplayDate(dynamicApiData?.valid_till)}
                        icon={EventAvailableIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Visit From"
                        value={formatDisplayDate(
                          dynamicApiData?.visit_from_date,
                        )}
                        icon={EventIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Visit To"
                        value={formatDisplayDate(dynamicApiData?.visit_to_date)}
                        icon={EventAvailableIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Country"
                        value={dynamicApiData?.country}
                        icon={LocationIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="State"
                        value={dynamicApiData?.state}
                        icon={LocationIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="City"
                        value={dynamicApiData?.city}
                        icon={LocationIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Purpose of Visit"
                        value={dynamicApiData?.purpose_of_visit}
                        icon={DescriptionIcon}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Financial Assistance"
                        value={dynamicApiData?.financial_assistance}
                        icon={CurrencyIcon}
                      />
                    </Grid>
                  </>
                )}

                {/* Residential Certificate Details */}
                {formData.typeOfCertificate === "Residential Certificate" && (
                  <>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Residential Address"
                        value={dynamicApiData?.residential_address}
                        icon={LocationIcon}
                      />
                    </Grid>
                  </>
                )}

                {/* Forwarding of Application Details */}
                {formData.typeOfCertificate === "Forwarding of Application" &&
                  formData.certificateType === "Intimation" && (
                    <>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Advertisement No"
                          value={dynamicApiData?.advertisement_no}
                          icon={DescriptionIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Advertisement Date"
                          value={formatDisplayDate(
                            dynamicApiData?.advertisement_date,
                          )}
                          icon={EventIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Post Name"
                          value={dynamicApiData?.post_name}
                          icon={WorkIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Institution"
                          value={dynamicApiData?.institution_name}
                          icon={BusinessIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Last Date"
                          value={formatDisplayDate(
                            dynamicApiData?.last_date_for_application,
                          )}
                          icon={EventAvailableIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Nature of Post"
                          value={dynamicApiData?.nature_of_post_applied}
                          icon={CategoryIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Post Applied Under"
                          value={dynamicApiData?.post_applied_under}
                          icon={WorkIcon}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <InfoItem
                          label="Position Details"
                          value={dynamicApiData?.position_details}
                          icon={DescriptionIcon}
                        />
                      </Grid>
                    </>
                  )}
              </Grid>
            </CardContent>
          </GlassCard>
        </Grid>

        {/* DEPENDANT INFORMATION SECTION (Conditional) */}
        {formData.dependants?.length > 0 &&
          formData.typeOfCertificate === "Residential Certificate" && (
            <Grid item xs={12} sx={{ width: "100%" }}>
              <GlassCard gradient>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      mb: 3,
                    }}
                  >
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        background:
                          "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <PersonIcon sx={{ color: "white", fontSize: 24 }} />
                    </Box>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, fontSize: "1rem" }}
                    >
                      DEPENDANT INFORMATION
                    </Typography>
                  </Box>

                  <Grid container spacing={2.5}>
                    {formData.dependants.map((dep, index) => (
                      <React.Fragment key={index}>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`Dependent ${index + 1} Name`}
                            value={dep.name}
                            icon={PersonIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`Relationship`}
                            value={dep.relationship}
                            icon={PersonIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`Age`}
                            value={dep.age}
                            icon={ScheduleIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}></Grid>{" "}
                        {/* Empty grid for spacing */}
                      </React.Fragment>
                    ))}
                  </Grid>
                </CardContent>
              </GlassCard>
            </Grid>
          )}

        {/* ADDITIONAL DOCUMENTS REQUIRED SECTION (Conditional) */}
        {formData.typeOfCertificate === "Forwarding of Application" &&
          formData.certificateType === "Intimation" && (
            <Grid item xs={12} sx={{ width: "100%" }}>
              <GlassCard gradient>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      mb: 3,
                    }}
                  >
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        background:
                          "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <DescriptionIcon sx={{ color: "white", fontSize: 24 }} />
                    </Box>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, fontSize: "1rem" }}
                    >
                      ADDITIONAL DOCUMENTS REQUIRED
                    </Typography>
                  </Box>

                  <Grid container spacing={2.5}>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Service Certificate"
                        value={
                          checkboxStates.is_service_certificate_needed
                            ? "Required"
                            : "Not Required"
                        }
                        icon={
                          checkboxStates.is_service_certificate_needed
                            ? CheckCircleIcon
                            : DescriptionIcon
                        }
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Vigilance Certificate"
                        value={
                          checkboxStates.is_vigilance_certificate_needed
                            ? "Required"
                            : "Not Required"
                        }
                        icon={
                          checkboxStates.is_vigilance_certificate_needed
                            ? CheckCircleIcon
                            : DescriptionIcon
                        }
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="No Objection Certificate"
                        value={
                          checkboxStates.is_noc_needed
                            ? "Required"
                            : "Not Required"
                        }
                        icon={
                          checkboxStates.is_noc_needed
                            ? CheckCircleIcon
                            : DescriptionIcon
                        }
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <InfoItem
                        label="Forward by Email"
                        value={
                          checkboxStates.is_forward_by_email ? "Yes" : "No"
                        }
                        icon={
                          checkboxStates.is_forward_by_email
                            ? CheckCircleIcon
                            : DescriptionIcon
                        }
                      />
                    </Grid>

                    {/* Vigilance Certificate Additional Info */}
                    {checkboxStates.is_vigilance_certificate_needed && (
                      <>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label="Apps Forwarded (Yearly)"
                            value={
                              dynamicApiData?.applications_forwarded_yearly
                            }
                            icon={DescriptionIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label="Training (Last 2 yrs)"
                            value={dynamicApiData?.training_programs_last_2yrs}
                            icon={ScheduleIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label="Posh Training Date"
                            value={formatDisplayDate(
                              formData.posh_training_completed_on,
                            )}
                            icon={EventIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label="Previous IPR Date"
                            value={formatDisplayDate(formData.ipr_completed_on)}
                            icon={EventAvailableIcon}
                          />
                        </Grid>
                      </>
                    )}
                  </Grid>
                </CardContent>
              </GlassCard>
            </Grid>
          )}

        {/* PREVIOUS DESIGNATION HISTORY SECTION (Conditional) */}
        {previousDesignationHistory?.length > 0 &&
          formData.typeOfCertificate === "Forwarding of Application" &&
          formData.certificateType === "Intimation" && (
            <Grid item xs={12} sx={{ width: "100%" }}>
              <GlassCard gradient>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      mb: 3,
                    }}
                  >
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        background:
                          "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <WorkIcon sx={{ color: "white", fontSize: 24 }} />
                    </Box>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, fontSize: "1rem" }}
                    >
                      PREVIOUS DESIGNATION HISTORY
                    </Typography>
                  </Box>

                  <Grid container spacing={2.5}>
                    {previousDesignationHistory.map((item, index) => (
                      <React.Fragment key={item.id}>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`Post ${index + 1} Name`}
                            value={item.postName}
                            icon={WorkIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`From Date`}
                            value={item.fromDate}
                            icon={EventIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <InfoItem
                            label={`To Date`}
                            value={item.toDate}
                            icon={EventAvailableIcon}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}></Grid>{" "}
                        {/* Empty grid for spacing */}
                      </React.Fragment>
                    ))}
                  </Grid>
                </CardContent>
              </GlassCard>
            </Grid>
          )}

        {/* CHECKLIST QUESTIONNAIRE SECTION (Conditional) */}
        {checklistData && checklistData.length > 0 && (
          <Grid item xs={12} sx={{ width: "100%" }}>
            <GlassCard gradient>
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}
                >
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2,
                      background:
                        "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <DescriptionIcon sx={{ color: "white", fontSize: 24 }} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 800, fontSize: "1rem" }}
                  >
                    CHECKLIST QUESTIONNAIRE
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  {checklistData.map((item, index) => (
                    <Grid item xs={12} sm={6} md={4} key={item.id || index}>
                      <InfoItem
                        label={`${index + 1}. ${item.question}`}
                        value={checklistAnswers[item.id] || "Not Answered"}
                        icon={
                          checklistAnswers[item.id] === "Yes"
                            ? CheckCircleIcon
                            : DescriptionIcon
                        }
                      />
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>
        )}

        {/* DECLARATION SECTION (Conditional) */}
        {declarationRecords.length > 0 && (
          <Grid item xs={12} sx={{ width: "100%" }}>
            <GlassCard gradient>
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}
                >
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2,
                      background:
                        "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <VerifiedIcon sx={{ color: "white", fontSize: 24 }} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 800, fontSize: "1rem" }}
                  >
                    DECLARATION
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  <Grid item xs={12}>
                    <Box
                      sx={{
                        p: 2,
                        border: `2px solid ${formData.nocDeclaration === "Yes" ? "#10B981" : "#EF4444"}`,
                        borderRadius: "8px",
                        backgroundColor:
                          formData.nocDeclaration === "Yes"
                            ? "#ECFDF5"
                            : "#FEF2F2",
                      }}
                    >
                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: 600,
                          color:
                            formData.nocDeclaration === "Yes"
                              ? "#065F46"
                              : "#991B1B",
                          mb: 2,
                        }}
                      >
                        {formData.nocDeclaration === "Yes"
                          ? "✓ All declaration points have been accepted by the employee"
                          : "✗ Declarations were NOT accepted by the employee"}
                      </Typography>

                      <Box
                        sx={{
                          p: 2,
                          backgroundColor: "#FFFFFF",
                          borderRadius: "6px",
                          border: "1px solid #E5E7EB",
                        }}
                      >
                        {declarationRecords.map((record, index) => {
                          const hasHeader = record.content.includes(
                            "<strong>I certify that:</strong>",
                          );
                          return (
                            <Box key={record.id || index} sx={{ mb: 2 }}>
                              {index === 0 && hasHeader && (
                                <Box
                                  sx={{ mb: 2, fontWeight: "bold" }}
                                  dangerouslySetInnerHTML={{
                                    __html:
                                      record.content.split("</strong></p>")[0] +
                                      "</strong></p>",
                                  }}
                                />
                              )}
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                }}
                              >
                                <Checkbox
                                  checked={formData.nocDeclaration === "Yes"}
                                  readOnly
                                  disabled
                                  sx={{
                                    mt: 0.5,
                                    color:
                                      formData.nocDeclaration === "Yes"
                                        ? "#10B981"
                                        : "#9CA3AF",
                                    "&.Mui-checked": { color: "#10B981" },
                                  }}
                                />
                                <Box
                                  sx={{
                                    ml: 1,
                                    flex: 1,
                                    fontSize: "14px",
                                    lineHeight: 1.7,
                                    color: "#374151",
                                  }}
                                  dangerouslySetInnerHTML={{
                                    __html:
                                      hasHeader && index === 0
                                        ? record.content.split(
                                            "</strong></p>",
                                          )[1] || record.content
                                        : record.content,
                                  }}
                                />
                              </Box>
                            </Box>
                          );
                        })}
                      </Box>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default OverviewNoc;
