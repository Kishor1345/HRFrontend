/**
 * @fileoverview OverviewQmsCriteria Component
 * @description
 * Component for displaying an overview of employee information and travel/visit details
 * in a task approval process. Renders structured data in responsive grids within styled
 * glassmorphism cards, using custom InfoItem components for key-value pairs with icons.
 * Designed for integration into tabbed task detail views, pulling data from a task object prop.
 *
 * @author Dinesh Ram
 * @version 1.0
 * @date 10-02-2026
 */

import React, { use, useEffect, useState } from 'react';
import CommonDataTable from "../../../components/ui/TableWithExcel";
import { Box, Grid, CardContent, Typography } from '@mui/material';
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
    Home  as QuartersIcon
} from "@mui/icons-material";
import Cookies from "js-cookie";

import {
    decryptData,
    encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { useLocation } from 'react-router';
import { CRITERIA_DATA_FETCH_APPROVAL } from "./HR-CRM-003";
/**
 * OverviewQmsCriteria component provides a comprehensive summary view of task-related employee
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
 * <OverviewQmsCriteria 
 *   GlassCard={CustomGlassCard} 
 *   InfoItem={CustomInfoItem} 
 * />
 */
const OverviewQmsCriteria = ({ task: propTask, GlassCard }) => {
    const location = useLocation();
    const task = propTask || location.state?.task;
    const [criteriaDetails, setCriteriaDetails] = useState([]);
    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken");
    const color = "#016B61";
    const fetchQuarteresDetailsByTaskId = async () => {
        const rawPayload = {
            token: "HRFGVJISOVp1fncC",
            P_id: sessionId,
            task_id: task.id,
        };
        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(CRITERIA_DATA_FETCH_APPROVAL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify({ Data: encryptedPayload }),
        });

        const encryptedResponse = await response.json();
        const decryptedObj = await decryptData(encryptedResponse.Data);
        const responseList = decryptedObj.data.records;

        setCriteriaDetails(responseList[0].criteria);
    };
    useEffect(() => {
        fetchQuarteresDetailsByTaskId();
    }, [])
    const tableColumns = [
        { id: "criteria_id", label: "Criteria" },
        { id: "description", label: "Description" },
        { id: "greatpayname", label: "GP" },
        { id: "levelname", label: "Level" },
    ];
    return (
        <>

            <Box sx={{ p: 3 }}>
                <GlassCard>
                    <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                            <Box sx={{ width: 42, height: 42, borderRadius: 2, background: 'linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <QuartersIcon sx={{ color: 'white', fontSize: 24 }} />
                            </Box>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem' }}>Criteria Master</Typography>
                        </Box>
                        <CommonDataTable
                            columns={tableColumns}
                            data={criteriaDetails}
                            searchable={true}
                            exportExcel={false}
                            headerColor={color}
                        />
                    </CardContent>
                </GlassCard>
            </Box>
        </>
    );
};

export default OverviewQmsCriteria;