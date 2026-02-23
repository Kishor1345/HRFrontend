/**
 * @fileoverview OverviewQmsStatusMaster Component
 * @description
 * Component for displaying an overview of employee information and travel/visit details
 * in a task approval process. Renders structured data in responsive grids within styled
 * glassmorphism cards, using custom InfoItem components for key-value pairs with icons.
 * Designed for integration into tabbed task detail views, pulling data from a task object prop.
 *
 * @author Rakshana
 * @version 2.1
 * @date 2025-12-11
 */

import React, { use, useEffect, useState } from "react";
import { Box, Grid, CardContent, Typography } from "@mui/material";
import {
  Person as PersonIcon,
  LocationOn as LocationIcon,
  Description as DescriptionIcon,
  Schedule as ScheduleIcon,
  Verified as VerifiedIcon,
  Home as HomeIcon,
  Apartment as ApartmentIcon,
  Badge as BadgeIcon,
  Business as BusinessIcon,
  Work as WorkIcon,
  Phone as PhoneIcon,
  Event as EventIcon,
  EventAvailable as EventAvailableIcon,
  Layers as LayersIcon,
  Category as CategoryIcon,
  Straighten as StraightenIcon,
  CurrencyRupee as CurrencyIcon,
  WaterDrop as WaterDropIcon,
  Opacity as OpacityIcon,
  Build as BuildIcon,
  Security as SecurityIcon,
  Bolt as BoltIcon,
  LocalParking as LocalParkingIcon,
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import Cookies from "js-cookie";

import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
import { useLocation } from "react-router";
import { QUARTERS_MASTER_EU_DATA_FETCH_API } from "./HR-EUQ-003";

/**
 * OverviewQmsStatusMaster component provides a comprehensive summary view of task-related employee
 * and travel details. Organized into two collapsible sections: Employee Information
 * (with ID, name, department, etc.) and Travel/Visit Details (with claim type, dates, etc.).
 * Utilizes a responsive Grid layout for InfoItem displays and supports custom GlassCard
 * for thematic styling. Ideal for quick reference in approval workflows.
 *
 * @component
 * @param {Object} props - The component props
 * @param {Object} props.task - Task data object containing employee and travel details
 * @param {string} props.task.employeeId - Employee ID
 * @param {string} props.task.employee_name - Employee full name
 * @param {string} props.task.department - Department name
 * @param {string} props.task.designation - Job designation
 * @param {string} props.task.dateOfAppointment - Date of appointment
 * @param {string} props.task.initiated - Initiation date
 * @param {string|number} props.task.rating - Employee or task rating
 * @param {string} props.task.claim_type - Type of claim
 * @param {string} props.task.nature_of_visit - Nature of the visit
 * @param {string} props.task.country - Country visited
 * @param {string} props.task.city_town - City or town visited
 * @param {string} props.task.visit_from - Start date of visit
 * @param {string} props.task.visit_to - End date of visit
 * @param {string|number} props.task.duration - Duration in days
 * @param {string} props.task.order_no - Order number
 * @param {string} props.task.order_date - Order date
 * @param {string} props.task.cover_page_no - Cover page number
 * @param {React.Component} props.GlassCard - Custom GlassCard component for card wrappers
 * @param {React.Component} props.InfoItem - Custom InfoItem component for displaying labeled values with icons
 * @returns {JSX.Element} A padded box with grid-based sections for employee and travel info
 * @example
 * <OverviewQmsStatusMaster
 *   GlassCard={CustomGlassCard}
 *   InfoItem={CustomInfoItem}
 * />
 */
const OverviewQmsStatusMaster = ({ task: propTask, GlassCard, InfoItem }) => {
  const location = useLocation();
  const task = propTask || location.state?.task;
  const [quartersDetails, setQartersDetails] = useState([]);
  const sessionId = Cookies.get("session_id");
  const jwtToken = Cookies.get("HRToken");
  const fetchQuarteresDetailsByTaskId = async () => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      task_id: task.id,
    };
    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(QUARTERS_MASTER_EU_DATA_FETCH_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);
    setQartersDetails(decryptedObj.data.records);
  };
  useEffect(() => {
    fetchQuarteresDetailsByTaskId();
  }, []);
  return (
    <>
      <Box sx={{ p: 3, position: "relative" }}>
        <Grid container spacing={2.5}>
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
                    <HomeIcon sx={{ color: "white", fontSize: 24 }} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 800, fontSize: "1rem" }}
                  >
                    PROPERTY INFORMATION
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Reference No"
                      value={quartersDetails?.[0]?.task_info?.reference_no}
                      icon={DescriptionIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Quarters Number"
                      value={
                        quartersDetails?.[0]?.property_info?.quartersnumber
                      }
                      icon={HomeIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Display Name"
                      value={quartersDetails?.[0]?.property_info?.displayname}
                      icon={BadgeIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Address"
                      value={quartersDetails?.[0]?.property_info?.address}
                      icon={LocationIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Street"
                      value={quartersDetails?.[0]?.property_info?.street}
                      icon={LocationIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Floor Id"
                      value={quartersDetails?.[0]?.property_info?.floor_id}
                      icon={LayersIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Floor Name"
                      value={quartersDetails?.[0]?.property_info?.floor_name}
                      icon={LayersIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Quarters Category Name"
                      value={
                        quartersDetails?.[0]?.property_info
                          ?.quarters_category_name
                      }
                      icon={CategoryIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Quarter Status"
                      value={
                        quartersDetails?.[0]?.property_info?.quartersstatus
                      }
                      icon={VerifiedIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Plinth Area"
                      value={quartersDetails?.[0]?.property_info?.plintharea}
                      icon={StraightenIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Building Name"
                      value={quartersDetails?.[0]?.property_info?.building_name}
                      icon={ApartmentIcon}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>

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
                    CURRENT RESIDING EMPLOYEE
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Resident Id"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.resident_id
                      }
                      icon={BadgeIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Resident Name"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.resident_name
                      }
                      icon={PersonIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Department Name"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.departmentname
                      }
                      icon={BusinessIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Designation Name"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.designationname
                      }
                      icon={WorkIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Mobile Number"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.mobilenumber
                      }
                      icon={PhoneIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Date of Occupied"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.dateofoccupied
                      }
                      icon={EventAvailableIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Date of Alloted"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.dateofalloted
                      }
                      icon={EventIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Valid Till"
                      value={
                        quartersDetails?.[0]?.current_residing_employee
                          ?.validtill
                      }
                      icon={ScheduleIcon}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>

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
                    <CurrencyIcon sx={{ color: "white", fontSize: 24 }} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 800, fontSize: "1rem" }}
                  >
                    CHARGES AND FEES
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Licence Fee"
                      value={quartersDetails?.[0]?.charges_and_fees?.licencefee}
                      icon={CurrencyIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Water Charges"
                      value={
                        quartersDetails?.[0]?.charges_and_fees?.watercharges
                      }
                      icon={WaterDropIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="SWD Charges"
                      value={quartersDetails?.[0]?.charges_and_fees?.swdcharges}
                      icon={OpacityIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Service Charges"
                      value={
                        quartersDetails?.[0]?.charges_and_fees?.servicecharges
                      }
                      icon={BuildIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Caution Deposit"
                      value={
                        quartersDetails?.[0]?.charges_and_fees?.cautiondeposit
                      }
                      icon={SecurityIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="EB Charges"
                      value={quartersDetails?.[0]?.charges_and_fees?.ebcharges}
                      icon={BoltIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <InfoItem
                      label="Garage Charges"
                      value={
                        quartersDetails?.[0]?.charges_and_fees?.garagecharges
                      }
                      icon={LocalParkingIcon}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>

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
                    <CheckCircleIcon sx={{ color: "white", fontSize: 24 }} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 800, fontSize: "1rem" }}
                  >
                    STATUS
                  </Typography>
                </Box>

                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Client Quarters Status"
                      value={task.employeeId}
                      icon={CheckCircleIcon}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <InfoItem
                      label="Effective From"
                      value={task.employeeId}
                      icon={EventIcon}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </GlassCard>
          </Grid>

          {/* 
                    {quartersDetails.map((item, index) => (
                        <Grid item xs={12} key={index}>

                            {Object.entries(item).map(([groupKey, groupValue]) => (
                                <GlassCard gradient sx={{ mb: 4 }}>
                                    <CardContent sx={{ p: 3 }}>

                                        <Box key={groupKey}>

                                            <Typography
                                                variant="h6"
                                                sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}
                                            >
                                                {groupKey.replace(/_/g, ' ').toUpperCase()}
                                            </Typography>

                                            <Grid container spacing={2.5}>

                                                {Object.entries(groupValue).map(([fieldKey, fieldValue]) => (
                                                    <Grid item xs={12} sm={6} md={3} key={fieldKey}>
                                                        <InfoItem
                                                            label={fieldKey.replace(/_/g, ' ')}
                                                            value={fieldValue ?? "—"}
                                                        // icon={PersonIcon}
                                                        />
                                                    </Grid>
                                                ))}

                                            </Grid>
                                        </Box>
                                    </CardContent>
                                </GlassCard>
                            ))}

                        </Grid>
                    ))} */}
        </Grid>
      </Box>
    </>
  );
};

export default OverviewQmsStatusMaster;
