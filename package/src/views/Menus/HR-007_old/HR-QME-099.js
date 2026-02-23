/**
 * @file OverviewQms.js
 * @author Susmitha V
 * @date 13-01-2026
 * @version 1.0
 * @description Quarters Master Management Component for handling quarter master records
 * in approval workflows. This component provides functionality to view quarter master data
 * in a read-only format for approval workflows.
 */

import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Typography,
  CardContent,
  Grid,
  Box,
  CircularProgress,
  Alert,
} from "@mui/material";
import {
  Description as DescriptionIcon,
  Verified as VerifiedIcon,
  Home as HomeIcon,
  Badge as BadgeIcon,
  LocationOn as LocationIcon,
  Apartment as ApartmentIcon,
  Straighten as StraightenIcon,
  CurrencyRupee as CurrencyIcon,
  WaterDrop as WaterDropIcon,
  Event as EventIcon,
  EventAvailable as EventAvailableIcon,
  Person as PersonIcon,
} from "@mui/icons-material";
import { HostName } from "src/assets/host/Host";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import CommonDataTable from "../../../components/ui/Exceltable"; // Data table with CRUD

/**
 * OverviewQms Component - Read-only view of quarters master data
 * @component
 * @param {Object} props - Component props
 * @param {Object} props.task - Task object from TaskDialog containing task summary
 * @param {React.Component} props.GlassCard - GlassCard component for styling
 * @param {React.Component} props.InfoItem - InfoItem component for displaying data
 * @returns {JSX.Element} Rendered OverviewQms component
 */
