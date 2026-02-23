/**
 * @fileoverview OverviewTab Component
 * @description
 * Component for displaying an overview of employee information and travel/visit details
 * in a task approval process. Renders structured data in responsive grids within styled
 * glassmorphism cards, using custom InfoItem components for key-value pairs with icons.
 * Designed for integration into tabbed task detail views, pulling data from a task object prop.
 *
 * @author Rakshana
 * @version 2.1
 * @date 11-12-2025
 */

import React from "react";
import { Box, Grid, CardContent, Typography } from "@mui/material";
import {
  Person as PersonIcon,
  LocationOn as LocationIcon,
  Description as DocumentIcon,
  Schedule as ScheduleIcon,
  Verified as VerifiedIcon,
  Speed as SpeedIcon,
  Star as StarIcon,
} from "@mui/icons-material";

/**
 * OverviewTab component provides a comprehensive summary view of task-related employee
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
 * <OverviewTab
 *   GlassCard={CustomGlassCard}
 *   InfoItem={CustomInfoItem}
 * />
 */
const OverviewTab = ({ task, GlassCard, InfoItem }) => {
  return (
    <Box sx={{ p: 3, position: "relative" }}>
      <Grid container spacing={2.5}>
        {/* Employee Information */}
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
                  <PersonIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, color: "#1e293b", fontSize: "1rem" }}
                >
                  Employee Information
                </Typography>
              </Box>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Employee ID"
                    value={task.employeeId}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Name"
                    value={task.employee_name}
                    icon={PersonIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Department"
                    value={task.department}
                    icon={LocationIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Designation"
                    value={task.designation}
                    icon={VerifiedIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <InfoItem
                    label="Date of Appointment"
                    value={task.dateOfAppointment}
                    icon={ScheduleIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <InfoItem
                    label="Initiated On"
                    value={task.initiated}
                    icon={ScheduleIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <InfoItem
                    label="Rating"
                    value={task.rating}
                    isRating
                    icon={StarIcon}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </GlassCard>
        </Grid>

        {/* Travel/Visit Details */}
        <Grid item xs={12}>
          <GlassCard>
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
                  <LocationIcon sx={{ color: "white", fontSize: 24 }} />
                </Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, color: "#1e293b", fontSize: "1rem" }}
                >
                  Travel/Visit Details
                </Typography>
              </Box>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Claim Type"
                    value={task.claim_type}
                    icon={DocumentIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Nature of Visit"
                    value={task.nature_of_visit}
                    icon={DocumentIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Country"
                    value={task.country}
                    icon={LocationIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="City/Town"
                    value={task.city_town}
                    icon={LocationIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Visit From"
                    value={task.visit_from}
                    icon={ScheduleIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Visit To"
                    value={task.visit_to}
                    icon={ScheduleIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Duration (Days)"
                    value={task.duration}
                    icon={SpeedIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Order No"
                    value={task.order_no}
                    icon={VerifiedIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Order Date"
                    value={task.order_date}
                    icon={ScheduleIcon}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <InfoItem
                    label="Cover Page No"
                    value={task.cover_page_no}
                    icon={DocumentIcon}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </GlassCard>
        </Grid>
      </Grid>
    </Box>
  );
};

export default OverviewTab;
