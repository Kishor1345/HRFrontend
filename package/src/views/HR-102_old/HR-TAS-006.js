/**
 * @fileoverview FeedbackTab Component
 * @description
 * Component for collecting and managing user feedback on task approval process sections.
 * Features interactive emoji-based rating system, conditional comment fields based on rating flags,
 * submission handling with validation, and display of existing feedback. Integrates with encrypted
 * backend APIs for fetching sections/ratings and submitting feedback. Supports reset triggers for
 * state management and uses Material-UI for responsive, styled UI with glassmorphism effects.
 *
 * @author Rakshana
 * @version 2.1
 * @date 11-12-2025
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Paper,
  Container,
  alpha,
  Chip,
  Alert,
} from "@mui/material";
import {
  TrendingUp,
  RateReview,
  CheckCircle,
} from "@mui/icons-material";
import Cookies from "js-cookie";
import { HostName2 } from "src/assets/host/Host";
import { 
    decryptData, 
    encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

/**
 * Utility function to generate authentication headers for API requests.
 * Retrieves the HRToken from cookies and constructs Bearer authorization headers.
 * Throws a user-friendly error if the token is missing, indicating session expiration.
 * 
 * @returns {Object} HTTP headers object with Content-Type and Authorization.
 * @throws {Error} If no authentication token is found in cookies.
 */
const getAuthHeaders = () => {
  const token = Cookies.get("HRToken");
  if (!token) {
    const error = new Error("No authentication token found");
    error.userMessage = "Your session has expired. Please log in again.";
    throw error;
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

/**
 * Mapping of rating values to emoji icons, colors, and labels for the visual rating system.
 * Used to render interactive emoji ratings from 1 (negative) to 5 (positive).
 * 
 * @constant
 * @type {Array.<Object>}
 * @property {number} value - The numeric rating value (1-5).
 * @property {string} emoji - The Unicode emoji representing the rating.
 * @property {string} color - The hex color code for styling the rating.
 */
const emojiMap = [
  { value: 1, emoji: "😢", color: "#EF5350" },
  { value: 2, emoji: "😕", color: "#FF9800" },
  { value: 3, emoji: "😐", color: "#FDD835" },
  { value: 4, emoji: "😊", color: "#66BB6A" },
  { value: 5, emoji: "🤩", color: "#26A69A" },
];

/**
 * EmojiRating sub-component for interactive rating selection using emojis.
 * Supports hover effects, scaling animations, and accessibility labels.
 * Disables interactions when feedback is already submitted for the section.
 * 
 * @component
 * @param {number|null} value - The current rating value (1-5, or null if unselected).
 * @param {Function} onChange - Callback function to update the rating value.
 * @param {boolean} [disabled=false] - Whether the rating is disabled (e.g., after submission).
 * @param {Function} getLabel - Function to retrieve the label for a given rating value.
 * @returns {JSX.Element} A flexible box containing emoji ratings and optional label.
 */
const EmojiRating = ({ value, onChange, disabled = false, getLabel }) => {
  const [hoveredValue, setHoveredValue] = useState(null);
  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          gap: 0.75,
          justifyContent: "center",
          alignItems: "center",
          mb: 1,
          minHeight: "2.85rem",
          padding: "0.375rem 0",
        }}
      >
        {emojiMap.map((rating) => {
          const isSelected = value === rating.value;
          const isHovered = hoveredValue === rating.value && !disabled;
          const isActive = isSelected || isHovered;
          const label = getLabel(rating.value);
          return (
            <Box
              key={rating.value}
              onClick={!disabled ? () => onChange(rating.value) : undefined}
              onMouseEnter={!disabled ? () => setHoveredValue(rating.value) : undefined}
              onMouseLeave={!disabled ? () => setHoveredValue(null) : undefined}
              sx={{
                cursor: disabled ? "default" : "pointer",
                fontSize: "2rem",
                lineHeight: 1,
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                transform: !disabled && isActive ? "scale(1.15)" : "scale(1)",
                opacity: value > 0 && !isActive ? 0.4 : 1,
                filter: !disabled && isActive ? "brightness(1.1)" : "brightness(1)",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "2.25rem",
                height: "2.55rem",
                "&:hover": !disabled && {
                  transform: "scale(1.15) rotate(5deg)",
                },
                "&::after": {
                  content: '""',
                  position: "absolute",
                  inset: "-3.5px",
                  borderRadius: "50%",
                  background: !disabled && isActive
                    ? `radial-gradient(circle, ${alpha(rating.color, 0.2)} 0%, transparent 70%)`
                    : "transparent",
                  transition: "all 0.3s",
                  zIndex: -1,
                },
              }}
            >
              <span aria-label={label}>{rating.emoji}</span>
            </Box>
          );
        })}
      </Box>
      {value > 0 && (
        <Typography
          variant="caption"
          sx={{
            display: "block",
            textAlign: "center",
            fontWeight: 700,
            color: emojiMap.find((r) => r.value === value)?.color || "#666",
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            transition: "all 0.3s",
          }}
        >
          {getLabel(value)}
        </Typography>
      )}
    </Box>
  );
};

