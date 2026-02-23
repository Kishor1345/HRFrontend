/**
 * @fileoverview ActivityTab Component
 * @description
 * Component for displaying comments and activity history in a task approval process.
 * Integrates with CommentsHistory to show task approval history with custom role-based styling.
 * Manages session-based rendering for secure comment display.
 *
 * @author Rakshana
 * @version 1.0
 * @date 11-12-2025
 */

import React from 'react';
import { Box, CardContent, Typography } from '@mui/material';
import { ChatBubbleOutline as ChatIcon } from '@mui/icons-material';
import CommentsHistory from "src/components/Process/CommentsSection";
import { getSessionId } from './HR-TAS-008'; // Ensure this path is correct based on your folder structure

/**
 * Custom color scheme for different roles and statuses in the comments history.
 * This object maps role/status names to background and text colors for consistent UI theming.
 * 
 * @constant
 * @type {Object.<string, {bg: string, text: string}>}
 * @property {Object} Initiator - Colors for the Initiator role
 * @property {Object} Approver - Colors for the Approver role
 * @property {Object} Reviewer - Colors for the Reviewer role
 * @property {Object} System - Colors for System-generated comments
 * @property {Object} APPROVED - Colors for approved status
 * @property {Object} REJECTED - Colors for rejected status
 * @property {Object} Default - Fallback colors for undefined roles
 */
const customRoleColors = {
  'Initiator': { bg: "#DBEAFE", text: "#1E40AF" }, 'Approver': { bg: "#FEF3C7", text: "#92400E" },
  'Reviewer': { bg: "#E0E7FF", text: "#3730A3" }, 'System': { bg: "#F3F4F6", text: "#374151" },
  'APPROVED': { bg: "#D1FAE5", text: "#059669" }, 'REJECTED': { bg: "#FEE2E2", text: "#EF4444" }, 'Default': { bg: "#F3F4F6", text: "#374151" },
};

/**
 * ActivityTab component renders a dedicated tab for viewing comments and activity logs
 * related to a specific task in the approval workflow. It uses a glassmorphism-style card
 * to display the history, with an icon header for visual appeal. The component fetches
 * session ID for secure data access and passes custom styling for role-based comments.
 * 
 * @component
 * @param {Object} props - The component props
 * @param {string} props.taskId - Unique identifier for the task to load comments for
 * @param {string} props.processId - Unique identifier for the overall process context
 * @param {React.Component} props.GlassCard - Custom GlassCard component for the card wrapper (e.g., for glassmorphism effects)
 * @returns {JSX.Element} A boxed container with a styled card containing the comments history
 * @example
 * <ActivityTab taskId="task-123" processId="process-456" GlassCard={CustomGlassCard} />
 */
const ActivityTab = ({ taskId, processId, GlassCard }) => {
  return (
    <Box sx={{ p: 3 }}>
      <GlassCard>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 2, background: 'linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChatIcon sx={{ color: 'white', fontSize: 24 }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem' }}>Comments & Activity</Typography>
          </Box>
          <CommentsHistory
            taskId={taskId}
            processId={processId}
            sessionId={getSessionId()}
            roleColors={customRoleColors}
            headerColor="#016B61"
            title="Task Approval History"
            onRefresh={() => { }}
          />
        </CardContent>
      </GlassCard>
    </Box>
  );
};

export default ActivityTab;