const OverviewQms = ({ task: propTask, GlassCard, InfoItem }) => {
  // ========================================================================
  // Extract Task ID from the task object
  // ========================================================================
  const taskId = useMemo(() => {
    if (!propTask) {
      return null;
    }

    // Direct task_id property
    if (propTask.task_id) {
      return propTask.task_id;
    }

    // From Records array (your API response structure)
    if (propTask.Records && propTask.Records.length > 0) {
      return propTask.Records[0].task_id;
    }

    // From Data.Records
    if (propTask.Data?.Records && propTask.Data.Records.length > 0) {
      return propTask.Data.Records[0].task_id;
    }

    return null;
  }, [propTask]);

  // ========================================================================
  // State for quarter data
  // ========================================================================
  const [quarterData, setQuarterData] = useState({
    reference_no: "",
    quarters_type: "",
    quarters_category: "",
    building_name: "",
    quarters_number: "",
    display_name: "",
    campus: "",
    floor: "",
    street: "",
    address: "",
    plinth_area: "",
    license_fees: "",
    service_charge: "",
    caution_deposit: "",
    swd_charge: "",
    garage_charges: "",
    quarters_status: "",
    effective_from: "",
    is_servant_quarters: "",
    servant_quarters_no: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [quartersType, setQuartersType] = useState("");
  // Table data state
  const [tableRows, setTableRows] = useState([]); // Rows displayed in data table
  const [userCampusCode, setUserCampusCode] = useState("");

  // ========================================================================
  // Utility Functions
  // ========================================================================
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      // If already in DD-MM-YYYY format
      if (/^\d{2}-\d{2}-\d{4}$/.test(dateString)) return dateString;

      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (value) => {
    if (!value && value !== 0) return "N/A";
    return `₹ ${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // ========================================================================
  // Fetch Quarter Data using task_id
  // ========================================================================
  const fetchQuarterData = async () => {
    if (!taskId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: taskId,
      };

      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(
        `${HostName}/quartersmaster_data_fetch_for_approval`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();

      if (!responseData.Data) {
        throw new Error("No data in response");
      }

      const decryptedData = await decryptData(responseData.Data);

      if (
        decryptedData?.status === 200 &&
        decryptedData?.data?.records?.length > 0
      ) {
        const record = decryptedData.data.records[0];

        // Set quarters type from the record
        setQuartersType(record.quarters_type || "");

        setQuarterData({
          reference_no: record.reference_no || "N/A",
          quarters_type: record.quarters_type || "N/A",
          quarters_category: record.category_name || "N/A",
          building_name: record.building_name || "N/A",
          quarters_number: record.quarters_number || "N/A",
          display_name:
            record.display_name ||
            `${record.building_name || ""}-${record.quarters_number || ""}`,
          campus: record.campus_code || "N/A",
          floor: record.floor_name || "N/A",
          street: record.street || "N/A",
          address: record.address || "N/A",
          plinth_area: record.plinth_area
            ? `${record.plinth_area} sq.ft`
            : "N/A",
          license_fees: formatCurrency(record.licence_fee),
          service_charge: formatCurrency(record.service_charge),
          caution_deposit: formatCurrency(record.caution_deposit),
          swd_charge: formatCurrency(record.swd_charge),
          garage_charges: formatCurrency(record.garage_charges),
          quarters_status: record.quarters_status || "N/A",
          effective_from: formatDate(record.effective_from),
          is_servant_quarters: record.is_servant_quarters === 1 ? "Yes" : "No",
          servant_quarters_no: record.servant_quarters_no || "N/A",
        });

        // Set table rows with the data
        setTableRows([
          {
            campus: record.campus_id || record.campus || "",
            quarters_category: record.category_name || "",
            building_number: record.building_name || "",
            quarters_number: record.quarters_number || "",
            isServantQuarters: record.is_servant_quarters === 1 ? "Yes" : "No",
            servantQuartersNo: record.servant_quarters_no || "",
            effectiveFrom: record.effective_from || "",
            display_name: record.display_name || "",
            floor: record.floor_name || "",
            address: record.address || "",
            street: record.street || "",
            plinth_area: record.plinth_area || "",
            license_fees: record.licence_fee || "",
            service_charge: record.service_charge || "",
            caution_deposit: record.caution_deposit || "",
            swd_charge: record.swd_charge || "",
            garageCharges: record.garage_charges || "",
            quarters_status: record.quarters_status || "",
            campus: record.campus_code || "N/A",
          },
        ]);

        // Get user campus code from cookies
        const userCampus = Cookies.get("campus_code");
        setUserCampusCode(userCampus || "");
      } else {
        throw new Error("No quarter records found");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ========================================================================
  // Fetch data when taskId changes
  // ========================================================================
  useEffect(() => {
    fetchQuarterData();
  }, [taskId]);

  /**
   * Defines table columns configuration based on quarter type
   * @type {Array}
   * @description Column configuration for data table, varies between "New" and "Existing" quarter types
   */
  const tableColumns = useMemo(() => {
    if (quartersType === "New") {
      // For New quarters type: All columns are editable
      return [
        {
          id: "campus",
          label: "Campus",
          type: "dropdown",
          dropdownSource: "campus",
          validation: { required: false },
          readOnly: false,
          defaultValue: userCampusCode || "",
          width: 120,
        },
        {
          id: "quarters_category",
          label: "Quarters Category",
          type: "text",
          required: true,
          readOnly: false,
          allowAlphaNumeric: true,
          width: 120,
        },
        {
          id: "building_number",
          label: "Building Name",
          type: "text",
          required: true,
          readOnly: false,
          allowAlphaNumeric: true,
          width: 120,
        },
        {
          id: "quarters_number",
          label: "Quarters Number",
          type: "text",
          required: true,
          readOnly: false,
          allowAlphaNumeric: true,
          width: 120,
        },
        {
          id: "isServantQuarters",
          label: "Is Servant Quarters",
          type: "dropdown",
          dropdownSource: "isServantQuarters",
          readOnly: false,
          required: false,
          width: 120,
        },
        {
          id: "servantQuartersNo",
          label: "Servant Quarters No",
          type: "text",
          readOnly: false,
          required: false,
          width: 120,
        },
        {
          id: "effectiveFrom",
          label: "Effective From",
          type: "date",
          readOnly: false,
          required: false,
          format: "DD-MM-YYYY",
          width: 120,
        },
        {
          id: "display_name",
          label: "Display Name",
          type: "text",
          required: false,
          readOnly: false,
          width: 120,
        },
        {
          id: "floor",
          label: "Floor",
          type: "text",
          readOnly: false,
          width: 120,
        },
        {
          id: "address",
          label: "Address",
          type: "text",
          readOnly: false,
          required: false,
          width: 120,
        },
        {
          id: "street",
          label: "Street",
          type: "text",
          readOnly: false,
          required: false,
          width: 120,
        },
        {
          id: "plinth_area",
          label: "Plinth Area (sqft)",
          type: "number",
          validation: { required: false },
          readOnly: false,
          width: 120,
        },
        {
          id: "license_fees",
          label: "License Fees (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false,
          width: 120,
        },
        {
          id: "service_charge",
          label: "Service Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false,
          width: 120,
        },
        {
          id: "caution_deposit",
          label: "Caution Deposit (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false,
          width: 120,
        },
        {
          id: "swd_charge",
          label: "SWD Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false,
          width: 120,
        },
        {
          id: "garageCharges",
          label: "Garage Charges (₹)",
          type: "number",
          readOnly: false,
          required: false,
          width: 120,
        },
        {
          id: "quarters_status",
          label: "Quarters Status",
          type: "text",
          readOnly: false,
          width: 120,
        },
      ];
    } else if (quartersType === "Existing") {
      // For Existing quarters type: All columns are read-only
      return [
        {
          id: "campus",
          label: "Campus",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "quarters_category",
          label: "Quarters Category",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "building_number",
          label: "Building Name",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "quarters_number",
          label: "Quarters Number",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "isServantQuarters",
          label: "Is Servant Quarters",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "servantQuartersNo",
          label: "Servant Quarters No",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "effectiveFrom",
          label: "Effective From",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "display_name",
          label: "Display Name",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "floor",
          label: "Floor",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "address",
          label: "Address",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "street",
          label: "Street",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "plinth_area",
          label: "Plinth Area (sqft)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "license_fees",
          label: "License Fees (₹)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "service_charge",
          label: "Service Charge (₹)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "caution_deposit",
          label: "Caution Deposit (₹)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "swd_charge",
          label: "SWD Charge (₹)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "garageCharges",
          label: "Garage Charges (₹)",
          type: "text",
          readOnly: true,
          width: 120,
        },
        {
          id: "quarters_status",
          label: "Quarters Status",
          type: "text",
          readOnly: true,
          width: 120,
        },
      ];
    }
    return []; // Return empty array if quartersType is not set
  }, [quartersType, userCampusCode]);

  // ========================================================================
  // Render States
  // ========================================================================
  if (!taskId) {
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Alert severity="info">No task ID available</Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading quarter details...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Alert severity="error">Error: {error}</Alert>
      </Box>
    );
  }

  const color = "#70B2B2"; // Primary color theme (orange)
  // ========================================================================
  // Main Render
  // ========================================================================
  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={2.5}>
        {/* BASIC INFORMATION */}
        <Grid item xs={12}>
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
                  <HomeIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, fontSize: "1rem" }}
                >
                  QUARTER BASIC INFORMATION
                </Typography>
                {quartersType && (
                  <Typography
                    variant="caption"
                    sx={{
                      ml: 2,
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 1,
                      bgcolor: "#70B2B2",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    {quartersType} Quarters
                  </Typography>
                )}
              </Box>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Reference No"
                    value={quarterData.reference_no}
                    icon={BadgeIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Quarters Type"
                    value={quarterData.quarters_type}
                    icon={DescriptionIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Quarters Category"
                    value={quarterData.quarters_category}
                    icon={DescriptionIcon}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Quarters Status"
                    value={quarterData.quarters_status}
                    icon={VerifiedIcon}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Effective From"
                    value={quarterData.effective_from}
                    icon={EventAvailableIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Is Servant Quarters"
                    value={quarterData.is_servant_quarters}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Servant Quarters No"
                    value={quarterData.servant_quarters_no}
                    icon={BadgeIcon}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </GlassCard>
        </Grid>

        {/* IQuarters Information */}
        <Grid item xs={12}>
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
                  <HomeIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, fontSize: "1rem" }}
                >
                  QUARTERS INFORMATION
                </Typography>
              </Box>

              <CommonDataTable
                columns={tableColumns}
                data={tableRows}
                formFields={[]}
                onAddClick={false}
                onSubmit={false}
                onDelete={false}
                color={color}
                onEditClick={false}
                enableActions={false}
                searchable
                showAddButton={false}
                showExportButton={false}
                showUploadButton={false}
                onUpload={false}
                uploadButtonLabel="Upload Excel Template"
                exportButtonLabel="Download Excel Template"
                excelFileName="QMS_Estate_Master"
                fetchDropdownValues={false}
              />
            </CardContent>
          </GlassCard>
        </Grid>
      </Grid>
    </Box>
  );
};

export default OverviewQms;