/**
 * FeedbackTab component manages the feedback collection interface for task sections.
 * Fetches feedback sections and rating master data via encrypted APIs, handles rating/comment inputs,
 * validates submissions (e.g., required remarks for low ratings), and updates UI/state accordingly.
 * Displays average rating, submission status, and error/success alerts. Responsive grid layout for sections.
 * 
 * @component
 * @param {any} resetTrigger - Trigger for resetting form state (e.g., on tab change).
 * @param {string} pId - Session or process identifier for API requests.
 * @param {string} token - Authentication token for API calls.
 * @param {React.Component} GlassCard - Custom GlassCard component for styling (optional, not used in this version).
 * @param {string} processId - ID of the process for context in API payloads.
 * @param {string} taskId - ID of the task for context in API payloads.
 * @returns {JSX.Element} A styled container with feedback input cards, ratings, and submission button.
 * @example
 * <FeedbackTab resetTrigger={resetKey} pId="session123" token="abc123" processId="proc456" taskId="task789" GlassCard={CustomGlassCard} />
 */
const FeedbackTab = ({ resetTrigger, pId, token, GlassCard, processId, taskId }) => {
  const [sections, setSections] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [ratingMaster, setRatingMaster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [stepRatings, setStepRatings] = useState({});
  const [stepComments, setStepComments] = useState({});

  const userId = Cookies.get("UserId") || "user123";

  /**
   * Callback to retrieve a human-readable label for a rating value from the rating master.
   * Falls back to a generic label if not found.
   * 
   * @param {number} value - The rating ID to look up.
   * @returns {string} The rating name or fallback label.
   */
  const getLabel = useCallback((value) => {
    const rating = ratingMaster.find(r => r.id === value);
    return rating ? rating.rating_name : `Rating ${value}`;
  }, [ratingMaster]);

  /**
   * Callback to determine if remarks are required for a given rating (based on remarks_flag).
   * 
   * @param {number} value - The rating ID to check.
   * @returns {number} The remarks flag (1 if required, else 0).
   */
  const getRemarksFlag = useCallback((value) => {
    const rating = ratingMaster.find(r => r.id === value);
    return rating ? rating.remarks_flag : 0;
  }, [ratingMaster]);

  /**
   * Callback to retrieve the group ID associated with a rating.
   * 
   * @param {number} value - The rating ID to check.
   * @returns {number} The group ID (defaults to 1).
   */
  const getGroupId = useCallback((value) => {
    const rating = ratingMaster.find(r => r.id === value);
    return rating ? rating.group_id : 1;
  }, [ratingMaster]);

  /**
   * Fetches feedback sections data from the backend via encrypted API.
   * Populates sections, existing feedbacks, and initializes step ratings/comments.
   * 
   * @async
   * @function
   * @throws {Error} If API request fails or data is invalid.
   */
  const fetchSections = async () => {
    if (!pId || !token) {
      return;
    }
    const rawRequestBody = {
      "token": token,
      "P_id": pId,
      "ProcessId": processId,
      "TaskId": taskId
    };
    try {
      const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
      const headers = getAuthHeaders();
      const response = await fetch(`${HostName2}/GetFeedbackSections`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      if (!response.ok) {
        throw new Error(`Failed with status: ${response.status}`);
      }
      const encryptedResponse = await response.json();
      if (!encryptedResponse.Data) {
        throw new Error("No data in response");
      }
      const decryptedResponse = await decryptData(encryptedResponse.Data);
      let records = [];
      if (decryptedResponse.Data && Array.isArray(decryptedResponse.Data.Records)) {
        records = decryptedResponse.Data.Records;
      } else if (Array.isArray(decryptedResponse)) {
        records = decryptedResponse;
      } else if (decryptedResponse.Records && Array.isArray(decryptedResponse.Records)) {
        records = decryptedResponse.Records;
      }
      setSections(records);
      const existingFeedbacks = records
        .filter(s => s.rate_id !== null)
        .map(s => ({
          id: Date.now() + Math.random(),
          step: s.section_name,
          user: s.updated_by || "Previous User",
          rating: s.rate_id,
          comment: s.remarks || "",
          date: s.updated_on || new Date().toISOString().split("T")[0],
        }));
      setFeedbacks(existingFeedbacks);
      setStepRatings(Object.fromEntries(records.map((s) => [s.section_name, s.rate_id || null])));
      setStepComments(Object.fromEntries(records.map((s) => [s.section_name, s.remarks || ""])));
    } catch (e) {
    }
  };

  /**
   * Submits new feedback ratings and comments to the backend via encrypted API.
   * Updates local state with submitted data and resets form fields.
   * 
   * @async
   * @function
   * @param {Array.<string>} sectionsToInsert - Array of section names to submit.
   * @param {Array.<number>} rateIds - Array of rating IDs corresponding to sections.
   * @param {Array.<string>} remarks - Array of comment strings corresponding to sections.
   * @param {Array.<number>} groupIds - Array of group IDs corresponding to ratings.
   * @returns {Promise<Object>} The decrypted API response.
   * @throws {Error} If API request fails or data is invalid.
   */
  const insertFeedback = async (sectionsToInsert, rateIds, remarks, groupIds) => {
    const rawRequestBody = {
      "token": token,
      "P_id": pId,
      "ProcessId": processId,
      "TaskId": taskId,
      "UserId": userId,
      "Sections": sectionsToInsert,
      "RateIds": rateIds,
      "Remarks": remarks,
      "UpdatedBy": sectionsToInsert.map(() => userId),
      "GroupId": groupIds
    };
    try {
      const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
      const headers = getAuthHeaders();
      const response = await fetch(`https://wftest1.iitm.ac.in:5555/InsertFeedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      if (!response.ok) {
        throw new Error(`Failed with status: ${response.status}`);
      }
      const encryptedResponse = await response.json();
      if (!encryptedResponse.Data) {
        throw new Error("No data in response");
      }
      const decryptedResponse = await decryptData(encryptedResponse.Data);
      return decryptedResponse;
    } catch (e) {
      throw e;
    }
  };

  useEffect(() => {
    const fetchRatingMaster = async () => {
      if (!pId || !token) {
        setLoading(false);
        return;
      }
      const rawRequestBody = {
        "P_id": pId,
        "token": token
      };
      try {
        const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
        const headers = getAuthHeaders();
        const response = await fetch(`https://wftest1.iitm.ac.in:5555/GetRatingMaster`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ Data: encryptedPayload }),
        });
        if (!response.ok) {
          throw new Error(`Failed with status: ${response.status}`);
        }
        const encryptedResponse = await response.json();
        if (!encryptedResponse.Data) {
          throw new Error("No data in response");
        }
        const decryptedResponse = await decryptData(encryptedResponse.Data);
        let records = [];
        if (decryptedResponse.Data && Array.isArray(decryptedResponse.Data.Records)) {
          records = decryptedResponse.Data.Records;
        } else if (Array.isArray(decryptedResponse)) {
          records = decryptedResponse;
        } else if (decryptedResponse.Records && Array.isArray(decryptedResponse.Records)) {
          records = decryptedResponse.Records;
        }
        setRatingMaster(records);
      } catch (e) {
      }
    };
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchRatingMaster(), fetchSections()]);
      setLoading(false);
    };
    loadData();
  }, [pId, token, processId, taskId]);

  useEffect(() => {
    if (sections.length > 0) {
      setStepRatings(Object.fromEntries(sections.map((s) => [s.section_name, s.rate_id || null])));
      setStepComments(Object.fromEntries(sections.map((s) => [s.section_name, s.remarks || ""])));
    }
    setSubmitError(null);
  }, [resetTrigger, sections]);
  const allSectionsRated = sections.length > 0 && sections.every(s => s.rate_id !== null);

  const averageRating =
    feedbacks.length > 0
      ? (
          feedbacks.reduce((sum, fb) => sum + fb.rating, 0) / feedbacks.length
        ).toFixed(1)
      : 0;

  const hasFeedback = sections.some((sectionData) => {
    const isRated = sectionData.rate_id !== null;
    if (isRated) {
      return true;
    }
    const rating = stepRatings[sectionData.section_name];
    return rating > 0;
  });

  const isValid = sections.every((sectionData) => {
    const isRated = sectionData.rate_id !== null;
    if (isRated) {
      return true;
    }
    const step = sectionData.section_name;
    const rating = stepRatings[step];
    if (rating == null || rating <= 0) {
      return true;
    }
    const flag = getRemarksFlag(rating);
    const comment = (stepComments[step] || "").trim();
    return flag !== 1 || comment.length > 0;
  });

  /**
   * Handles submission of all new feedback ratings and comments.
   * Validates inputs, calls insertFeedback API, updates state, and manages errors.
   * 
   * @async
   * @function
   */
  const handleSubmitAllFeedback = async () => {
    const sectionsToInsert = [];
    const rateIds = [];
    const remarks = [];
    const groupIds = [];
    const invalidSteps = [];
    sections.forEach((sectionData) => {
      const step = sectionData.section_name;
      const isRated = sectionData.rate_id !== null;
      if (!isRated) {
        const rating = stepRatings[step];
        if (rating > 0) {
          const flag = getRemarksFlag(rating);
          const comment = (stepComments[step] || "").trim();
          if (flag === 1 && comment.length === 0) {
            invalidSteps.push(step);
            return;
          }
          sectionsToInsert.push(step);
          rateIds.push(rating);
          remarks.push(comment);
          groupIds.push(getGroupId(rating));
        }
      }
    });
    if (invalidSteps.length > 0) {
      setSubmitError(`Please provide remarks for low ratings in: ${invalidSteps.join(', ')}`);
      return;
    }
    if (sectionsToInsert.length === 0) {
      setSubmitError("No new feedback to submit.");
      return;
    }
    setSubmitting(true);
    try {
      await insertFeedback(sectionsToInsert, rateIds, remarks, groupIds);
      const newFeedbacks = sectionsToInsert.map((step, index) => ({
        id: feedbacks.length + index + 1,
        step: step,
        user: userId,
        rating: rateIds[index],
        comment: remarks[index],
        date: new Date().toISOString().split("T")[0],
      }));
      setFeedbacks((prev) => [...prev, ...newFeedbacks]);
      setStepRatings((prev) => {
        const newRatings = { ...prev };
        sectionsToInsert.forEach((step) => {
          newRatings[step] = null;
        });
        return newRatings;
      });
      setStepComments((prev) => {
        const newComments = { ...prev };
        sectionsToInsert.forEach((step) => {
          newComments[step] = "";
        });
        return newComments;
      });
      setSections((prev) =>
        prev.map((s) => {
          const index = sectionsToInsert.indexOf(s.section_name);
          if (index !== -1) {
            return {
              ...s,
              rate_id: rateIds[index],
              remarks: remarks[index],
              updated_by: userId,
              updated_on: new Date().toISOString()
            };
          }
          return s;
        })
      );
      setSubmitError(null);
    } catch (e) {
      setSubmitError(`Failed to submit feedback: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Typography>Loading feedback configuration...</Typography>
      </Box>
    );
  }

  if (sections.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Typography>No feedback sections available.</Typography>
      </Box>
    );
  }

  const MAX_CHARS = 150;

  return (
    <Box
      sx={{
        minHeight: "100%",
        py: 2.5,
        px: 1,
        position: "relative",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background:
            "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%)",
          pointerEvents: "none",
        },
      }}
    >
      <Container maxWidth="xl" sx={{ position: "relative", zIndex: 1 }}>
        {/* Show info message when all sections are rated */}
        {allSectionsRated && (
          <Alert severity="success" sx={{ mb: 2 }}>
            All feedback sections have been completed. Thank you for your input!
          </Alert>
        )}
        
        {/* Error Alert */}
        {submitError && (
          <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setSubmitError(null)}>
            {submitError}
          </Alert>
        )}
        
        {/* Feedback Input */}
        <Card
          elevation={0}
          sx={{
            border: "none",
            borderRadius: 2.5,
            mb: 2.5,
            background: "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(20px)",
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              background: "linear-gradient(135deg, #26A69A 0%, #00897B 100%)",
              p: 2.25,
              position: "relative",
              overflow: "hidden",
              "&::before": {
                content: '""',
                position: "absolute",
                top: -70,
                right: -70,
                width: 200,
                height: 200,
                borderRadius: "50%",
              },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                position: "relative",
                zIndex: 1,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    backdropFilter: "blur(10px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <RateReview sx={{ color: "white", fontSize: 26 }} />
                </Box>
                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 800,
                      color: "white",
                      letterSpacing: "-0.25px",
                      mb: 0.25,
                      fontSize: "1.15rem",
                    }}
                  >
                    {allSectionsRated ? "Feedback Completed" : "Submit Your Feedback"}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: alpha("#fff", 0.9),
                      fontWeight: 500,
                      fontSize: "0.825rem",
                    }}
                  >
                    {allSectionsRated 
                      ? "All sections have been rated" 
                      : "Rate your experience and share your thoughts"}
                  </Typography>
                </Box>
              </Box>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 0.75, pr: 0.75 }}
              >
                <TrendingUp sx={{ color: "white", fontSize: 19 }} />
                <Box sx={{ textAlign: "right" }}>
                  <Typography
                    variant="h6"
                    sx={{
                      color: "white",
                      fontWeight: 800,
                      fontSize: "0.95rem",
                      mb: 0.25,
                      letterSpacing: "-0.25px",
                    }}
                  >
                    {averageRating}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: alpha("#fff", 0.8),
                      fontWeight: 500,
                      fontSize: "0.725rem",
                      display: "block",
                    }}
                  >
                    Average Rating
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          <CardContent sx={{ p: 2.5 }}>
            <Grid container spacing={2}>
              {sections.map((sectionData, index) => {
                const step = sectionData.section_name;
                const isRated = sectionData.rate_id !== null;
                const currentRating = stepRatings[step];
                const remarksFlag = getRemarksFlag(currentRating);
                const isCommentRequired = !isRated && currentRating > 0 && remarksFlag === 1;
                const commentError = isCommentRequired && !((stepComments[step] || "").trim().length > 0);
                const currentComment = stepComments[step] || "";
                const charCount = currentComment.length;
                const isNearLimit = charCount > MAX_CHARS * 0.8;
                return (
                  <Grid item xs={12} md={4} key={index}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2.25,
                        border: `1px solid ${alpha("#E0F2F1", 0.5)}`,
                        borderRadius: 2,
                        backgroundColor: "white",
                        height: "100%",
                        transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                        position: "relative",
                        overflow: "visible",
                        "&::before": {
                          content: '""',
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          height: "2px",
                          background:
                            isRated
                              ? "linear-gradient(90deg, #4CAF50, #388E3C)"
                              : "linear-gradient(90deg, #FF9800, #F57C00)",
                          opacity: 0,
                          transition: "opacity 0.3s",
                        },
                        "&:hover": {
                          borderColor: alpha("#26A69A", 0.5),
                          boxShadow: `0 7px 22px ${alpha("#26A69A", 0.15)}`,
                          transform: "translateY(-1.5px)",
                          "&::before": {
                            opacity: 1,
                          },
                        },
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          mb: 1.25,
                        }}
                      >
                        <Typography
                          variant="subtitle2"
                          sx={{
                            fontWeight: 800,
                            color: "#111827",
                            fontSize: "0.9rem",
                            letterSpacing: "-0.15px",
                          }}
                        >
                          {step}
                        </Typography>
                        {isRated && (
                          <Chip
                            icon={<CheckCircle />}
                            label="Rated"
                            size="small"
                            sx={{
                              background:
                                "linear-gradient(135deg, #4CAF50, #388E3C)",
                              color: "white",
                              fontWeight: 700,
                              fontSize: "0.525rem",
                              height: 17,
                              "& .MuiChip-icon": { color: "white", fontSize: 12.5 },
                            }}
                          />
                        )}
                      </Box>
                      <Box sx={{ mb: 1.85, py: 2.55 }}>
                        <EmojiRating
                          value={currentRating}
                          onChange={(newValue) =>
                            setStepRatings((prev) => ({
                              ...prev,
                              [step]: newValue,
                            }))
                          }
                          disabled={isRated}
                          getLabel={getLabel}
                        />
                      </Box>
                      <TextField
                        fullWidth
                        multiline
                        minRows={2}
                        maxRows={4}
                        placeholder={
                          isRated ? undefined : (isCommentRequired ? "Remarks required" : "Share your review")
                        }
                        value={currentComment}
                        onChange={(e) => {
                          const newValue = e.target.value.slice(0, MAX_CHARS);
                          setStepComments((prev) => ({
                            ...prev,
                            [step]: newValue,
                          }));
                        }}
                        disabled={isRated}
                        error={commentError}
                        helperText={commentError ? "Remarks are required for this rating." : undefined}
                        InputProps={{
                          readOnly: isRated,
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 2,
                            fontSize: "0.825rem",
                            backgroundColor: isRated
                              ? alpha("#F5F5F5", 0.5)
                              : alpha("#F1F8E9", 0.7),
                            transition: "all 0.3s",
                            "& fieldset": {
                              borderColor: isRated
                                ? alpha("#9E9E9E", 0.3)
                                : (commentError ? '#d32f2f' : alpha("#AED581", 0.6)),
                              borderWidth: commentError ? 2 : "1px",
                            },
                            "&:hover": !isRated && {
                              backgroundColor: "white",
                              "& fieldset": {
                                borderColor: commentError ? '#d32f2f' : alpha("#26A69A", 0.5),
                              },
                            },
                            "&.Mui-focused": !isRated && {
                              backgroundColor: "white",
                              boxShadow: commentError 
                                ? `0 0 0 3px ${alpha("#d32f2f", 0.1)}` 
                                : `0 0 0 3px ${alpha("#26A69A", 0.1)}`,
                              "& fieldset": {
                                borderColor: commentError ? '#d32f2f' : "#26A69A",
                                borderWidth: 2,
                              },
                            },
                            ...(isRated && {
                              "& .MuiInputBase-input": {
                                color: "#9E9E9E",
                                WebkitTextFillColor: "#9E9E9E",
                              },
                            }),
                          },
                        }}
                      />
                      {!isRated && (
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            textAlign: "right",
                            mt: 0.5,
                            color: isNearLimit ? "error.main" : "text.secondary",
                            fontSize: "0.75rem",
                          }}
                        >
                          {`${charCount}/${MAX_CHARS}`}
                        </Typography>
                      )}
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>
            <Box sx={{ mt: 2.5, display: "flex", justifyContent: "flex-end" }}>
              <Button
                onClick={handleSubmitAllFeedback}
                disabled={allSectionsRated || !hasFeedback || !isValid || loading || submitting}
                variant="contained"
                sx={{
                  background: (!allSectionsRated && hasFeedback && isValid && !submitting)
                    ? "linear-gradient(135deg, #26A69A 0%, #00897B 100%)"
                    : "#E0F2F1",
                  color: (!allSectionsRated && hasFeedback && isValid && !submitting) ? "white" : "#4DB6AC",
                  fontWeight: 800,
                  px: 3.5,
                  py: 1.375,
                  textTransform: "none",
                  borderRadius: 2,
                  fontSize: "0.825rem",
                  letterSpacing: "0.25px",
                  boxShadow: (!allSectionsRated && hasFeedback && isValid && !submitting)
                    ? "0 5px 18px rgba(38, 166, 154, 0.4)"
                    : "none",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  position: "relative",
                  overflow: "hidden",
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    top: 0,
                    left: "-100%",
                    width: "100%",
                    height: "100%",
                    background:
                      "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)",
                    transition: "left 0.5s",
                  },
                  "&:hover": {
                    background: (!allSectionsRated && hasFeedback && isValid && !submitting)
                      ? "linear-gradient(135deg, #00897B 0%, #00695C 100%)"
                      : "#E0F2F1",
                    boxShadow: (!allSectionsRated && hasFeedback && isValid && !submitting)
                      ? "0 9px 26px rgba(38, 166, 154, 0.5)": "none",
                    transform: (!allSectionsRated && hasFeedback && isValid && !submitting) ? "translateY(-2px)" : "none",
                    "&::before": {
                      left: "100%",
                    },
                  },
                  "&:disabled": {
                    background: "#E0F2F1",
                    color: "#4DB6AC",
                  },
                }}
              >
                {submitting ? "Submitting..." : "Submit All Feedback"}
              </Button>
            </Box>
          </CardContent>
        </Card>

      </Container>
    </Box>
  );
};

export default FeedbackTab;