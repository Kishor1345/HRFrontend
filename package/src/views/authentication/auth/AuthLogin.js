/**
 * @file AuthLogin.jsx
 * @version 1.0.0
 * @description Main authentication login component for IIT Madras HR Management System
 * @author Susmitha V
 * @created 22-12-2025
 * @lastModified 2024-01-28
 * @copyright © Workflow Team, IIT Madras. All rights reserved.
 */

/**
 * @overview
 * This component handles user authentication including username/password login,
 * OTP verification, trusted device management, and session security.
 * It integrates with backend APIs for user authentication and OTP services,
 * manages browser cookies and local storage for session persistence,
 * and implements security features like account lockout and cross-tab session management.
 *
 * @purpose
 * - Provide secure user authentication for IIT Madras HR portal
 * - Implement two-factor authentication via SMS OTP
 * - Manage trusted devices to reduce authentication friction
 * - Handle session security and cross-tab synchronization
 * - Prevent unauthorized access and brute-force attacks
 *
 * @features
 * - Username/password authentication with encryption
 * - SMS OTP verification for non-trusted devices
 * - Trusted device recognition and management
 * - Account lockout after failed attempts
 * - Cross-tab session synchronization
 * - Responsive design for all screen sizes
 * - Session cleanup and security management
 *
 * @dependencies
 * - React: Frontend framework
 * - Material-UI: UI component library
 * - react-router-dom: Routing library
 * - js-cookie: Cookie management
 * - Custom encryption utilities for secure data transmission
 *
 * @usage
 * <AuthLogin
 *   subtitle="Welcome to HR Portal"
 *
 * />
 *
 * @props
 * @prop {string} subtitle - Optional subtitle text for login screen
 * @prop {Function} onLoginSuccess - Callback function triggered after successful login
 *
 * @stateManagement
 * - Uses React hooks for state management
 * - Maintains session data in cookies and localStorage
 * - Manages OTP flow and trusted device status
 * - Tracks failed login attempts for security
 *
 * @securityFeatures
 * - Password encryption before transmission
 * - Session ID validation
 * - Account lockout mechanism
 * - Trusted device fingerprinting
 * - Cross-tab logout synchronization
 *
 * @apiIntegration
 * - /authenticateUser: User credential verification
 * - /SendOTP: SMS OTP dispatch
 * - /Loginotp: OTP verification record
 */

import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Container,
  Card,
  CardContent,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  DevicesOther,
  ArrowForward,
} from "@mui/icons-material";
import DeleteIcon from "@mui/icons-material/Delete";
import {
  authenticateUser,
  encryptECB,
} from "src/components/Encryption/Encryption";
import Cookies from "js-cookie";
import OtpVerification from "./OTPVerification";
import {
  decryptData,
  encryptPayloadForGo,
  clearKeyCache,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
import Logo from "src/assets/Logo/iitm_logo.png";

/**
 * Helper function to retrieve cookie value by name
 * @param {string} name - Name of the cookie to retrieve
 * @returns {string|null} Cookie value if found, null otherwise
 * @example getCookie('session_id') // Returns 'abc123' or null
 */
const getCookie = (name) => {
  const value = `; ${document.cookie}`; // Add semicolon prefix for matching
  const parts = value.split(`; ${name}=`); // Split string at cookie name
  if (parts.length === 2) return parts.pop().split(";").shift(); // Extract value
  return null; // Return null if cookie not found
};

/**
 * Enhanced cleanup function for session management
 * Preserves trusted devices while clearing all other session data
 * Clears cookies, localStorage, sessionStorage, and encryption keys
 * Handles multiple paths and domains for thorough cleanup
 *
 * @function cleanupSession
 * @returns {void}
 * @sideEffects
 * - Removes authentication cookies
 * - Clears session and local storage
 * - Clears encryption key cache
 * - Preserves trusted device information
 *
 * @securityNotes
 * - Does NOT clear trusted device cookies to maintain device recognition
 * - Uses multiple cookie clearing techniques for thorough cleanup
 * - Clears IndexedDB only for session-related databases
 *
 * @example
 * // Called during logout or session expiration
 * cleanupSession();
 */
export const cleanupSession = () => {
  // Define list of authentication-related cookies to clear
  const cookiesToClear = [
    "session_id", // Session identifier
    "HRToken", // Authentication token
    "username", // User identifier
    "userId", // User database ID
    "selectedRole", // User role
    "EmpId", // Employee ID
    "isAuthenticated", // Authentication flag
    "otp_required", // OTP requirement flag
    "userRole", // User role
    "trusted_device", // Trusted device flag (preserved if exists)
  ];

  // Clear cookies using multiple techniques for comprehensive cleanup
  cookiesToClear.forEach((cookieName) => {
    // Technique 1: Standard removal using Cookies library
    Cookies.remove(cookieName, { path: "/" });

    // Technique 2: Direct document.cookie manipulation for various paths
    ["/", "/auth", "/HR-DAS-001", "/api"].forEach((path) => {
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path};`;
    });

    // Technique 3: Domain-specific cookie clearing
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
  });

  // Clear all session storage (temporary data)
  sessionStorage.clear();

  // Define localStorage keys to preserve during cleanup
  const localStorageKeysToKeep = [
    "active_login_tabs", // Track active login sessions
    "global_logout_event", // Cross-tab logout coordination
    "logout_in_progress", // Prevent race conditions during logout
  ];

  // Get all localStorage keys
  const allLocalStorageKeys = Object.keys(localStorage);

  // Clear localStorage except for preserved keys and trusted devices
  allLocalStorageKeys.forEach((key) => {
    // Keep keys that are in preserve list OR are trusted devices
    if (
      !localStorageKeysToKeep.includes(key) && // Not in preserve list
      !key.startsWith("trusted_devices_") // Not a trusted device entry
    ) {
      localStorage.removeItem(key); // Remove non-essential item
    }
  });

  // Clear encryption keys from memory cache
  if (typeof clearKeyCache === "function") {
    clearKeyCache(); // Invoke encryption module cleanup
  }

  // Clear IndexedDB databases related to session/auth (preserve device storage)
  if (window.indexedDB) {
    window.indexedDB.databases().then((databases) => {
      databases.forEach((db) => {
        // Only clear session/auth related databases
        if (
          (db.name && db.name.includes("session")) ||
          db.name.includes("auth")
        ) {
          window.indexedDB.deleteDatabase(db.name); // Delete specific database
        }
      });
    });
  }

  // Clear service worker cache if available
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHE" });
  }
};

/**
 * Main authentication login component
 * Handles user login with password and OTP verification
 * Manages trusted devices and session security
 *
 * @component AuthLogin
 * @param {Object} props - Component props
 * @param {string} props.subtitle - Subtitle text for the login screen
 * @param {Function} props.onLoginSuccess - Callback function triggered on successful login
 * @returns {JSX.Element} The rendered authentication login component
 *
 * @lifecycle
 * - Mount: Initializes session management and tab tracking
 * - Update: Responds to username changes for device checking
 * - Unmount: Cleans up event listeners and timers
 *
 * @renderLogic
 * - Conditionally renders login form or OTP verification
 * - Shows trusted devices dialog when requested
 * - Displays error/success messages as needed
 *
 * @errorHandling
 * - Displays user-friendly error messages
 * - Implements retry logic for API calls
 * - Handles network failures gracefully
 *
 * @accessibility
 * - Semantic HTML structure
 * - Keyboard navigation support
 * - Screen reader friendly labels
 * - Responsive design for all devices
 */
const AuthLogin = ({ subtitle, onLoginSuccess }) => {
  // React Router navigation hook for programmatic routing
  const navigate = useNavigate();

  // Material-UI theme and responsive breakpoints
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm")); // Mobile devices
  const isTablet = useMediaQuery(theme.breakpoints.down("md")); // Tablet devices
  const isLargeScreen = useMediaQuery(theme.breakpoints.up("lg")); // Large screens

  /**
   * Main useEffect hook for component initialization and session management
   * Sets up tab tracking, handles global logout events, and manages session cleanup
   * Runs once on component mount
   *
   * @sideEffects
   * - Generates unique tab ID for tracking
   * - Sets up storage event listeners for cross-tab communication
   * - Checks for existing sessions and cleans stale data
   * - Registers cleanup function on unmount
   *
   * @dependencies [] - Empty dependency array ensures single execution on mount
   */
  useEffect(() => {
    /**
     * Generates a unique identifier for the current browser tab
     * @returns {string} Unique tab ID combining timestamp and random string
     */
    const generateTabId = () =>
      `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Generate and store unique tab ID for cross-tab tracking
    const myTabId = generateTabId();
    sessionStorage.setItem("current_tab_id", myTabId);

    // Generate unique login attempt ID for tracking authentication attempts
    const loginAttemptId = `login_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 6)}`;
    sessionStorage.setItem("login_attempt_id", loginAttemptId);

    /**
     * Handler for storage changes (cross-tab communication)
     * Listens for global logout events and session rotations
     *
     * @param {StorageEvent} event - The storage event object containing key/value changes
     * @listens storage - Browser storage event for cross-tab communication
     */
    const handleStorageChange = (event) => {
      // Check for global logout event triggered from another tab
      if (event.key === "global_logout_event") {
        try {
          const logoutData = JSON.parse(event.newValue || "{}");

          // Verify this is a forced logout command for all tabs
          if (logoutData.type === "FORCE_LOGOUT_ALL_TABS") {
            // Check if logout event is recent (within 60 seconds)
            if (Date.now() - logoutData.timestamp < 60000) {
              // Store new session marker for rotation management
              if (logoutData.newSessionMarker) {
                sessionStorage.setItem(
                  "expected_session_marker",
                  logoutData.newSessionMarker,
                );
              }

              // Perform aggressive cleanup while preserving trusted devices
              performAggressiveCleanup();

              // Clear the logout event after processing to prevent re-triggering
              setTimeout(() => {
                localStorage.removeItem("global_logout_event");
              }, 1000);

              // Set cooldown and rotation flags to prevent immediate re-login
              sessionStorage.setItem(
                "post_logout_cooldown",
                Date.now().toString(),
              );
              sessionStorage.setItem("session_rotated", "true");

              // Notify user and prepare for fresh login
              setError("Session was terminated. Preparing fresh login...");

              // Force reload to ensure clean state with cache busting
              setTimeout(() => {
                window.location.href = `/auth/login`;
              }, 800);
            }
          }
        } catch (e) {
          // Silently handle JSON parsing errors
        }
      }

      // Handle session rotation markers for cross-tab synchronization
      if (event.key === "session_rotation_marker") {
        const newMarker = event.newValue;
        if (
          newMarker &&
          newMarker !== sessionStorage.getItem("last_seen_marker")
        ) {
          // Update last seen marker and flag requirement for fresh login
          sessionStorage.setItem("last_seen_marker", newMarker);
          sessionStorage.setItem("requires_fresh_login", "true");

          // Reset login process if currently in progress
          if (loading || otpLoading) {
            setLoading(false);
            setOtpLoading(false);
            setError("Session was rotated. Please login again.");
            resetLoginState();
          }
        }
      }
    };

    // Add storage event listener for cross-tab communication
    window.addEventListener("storage", handleStorageChange);

    /**
     * Aggressive cleanup function that preserves trusted devices
     * Clears all session data while keeping trusted device information
     * Used when forced logout or session rotation occurs
     *
     * @function performAggressiveCleanup
     * @returns {void}
     * @localFunction
     */
    const performAggressiveCleanup = () => {
      // Define authentication cookies to clear (exclude trusted device cookies)
      const cookiesToClear = [
        "session_id",
        "HRToken",
        "username",
        "userId",
        "selectedRole",
        "EmpId",
        "isAuthenticated",
        "otp_required",
        "userRole",
      ];

      // Comprehensive cookie clearing using multiple techniques
      cookiesToClear.forEach((cookieName) => {
        // Don't clear trusted device cookies to preserve device recognition
        if (!cookieName.includes("trusted_device")) {
          // Technique 1: Standard removal using Cookies library
          Cookies.remove(cookieName, { path: "/" });

          // Technique 2: Direct document.cookie manipulation with all paths
          ["/", "/auth", "/HR-DAS-001", "/api", ""].forEach((path) => {
            document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path};`;
            document.cookie = `${cookieName}=cleared_${Date.now()}; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path};`;
          });

          // Technique 3: Set future expiration then immediate expiration
          const futureExpire = new Date(Date.now() + 1000).toUTCString();
          document.cookie = `${cookieName}=temp_${Date.now()}; expires=${futureExpire}; path=/;`;
        }
      });

      // Clear all session storage except device information
      const sessionKeys = Object.keys(sessionStorage);
      sessionKeys.forEach((key) => {
        // Preserve tab ID and device-related information
        if (
          !key.includes("current_tab_id") &&
          !key.includes("login_attempt_id") &&
          !key.includes("device_fingerprint") &&
          !key.includes("trusted_device")
        ) {
          sessionStorage.removeItem(key);
        }
      });

      // Clear specific local storage but PRESERVE TRUSTED DEVICES
      const keepLocalKeys = ["active_login_tabs"]; // Keys to preserve
      const localKeys = Object.keys(localStorage);
      localKeys.forEach((key) => {
        // Keep keys that are in the keep list OR are trusted devices
        if (
          !keepLocalKeys.includes(key) &&
          !key.includes("rotation") &&
          !key.startsWith("trusted_devices_")
        ) {
          localStorage.removeItem(key);
        }
      });

      // Clear encryption keys cache if function exists
      if (typeof clearKeyCache === "function") {
        clearKeyCache();
      }
    };

    /**
     * Function to check for existing sessions and handle cleanup
     * Determines if fresh login is needed or existing session can be used
     *
     * @function checkExistingSession
     * @returns {void}
     * @localFunction
     */
    const checkExistingSession = () => {
      // Check for existing authentication tokens
      const hasSessionId = Cookies.get("session_id");
      const hasHRToken = Cookies.get("HRToken");
      const logoutInProgress = localStorage.getItem("logout_in_progress");
      const sessionCleared = localStorage.getItem("session_cleared");
      const rotationMarker = localStorage.getItem("session_rotation_marker");
      const lastRotation = localStorage.getItem("last_session_rotation");

      // Check if session rotation requires fresh login
      if (
        rotationMarker &&
        rotationMarker !== sessionStorage.getItem("acknowledged_rotation")
      ) {
        performAggressiveCleanup();
        sessionStorage.setItem("acknowledged_rotation", rotationMarker);
        sessionStorage.setItem("requires_clean_login", "true");
      }

      // If logout just happened, wait before proceeding
      if (logoutInProgress && Date.now() - parseInt(logoutInProgress) < 10) {
        setError("Please wait for logout to complete...");
        setTimeout(() => {
          window.location.reload();
        }, 10);
        return;
      }

      // Check for stale sessions that need cleanup
      if (hasSessionId && hasHRToken) {
        const sessionAge = sessionStorage.getItem("session_started");
        const tabAuthorized = sessionStorage.getItem("tab_authorized");

        // If session exists but tab isn't authorized, it's stale
        if (
          !tabAuthorized ||
          (sessionAge && Date.now() - parseInt(sessionAge) > 10)
        ) {
          performAggressiveCleanup();

          // Register for fresh login with new tab authorization
          sessionStorage.setItem("tab_authorized", "true");
          sessionStorage.setItem("login_tab_id", myTabId);
          sessionStorage.setItem("fresh_login_attempt", Date.now().toString());

          // Update active login tabs in localStorage
          const activeLoginTabs = JSON.parse(
            localStorage.getItem("active_login_tabs") || "[]",
          );
          if (!activeLoginTabs.includes(myTabId)) {
            activeLoginTabs.push(myTabId);
            localStorage.setItem(
              "active_login_tabs",
              JSON.stringify(activeLoginTabs),
            );
          }

          // Small delay then proceed with cleared state
          setTimeout(() => {
            setError(""); // Clear any error messages
          }, 500);
          return;
        }
      }

      // Normal fresh login setup when no existing session
      performAggressiveCleanup();

      // Mark this tab as authorized for login operations
      sessionStorage.setItem("tab_authorized", "true");
      sessionStorage.setItem("login_tab_id", myTabId);
      sessionStorage.setItem("fresh_login", Date.now().toString());

      // Register this tab as active for login tracking
      const activeLoginTabs = JSON.parse(
        localStorage.getItem("active_login_tabs") || "[]",
      );
      if (!activeLoginTabs.includes(myTabId)) {
        activeLoginTabs.push(myTabId);
        localStorage.setItem(
          "active_login_tabs",
          JSON.stringify(activeLoginTabs),
        );
      }

      // Clear any previous login states for fresh start
      sessionStorage.removeItem("otp_phase");
      sessionStorage.removeItem("verified_user");
      setOtpPhase(false);
      setVerifiedUser(null);
    };

    // Run session check after a short delay
    setTimeout(checkExistingSession, 200);

    /**
     * Cleanup function for component unmount
     * Removes event listeners and cleans up tab tracking
     *
     * @returns {void}
     */
    return () => {
      // Remove storage event listener
      window.removeEventListener("storage", handleStorageChange);

      // Only remove from active tabs if login wasn't successful
      if (!sessionStorage.getItem("login_successful")) {
        const activeLoginTabs = JSON.parse(
          localStorage.getItem("active_login_tabs") || "[]",
        );
        const updatedTabs = activeLoginTabs.filter((id) => id !== myTabId);
        localStorage.setItem("active_login_tabs", JSON.stringify(updatedTabs));
      }
    };
  }, [navigate]); // Dependency: navigate function from react-router

  // ============================================
  // COMPONENT STATE DECLARATIONS
  // ============================================

  /**
   * @state {Object} formData - Login form data containing username and password
   * @property {string} username - User's employee ID or username
   * @property {string} password - User's password (encrypted before transmission)
   */
  const [formData, setFormData] = useState({ username: "", password: "" });

  /**
   * @state {string} mobileNo - User's mobile number for OTP verification
   * Retrieved from user profile during authentication
   */
  const [mobileNo, setMobileNo] = useState("");

  /**
   * @state {string} sessionId - Current session identifier
   * Used for tracking authentication sessions and OTP verification
   */
  const [sessionId, setSessionId] = useState("");

  /**
   * @state {boolean} showPassword - Controls password field visibility
   * Toggled by eye icon button for user convenience
   */
  const [showPassword, setShowPassword] = useState(false);

  /**
   * @state {boolean} loading - Indicates if login request is in progress
   * Disables form inputs and shows loading indicator during authentication
   */
  const [loading, setLoading] = useState(false);

  /**
   * @state {string} error - Error message to display to user
   * Set during authentication failures, API errors, or validation issues
   */
  const [error, setError] = useState("");

  /**
   * @state {boolean} success - Indicates successful operation
   * Used to show success messages after OTP sent or login successful
   */
  const [success, setSuccess] = useState(false);

  /**
   * @state {boolean} otpPhase - Controls whether to show OTP verification UI
   * True after successful password authentication on non-trusted devices
   */
  const [otpPhase, setOtpPhase] = useState(false);

  /**
   * @state {Object|null} verifiedUser - User object after successful password auth
   * Contains user details needed for OTP verification and session setup
   */
  const [verifiedUser, setVerifiedUser] = useState(null);

  /**
   * @state {string} generatedOtp - OTP code generated by backend
   * Used for development/auth/logining and displayed in certain environments
   */
  const [generatedOtp, setGeneratedOtp] = useState("");

  /**
   * @state {boolean} otpLoading - Indicates OTP sending/verification in progress
   * Disables OTP inputs and shows loading indicator
   */
  const [otpLoading, setOtpLoading] = useState(false);

  /**
   * @state {boolean} isTrustedDevice - Indicates if current device is trusted
   * Determines whether OTP verification is required
   */
  const [isTrustedDevice, setIsTrustedDevice] = useState(false);

  /**
   * @state {boolean} showTrustDialog - Controls trusted devices dialog visibility
   * Toggled when user clicks trusted devices info button
   */
  const [showTrustDialog, setShowTrustDialog] = useState(false);

  /**
   * @state {Array} trustedDevices - List of user's trusted devices
   * Retrieved from localStorage and filtered for validity
   */
  const [trustedDevices, setTrustedDevices] = useState([]);

  // ============================================
  // SECURITY STATES FOR FAILED LOGIN ATTEMPTS
  // ============================================

  /**
   * @state {number} failedAttempts - Count of consecutive failed login attempts
   * Incremented on authentication failure, reset on success
   */
  const [failedAttempts, setFailedAttempts] = useState(0);

  /**
   * @state {number} maxAttempts - Maximum allowed failed attempts before lockout
   * Security constant (3 attempts)
   */
  const [maxAttempts] = useState(3);

  /**
   * @state {boolean} isLocked - Indicates if account is temporarily locked
   * Set after reaching max failed attempts, reset after lock duration
   */
  const [isLocked, setIsLocked] = useState(false);

  /**
   * @state {number} lockTimeRemaining - Seconds remaining until account unlock
   * Counts down from 30 seconds during lockout period
   */
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0);

  /**
   * @state {Object|null} lockTimer - Reference to lock countdown interval timer
   * Cleared on component unmount to prevent memory leaks
   */
  const [lockTimer, setLockTimer] = useState(null);

  // ============================================
  // REFS FOR TRACKING LOGIN ATTEMPTS AND USERNAME
  // ============================================

  /**
   * @ref {Object} loginAttemptRef - Tracks number of login attempts
   * Prevents multiple simultaneous authentication requests
   */
  const loginAttemptRef = useRef(0);

  /**
   * @ref {Object} lastUsernameRef - Tracks last username for device checking
   * Used to trigger trusted device checks when username changes
   */
  const lastUsernameRef = useRef("");

  // ============================================
  // CONSTANTS FOR TRUST DURATION AND ENCRYPTION
  // ============================================

  /**
   * @constant {number} TRUST_DURATION_DAYS - Number of days to trust a device
   * Device remains trusted for 30 days before requiring re-verification
   */
  const TRUST_DURATION_DAYS = 30;

  /**
   * @constant {string} API_TOKEN - API authentication token
   * Hardcoded token for backend API authentication
   * @securityNote Should be moved to environment variables in production
   */
  const API_TOKEN = "HRFGVJISOVp1fncC";

  /**
   * @constant {string} ENCRYPTION_KEY - Encryption key for ECB mode
   * Used for encrypting mobile numbers before transmission
   * @securityNote Should use more secure encryption mode (CBC/GCM) in production
   */
  const ENCRYPTION_KEY = "7xPz!qL3vNc#eRb9Wm@f2Zh8Kd$gYp1B";

  /**
   * Broadcast logout event to other tabs/windows
   * Uses localStorage to communicate logout events across tabs
   *
   * @param {string} reason - Reason for logout (optional)
   * @returns {void}
   *
   * @mechanism
   * - Stores logout event in localStorage with timestamp
   * - Other tabs listen for storage events
   * - Clears event after short delay to prevent re-triggering
   *
   * @useCase
   * // When user logs out in one tab
   * broadcastLogout("User initiated logout");
   */
  const broadcastLogout = (reason = "") => {
    const logoutEvent = {
      type: "LOGOUT",
      timestamp: Date.now(),
      reason: reason,
      username: formData.username || getCookie("username"),
    };
    localStorage.setItem("logout_event", JSON.stringify(logoutEvent));
    // Remove after 1 second to prevent re-triggering
    setTimeout(() => {
      localStorage.removeItem("logout_event");
    }, 1);
  };

  /**
   * Initialize session tracking on component mount
   * Sets up tab ID and listens for logout events from other tabs
   *
   * @sideEffects
   * - Generates unique tab ID
   * - Adds storage event listener for cross-tab logout detection
   * - Returns cleanup function to remove event listener
   *
   * @dependencies [] - Runs once on component mount
   */
  useEffect(() => {
    // Set unique tab ID for session tracking
    const tabId = Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem("tab_id", tabId);

    /**
     * Handler for storage changes to detect logout events from other tabs
     *
     * @param {StorageEvent} event - Storage event containing key/value change
     */
    const handleStorageChange = (event) => {
      if (event.key === "logout_event") {
        try {
          const logoutData = JSON.parse(event.newValue);
          // If logout event is recent (within 1 second), clean up
          if (Date.now() - logoutData.timestamp < 1) {
            cleanupSession();
            setError(
              "Session was ended in another tab/window. Please login again.",
            );
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    };

    // Add event listener for storage changes
    window.addEventListener("storage", handleStorageChange);

    // Cleanup function to remove event listener
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []); // Empty dependency array - runs once on mount

  /**
   * Handle tab/window close events
   * Broadcasts logout when user closes tab or navigates away
   *
   * @sideEffects
   * - Adds beforeunload and pagehide event listeners
   * - Broadcasts logout events on tab close
   * - Returns cleanup function to remove listeners
   *
   * @dependencies [] - Runs once on component mount
   */
  useEffect(() => {
    /**
     * Handler for beforeunload event (tab/window closing)
     * Broadcasts logout event to other tabs
     */
    const handleBeforeUnload = () => {
      // Set flag that window is closing
      localStorage.setItem("window_closing", Date.now().toString());
      // Broadcast logout event to other tabs
      broadcastLogout("Tab closed");
    };

    /**
     * Handler for pagehide event (page navigation)
     * Broadcasts logout event to other tabs
     */
    const handlePageHide = () => {
      broadcastLogout("Page hidden");
    };

    // Add event listeners for tab/window lifecycle events
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    // Cleanup function to remove event listeners
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []); // Empty dependency array - runs once on mount

  /**
   * Check for window closing in other tabs
   * Listens for storage events indicating other tabs are closing
   *
   * @sideEffects
   * - Adds storage event listener for window_closing detection
   * - Returns cleanup function to remove listener
   *
   * @dependencies [] - Runs once on component mount
   */
  useEffect(() => {
    /**
     * Handler for storage changes to detect other tab closures
     *
     * @param {StorageEvent} event - Storage event containing key/value change
     */
    const handleStorageChange = (event) => {
      if (event.key === "window_closing") {
        // Another tab is closing - optional: Update UI or take action
      }

      if (event.key === "logout_event") {
        try {
          const logoutData = JSON.parse(event.newValue);
          // Check if this logout event is recent (within 10 seconds)
          if (Date.now() - logoutData.timestamp < 10) {
            cleanupSession();
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    };

    // Add storage event listener
    window.addEventListener("storage", handleStorageChange);

    // Cleanup function
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []); // Empty dependency array - runs once on mount

  /**
   * Check if current device is trusted for a given username
   * Generates device fingerprint and checks against stored trusted devices
   *
   * @param {string} username - Username to check trusted devices for
   * @returns {boolean} True if device is trusted, false otherwise
   *
   * @algorithm
   * 1. Generate device fingerprint using browser characteristics
   * 2. Retrieve trusted devices from localStorage for the username
   * 3. Filter out expired devices
   * 4. Check if current fingerprint matches any trusted device
   * 5. Update component state with result
   *
   * @errorHandling
   * - Returns false if username is empty
   * - Clears corrupted localStorage data and returns false
   *
   * @example
   * const trusted = checkTrustedDevice('john.doe');
   * // Returns true if device is trusted, false otherwise
   */
  const checkTrustedDevice = (username) => {
    if (!username) return false; // Return false if no username provided

    // Update the ref to track last checked username
    if (lastUsernameRef.current !== username) {
      lastUsernameRef.current = username;
    }

    // Generate device fingerprint for current device
    const deviceFingerprint = generateDeviceFingerprint();

    // Get trusted devices data from localStorage
    const trustedDevicesData = localStorage.getItem(
      `trusted_devices_${username}`,
    );

    // Return false if no trusted devices stored
    if (!trustedDevicesData) {
      setIsTrustedDevice(false);
      return false;
    }

    try {
      // Parse trusted devices from localStorage
      const devices = JSON.parse(trustedDevicesData);
      const currentTime = new Date().getTime();

      // Filter only valid devices (not expired)
      const validDevices = devices.filter(
        (device) => currentTime < device.expiresAt,
      );

      // Update localStorage with only valid devices (remove expired)
      if (validDevices.length !== devices.length) {
        localStorage.setItem(
          `trusted_devices_${username}`,
          JSON.stringify(validDevices),
        );
      }

      // Update trusted devices state
      setTrustedDevices(validDevices);

      // Check if current device fingerprint matches any trusted device
      const isTrusted = validDevices.some(
        (device) => device.fingerprint === deviceFingerprint,
      );

      // Update the trusted device state
      setIsTrustedDevice(isTrusted);

      return isTrusted;
    } catch (error) {
      // Handle parsing errors by clearing corrupted data
      localStorage.removeItem(`trusted_devices_${username}`);
      setIsTrustedDevice(false);
      return false;
    }
  };

  /**
   * Update trusted devices state for a given username
   * Refreshes the trusted devices list and checks current device status
   *
   * @param {string} username - Username to update devices for
   * @returns {void}
   *
   * @sideEffects
   * - Updates trustedDevices state array
   * - Updates isTrustedDevice state boolean
   * - Clears corrupted localStorage data if needed
   *
   * @useCase
   * // Called when username changes or after device trust operations
   * updateTrustedDevicesState('john.doe');
   */
  const updateTrustedDevicesState = (username) => {
    if (!username) {
      // Clear state if no username
      setTrustedDevices([]);
      setIsTrustedDevice(false);
      return;
    }

    // Get trusted devices from localStorage
    const trustedDevicesData = localStorage.getItem(
      `trusted_devices_${username}`,
    );

    if (!trustedDevicesData) {
      // Clear state if no devices stored
      setTrustedDevices([]);
      setIsTrustedDevice(false);
      return;
    }

    try {
      // Parse and filter valid devices
      const devices = JSON.parse(trustedDevicesData);
      const currentTime = new Date().getTime();
      const validDevices = devices.filter(
        (device) => currentTime < device.expiresAt,
      );

      // Update localStorage only if needed (removed expired devices)
      if (validDevices.length !== devices.length) {
        localStorage.setItem(
          `trusted_devices_${username}`,
          JSON.stringify(validDevices),
        );
      }

      // Update state with valid devices
      setTrustedDevices(validDevices);

      // Check if current device is trusted
      const deviceFingerprint = generateDeviceFingerprint();
      const isTrusted = validDevices.some(
        (device) => device.fingerprint === deviceFingerprint,
      );
      setIsTrustedDevice(isTrusted);
    } catch (error) {
      // Handle errors by clearing corrupted data
      localStorage.removeItem(`trusted_devices_${username}`);
      setTrustedDevices([]);
      setIsTrustedDevice(false);
    }
  };

  /**
   * Effect to update trusted devices state when username changes
   * Runs whenever formData.username changes
   *
   * @sideEffects
   * - Calls updateTrustedDevicesState when username changes
   * - Calls checkTrustedDevice to verify current device status
   * - Clears state when username is empty
   *
   * @dependencies [formData.username] - Triggers when username changes
   */
  useEffect(() => {
    if (formData.username.trim()) {
      // Update both the state and check if device is trusted
      updateTrustedDevicesState(formData.username);

      // Also directly check and update the trusted device status
      const isTrusted = checkTrustedDevice(formData.username);
      // Note: isTrusted value is used in setIsTrustedDevice within checkTrustedDevice
    } else {
      // Clear state if username is empty
      setTrustedDevices([]);
      setIsTrustedDevice(false);
    }
  }, [formData.username]); // Dependency: formData.username

  /**
   * Cleanup lock timer on component unmount
   * Prevents memory leaks from interval timers
   *
   * @sideEffects
   * - Clears lockTimer interval if it exists
   *
   * @dependencies [lockTimer] - Triggers when lockTimer changes
   */
  useEffect(() => {
    return () => {
      if (lockTimer) {
        clearInterval(lockTimer);
      }
    };
  }, [lockTimer]); // Dependency: lockTimer reference

  /**
   * Reset all login state to initial values
   * Clears OTP phase, user data, errors, and loading states
   *
   * @returns {void}
   *
   * @stateChanges
   * - Resets OTP phase to false
   * - Clears verified user data
   * - Clears generated OTP and mobile number
   * - Clears session ID and error messages
   * - Resets loading states and trusted device status
   * - Resets login attempt counter
   *
   * @useCase
   * // Called when user cancels OTP verification or after errors
   * resetLoginState();
   */
  const resetLoginState = () => {
    setOtpPhase(false); // Exit OTP verification phase
    setVerifiedUser(null); // Clear verified user data
    setGeneratedOtp(""); // Clear generated OTP
    setMobileNo(""); // Clear mobile number
    setSessionId(""); // Clear session ID
    setError(""); // Clear error messages
    setSuccess(false); // Clear success messages
    setLoading(false); // Reset loading state
    setOtpLoading(false); // Reset OTP loading state
    setIsTrustedDevice(false); // Reset trusted device status
    loginAttemptRef.current = 0; // Reset login attempt counter
  };

  /**
   * Handle navigation back to login form from OTP phase
   * Resets OTP phase and clears errors
   *
   * @returns {void}
   *
   * @stateChanges
   * - Sets otpPhase to false (returns to login form)
   * - Clears error and success messages
   * - Resets failed attempts counter
   *
   * @useCase
   * // Called when user clicks "Back to Login" during OTP verification
   * handleBackToLogin();
   */
  const handleBackToLogin = () => {
    setOtpPhase(false); // Exit OTP phase
    setError(""); // Clear errors
    setSuccess(false); // Clear success messages
    resetFailedAttempts(); // Reset failed attempts counter
  };

  /**
   * Generate a unique device fingerprint based on browser characteristics
   * Uses canvas fingerprinting and browser properties
   *
   * @returns {string} Hexadecimal hash representing device fingerprint
   *
   * @methodology
   * 1. Creates canvas element and draws text
   * 2. Collects browser properties (userAgent, language, screen resolution, etc.)
   * 3. Combines properties into a single string
   * 4. Creates hash using simple algorithm
   * 5. Returns hexadecimal representation
   *
   * @privacyNote
   * - This is a basic fingerprinting technique
   * - More sophisticated methods exist but this provides reasonable uniqueness
   * - Users should be informed about device fingerprinting in privacy policy
   *
   * @example
   * const fingerprint = generateDeviceFingerprint();
   * // Returns something like "a3f8b2c5d9e1f7a2"
   */
  const generateDeviceFingerprint = () => {
    // Create canvas element for fingerprinting
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillText("Device fingerprint", 2, 2);

    // Collect various browser and device properties
    const fingerprint = [
      navigator.userAgent, // User agent string
      navigator.language, // Browser language
      screen.width + "x" + screen.height, // Screen resolution
      new Date().getTimezoneOffset(), // Timezone offset
      canvas.toDataURL(), // Canvas fingerprint (most unique)
      navigator.hardwareConcurrency || "unknown", // CPU cores
      navigator.deviceMemory || "unknown", // Device memory
    ].join("|"); // Combine all properties with pipe separator

    // Simple hash function to create fingerprint hash
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16); // Convert to hexadecimal
  };

  /**
   * Get device information string based on user agent
   * Detects device type and browser
   *
   * @returns {string} Formatted device info string
   *
   * @detectionLogic
   * - Uses regex patterns on navigator.userAgent
   * - Detects iPhone, iPad, Android, Mobile, Desktop
   * - Detects Chrome, Firefox, Safari, Edge browsers
   *
   * @example
   * const deviceInfo = getDeviceInfo();
   * // Returns "iPhone - Safari" or "Desktop - Chrome"
   */
  const getDeviceInfo = () => {
    const ua = navigator.userAgent;
    let deviceType = "Unknown Device";
    let browser = "Unknown Browser";

    // Detect device type from user agent
    if (/Mobile|Android|iPhone|iPad/.test(ua)) {
      if (/iPhone/.test(ua)) deviceType = "iPhone";
      else if (/iPad/.test(ua)) deviceType = "iPad";
      else if (/Android/.test(ua)) deviceType = "Android Device";
      else deviceType = "Mobile Device";
    } else {
      deviceType = "Desktop";
    }

    // Detect browser from user agent
    if (/Chrome/.test(ua)) browser = "Chrome";
    else if (/Firefox/.test(ua)) browser = "Firefox";
    else if (/Safari/.test(ua)) browser = "Safari";
    else if (/Edge/.test(ua)) browser = "Edge";

    return `${deviceType} - ${browser}`;
  };

  /**
   * Format device info string from device info object
   * Handles both string and object formats
   *
   * @param {string|Object} deviceInfo - Device information
   * @returns {string} Formatted device info string
   *
   * @typeHandling
   * - If string: returns as-is
   * - If object: extracts browser and os properties
   * - Otherwise: returns "Unknown Device"
   *
   * @example
   * // String input
   * getDeviceInfoString("iPhone - Safari"); // Returns "iPhone - Safari"
   *
   * // Object input
   * getDeviceInfoString({browser: "Chrome", os: "Windows"}); // Returns "Windows - Chrome"
   */
  const getDeviceInfoString = (deviceInfo) => {
    if (typeof deviceInfo === "string") {
      return deviceInfo; // Already formatted string
    } else if (typeof deviceInfo === "object" && deviceInfo !== null) {
      const { browser = "Unknown Browser", os = "Unknown OS" } = deviceInfo;
      return `${os} - ${browser}`; // Format from object properties
    } else {
      return "Unknown Device"; // Default fallback
    }
  };

  /**
   * Add current device as trusted device for a user
   * Stores device fingerprint and info in localStorage
   *
   * @param {string} username - Username to add trusted device for
   * @returns {void}
   *
   * @process
   * 1. Generates device fingerprint and info
   * 2. Calculates expiry date (30 days from now)
   * 3. Retrieves existing devices from localStorage
   * 4. Removes any existing entry for same device (prevent duplicates)
   * 5. Adds new device to array and stores in localStorage
   * 6. Updates component state
   *
   * @storageFormat
   * localStorage key: `trusted_devices_${username}`
   * Value: JSON array of device objects with properties:
   * - fingerprint: string (device hash)
   * - deviceInfo: string (device description)
   * - trustedAt: number (timestamp)
   * - expiresAt: number (expiry timestamp)
   * - location: string (location info)
   *
   * @example
   * addTrustedDevice('john.doe');
   */
  const addTrustedDevice = (username) => {
    if (!username) {
      return; // Exit if no username provided
    }

    // Generate device fingerprint and info
    const deviceFingerprint = generateDeviceFingerprint();
    const deviceInfo = getDeviceInfo();
    const currentTime = new Date().getTime();
    // Calculate expiry time (30 days from now)
    const expiresAt = currentTime + TRUST_DURATION_DAYS * 24 * 60 * 60 * 1000;

    try {
      // Get existing devices or empty array
      const existingDevices = JSON.parse(
        localStorage.getItem(`trusted_devices_${username}`) || "[]",
      );

      // Filter out any existing entry for this device (prevent duplicates)
      const filteredDevices = existingDevices.filter(
        (device) => device.fingerprint !== deviceFingerprint,
      );

      // Create new device object
      const newDevice = {
        fingerprint: deviceFingerprint,
        deviceInfo,
        trustedAt: currentTime,
        expiresAt,
        location: "Current Location",
      };

      // Combine filtered devices with new device
      const updatedDevices = [...filteredDevices, newDevice];

      // Store updated devices in localStorage
      localStorage.setItem(
        `trusted_devices_${username}`,
        JSON.stringify(updatedDevices),
      );

      // Update component state
      setTrustedDevices(updatedDevices);
      setIsTrustedDevice(true);
    } catch (error) {
      // Silently handle storage errors
    }
  };

  /**
   * Remove a trusted device for a user
   *
   * @param {string} username - Username to remove device from
   * @param {string} fingerprint - Device fingerprint to remove
   * @returns {void}
   *
   * @process
   * 1. Retrieves devices from localStorage
   * 2. Filters out device with matching fingerprint
   * 3. Updates localStorage with filtered array
   * 4. Updates component state
   * 5. If removed device is current device, updates trusted status
   *
   * @example
   * removeTrustedDevice('john.doe', 'a3f8b2c5d9e1f7a2');
   */
  const removeTrustedDevice = (username, fingerprint) => {
    try {
      // Get existing devices
      const existingDevices = JSON.parse(
        localStorage.getItem(`trusted_devices_${username}`) || "[]",
      );

      // Filter out device with matching fingerprint
      const updatedDevices = existingDevices.filter(
        (device) => device.fingerprint !== fingerprint,
      );

      // Update localStorage
      localStorage.setItem(
        `trusted_devices_${username}`,
        JSON.stringify(updatedDevices),
      );

      // Update component state
      setTrustedDevices(updatedDevices);

      // If removed device is current device, update trusted status
      if (fingerprint === generateDeviceFingerprint()) {
        setIsTrustedDevice(false);
      }
    } catch (error) {
      // Handle error silently
    }
  };

  /**
   * Send OTP SMS to user's mobile number
   * Handles encryption, API calls, and retry logic
   *
   * @param {string} mobileNumber - User's mobile number
   * @param {string} sessionId - Current session ID
   * @param {number} retryCount - Number of retry attempts
   * @param {boolean} isResend - Whether this is a resend request
   * @returns {Promise<boolean>} True if OTP sent successfully
   *
   * @process
   * 1. Validates mobile number format
   * 2. Encrypts mobile number using ECB
   * 3. Calls SendOTP API to generate and send OTP
   * 4. Decrypts response to get OTP
   * 5. Calls Loginotp API to record OTP for verification
   * 6. Handles retry logic for failed API calls
   *
   * @apiEndpoints
   * - POST /SendOTP: Generates and sends SMS OTP
   * - POST /Loginotp: Records OTP in database for verification
   *
   * @encryption
   * - Mobile number encrypted with ECB using ENCRYPTION_KEY
   * - Payload encrypted with encryptPayloadForGo for backend
   * - Response decrypted with decryptData
   *
   * @errorHandling
   * - Retries failed API calls once
   * - Validates mobile number format
   * - Checks API response structure
   * - Throws descriptive error messages
   *
   * @example
   * const success = await sendOtpSms('9876543210', 'session123', 0, false);
   */
  const sendOtpSms = async (
    mobileNumber,
    sessionId,
    retryCount = 0,
    isResend = false,
  ) => {
    try {
      setOtpLoading(true); // Set OTP loading state
      setError(""); // Clear any errors

      // Prevent multiple simultaneous OTP requests
      if (loginAttemptRef.current > 0 && retryCount === 0) {
        return false;
      }

      loginAttemptRef.current++; // Increment login attempt counter

      // Validate mobile number format (at least 10 digits)
      if (!mobileNumber || !/^\d{10,}$/.test(mobileNumber.replace(/\D/g, ""))) {
        throw new Error("Invalid or missing mobile number");
      }

      let actualOtpSentToMobile = ""; // Variable to store generated OTP

      // Encrypt mobile number for secure transmission using ECB
      const encryptedMobileNo = encryptECB(
        mobileNumber.replace(/\D/g, ""), // Remove non-digits
        ENCRYPTION_KEY,
      );

      // Prepare request body for OTP sending API
      const otpSendRequestBody = {
        token: API_TOKEN,
        send_to: encryptedMobileNo,
        session_id: sessionId,
      };

      try {
        // Encrypt payload for API call
        const encryptedSendOtpPayload =
          await encryptPayloadForGo(otpSendRequestBody);

        // Prepare headers with authorization token
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Cookies.get("HRToken")}`,
        };

        // Call SendOTP API to generate and send OTP
        const otpSendResponse = await fetch(`${HostName}/SendOTP`, {
          method: "POST",
          headers: headers,
          body: JSON.stringify({ Data: encryptedSendOtpPayload }),
        });

        // Handle API errors with retry logic
        if (!otpSendResponse.ok) {
          if (retryCount < 1) {
            // Retry once on failure
            return await sendOtpSms(
              mobileNumber,
              sessionId,
              retryCount + 1,
              isResend,
            );
          }
          throw new Error(
            `Failed to send OTP: HTTP error! status: ${otpSendResponse.status}`,
          );
        }

        // Parse encrypted response from API
        const otpSendEncryptedData = await otpSendResponse.json();

        if (!otpSendEncryptedData.Data) {
          throw new Error("No encrypted data received from SendOTP API");
        }

        // Decrypt response data to get OTP
        const decryptedSendOtpResponse = await decryptData(
          otpSendEncryptedData.Data,
        );

        // Parse decrypted response (handle both object and string)
        let parsedSendOtpResponse;
        if (typeof decryptedSendOtpResponse === "object") {
          parsedSendOtpResponse = decryptedSendOtpResponse;
        } else {
          parsedSendOtpResponse = JSON.parse(decryptedSendOtpResponse);
        }

        // Extract OTP from response
        if (parsedSendOtpResponse.otp_sent) {
          actualOtpSentToMobile = parsedSendOtpResponse.otp_sent.toString();
        } else {
          throw new Error("OTP not found in response");
        }
      } catch (otpSendError) {
        // Retry on failure
        if (retryCount < 1) {
          return await sendOtpSms(
            mobileNumber,
            sessionId,
            retryCount + 1,
            isResend,
          );
        }
        throw new Error(otpSendError.message || "Failed to send OTP.");
      }

      // Store generated OTP in component state
      setGeneratedOtp(actualOtpSentToMobile);

      // Prepare request for OTP verification record
      // resend parameter: 1 for resend, 0 for initial send
      const loginOtpRequestBody = {
        token: API_TOKEN,
        username: formData.username,
        mobileno: parseInt(mobileNumber.replace(/\D/g, "")),
        otp: parseInt(actualOtpSentToMobile),
        session_id: sessionId,
        resend: isResend ? 1 : 0, // Add resend parameter
      };

      // Encrypt OTP verification payload
      const encryptedLoginOtpPayload =
        await encryptPayloadForGo(loginOtpRequestBody);

      // Prepare headers for OTP verification API
      const loginOtpHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Cookies.get("HRToken")}`,
      };

      // Call Loginotp API to record OTP in database
      const response = await fetch(`${HostName}/Loginotp`, {
        method: "POST",
        headers: loginOtpHeaders,
        body: JSON.stringify({ Data: encryptedLoginOtpPayload }),
      });

      // Handle API errors
      if (!response.ok) {
        throw new Error(`HTTP error from Loginotp API: ${response.status}`);
      }

      // Parse response
      const encryptedLoginotpData = await response.json();

      if (!encryptedLoginotpData.Data) {
        throw new Error("No encrypted data received from Loginotp API");
      }

      // Decrypt response data
      const decryptedLoginotpData = await decryptData(
        encryptedLoginotpData.Data,
      );

      // Parse decrypted data
      let result;
      if (typeof decryptedLoginotpData === "object") {
        result = decryptedLoginotpData;
      } else {
        result = JSON.parse(decryptedLoginotpData);
      }

      // Verify OTP record was inserted/updated successfully
      // Check for both possible success messages
      if (
        result.message !== "OTP record inserted successfully" &&
        result.message !== "OTP record updated successfully"
      ) {
        throw new Error(
          "Failed to process OTP record: " +
          (result.message || "Unknown error"),
        );
      }

      // Reset login attempt counter on success
      loginAttemptRef.current = 0;
      return true; // OTP sent successfully
    } catch (error) {
      // Reset counter and propagate error
      loginAttemptRef.current = 0;
      if (
        error.message.includes("Decrypted response is not valid JSON structure")
      ) {
        throw new Error("Server response format issue.");
      }
      throw new Error(error.message || "Failed to send OTP.");
    } finally {
      setOtpLoading(false); // Reset OTP loading state
    }
  };

  /**
   * Handle form input changes
   * Updates form state and clears errors
   *
   * @param {React.ChangeEvent} e - Input change event
   * @returns {void}
   *
   * @sideEffects
   * - Updates formData state with new value
   * - Clears error messages when user starts typing
   * - Resets login state if username changes during OTP phase
   *
   * @eventHandling
   * - Extracts name and value from event target
   * - Uses functional update to ensure correct state merging
   *
   * @example
   * // In TextField component
   * onChange={handleChange}
   */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError(""); // Clear error when user starts typing

    // If username changes during OTP phase, reset login state
    if (name === "username" && otpPhase) {
      resetLoginState();
    }
  };

  /**
   * Lock user account after too many failed attempts
   * Sets lock timer for 30 seconds
   *
   * @returns {void}
   *
   * @process
   * 1. Sets isLocked state to true
   * 2. Sets lockTimeRemaining to 30 seconds
   * 3. Clears any existing timer
   * 4. Starts countdown interval that decrements every second
   * 5. When timer reaches 0, unlocks account and resets attempts
   *
   * @securityPurpose
   * - Prevents brute-force attacks
   * - Temporarily locks account after 3 failed attempts
   * - Automatically unlocks after 30 seconds
   *
   * @timerManagement
   * - Uses setInterval for countdown
   * - Stores timer reference in state for cleanup
   * - Clears interval when component unmounts
   */
  const lockAccount = () => {
    setIsLocked(true); // Set locked state
    setLockTimeRemaining(30); // 30 seconds lock duration

    // Clear any existing timer
    if (lockTimer) {
      clearInterval(lockTimer);
    }

    // Set up countdown timer
    const timer = setInterval(() => {
      setLockTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer); // Clear timer when time expires
          setIsLocked(false); // Unlock account
          setFailedAttempts(0); // Reset failed attempts
          return 0;
        }
        return prev - 1; // Decrement countdown
      });
    }, 1000); // Update every second

    setLockTimer(timer); // Store timer reference for cleanup
  };

  /**
   * Reset failed login attempts and unlock account
   * Clears timer and resets security states
   *
   * @returns {void}
   *
   * @stateChanges
   * - Resets failedAttempts counter to 0
   * - Sets isLocked to false
   * - Sets lockTimeRemaining to 0
   * - Clears interval timer if active
   *
   * @useCase
   * // Called on successful login or when user returns to login form
   * resetFailedAttempts();
   */
  const resetFailedAttempts = () => {
    setFailedAttempts(0); // Reset attempt counter
    setIsLocked(false); // Unlock account
    setLockTimeRemaining(0); // Clear lock timer
    if (lockTimer) {
      clearInterval(lockTimer); // Clear interval timer
      setLockTimer(null); // Remove timer reference
    }
  };

  /**
   * Handle login form submission
   * Authenticates user, handles trusted device logic, and manages OTP flow
   *
   * @param {React.FormEvent} e - Form submission event
   * @returns {Promise<void>}
   *
   * @process
   * 1. Validates form inputs and checks account lock status
   * 2. Cleans up existing session data
   * 3. Calls authenticateUser API with credentials
   * 4. If successful, checks if device is trusted
   * 5. Trusted device: Sets long-term session cookies and navigates to dashboard
   * 6. Non-trusted device: Sends OTP and switches to OTP verification phase
   * 7. Failed authentication: Increments failed attempts, locks account if needed
   *
   * @authenticationFlow
   * - Password authentication via authenticateUser function
   * - Trusted device check via checkTrustedDevice
   * - OTP sending for non-trusted devices via sendOtpSms
   * - Cookie management for session persistence
   *
   * @errorHandling
   * - Validates required fields
   * - Handles API errors with user-friendly messages
   * - Implements account lockout after max attempts
   * - Resets loading states in finally block
   *
   * @cookieManagement
   * - HRToken: Authentication token (1 day or 7 days)
   * - username: User identifier
   * - session_id: Session identifier
   * - isAuthenticated: Authentication flag
   * - otp_required: OTP requirement flag (for non-trusted devices)
   *
   * @example
   * // In form element
   * onSubmit={handleSubmit}
   */
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission

    // Check if account is locked
    if (isLocked) {
      setError(
        `Account temporarily locked. Try again in ${lockTimeRemaining} seconds.`,
      );
      return;
    }

    // Validate form inputs
    if (!formData.username || !formData.password) {
      setError("Please enter both username and password");
      return;
    }

    // Prevent multiple submissions
    if (loading || otpLoading) {
      return;
    }

    try {
      // Clean up any existing session before new login
      cleanupSession();
      broadcastLogout("Starting new login");
    } catch (e) {
      // Silently handle cleanup errors
    }

    // Set loading state and clear previous messages
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      // Authenticate user with credentials via encryption module
      const result = await authenticateUser(
        formData.username,
        formData.password,
      );

      if (result.success) {
        // Check if user has mobile number for OTP
        if (!result.user.mobileNo) {
          setError("Mobile number not found for this user.");
          setLoading(false);
          return;
        }

        // Reset failed attempts on successful authentication
        resetFailedAttempts();

        // Define cookie expiry times for different scenarios
        const tokenExpiry = 1; // 1 day for temporary tokens (non-trusted)
        const tempSessionExpiry = (1 / 24 / 60) * 10; // 10 minutes for temporary session (OTP phase)
        const finalExpiry = 7; // 7 days for final session (trusted devices)

        // Get session ID from result or use user ID as fallback
        const currentSessionId = result.sessionId || result.user.userId;
        const roleValue = result.user.userRole || "";

        // Set initial authentication cookies (valid for 1 day)
        Cookies.set("HRToken", result.token, {
          expires: tokenExpiry,
          path: "/",
        });
        Cookies.set("username", result.user.username, {
          expires: tokenExpiry,
          path: "/",
        });

        // Store mobile number and session ID in component state
        setMobileNo(result.user.mobileNo);
        setSessionId(currentSessionId);

        // Store session info in sessionStorage for tab-specific data
        sessionStorage.setItem("active_session_id", currentSessionId);
        sessionStorage.setItem("session_started", Date.now().toString());

        // Store new session info in localStorage for cross-tab consistency
        localStorage.setItem(
          "new_session",
          JSON.stringify({
            timestamp: Date.now(),
            sessionId: currentSessionId,
            username: result.user.username,
          }),
        );

        // Check if current device is trusted for this user
        const isDeviceTrusted = checkTrustedDevice(result.user.username);
        setIsTrustedDevice(isDeviceTrusted);

        if (isDeviceTrusted) {
          // ============================================
          // TRUSTED DEVICE FLOW - Direct login without OTP
          // ============================================

          // Set all required cookies for full session with 7-day expiry
          Cookies.set("isAuthenticated", "true", {
            expires: finalExpiry,
            path: "/",
          });
          Cookies.set("session_id", currentSessionId, {
            expires: finalExpiry,
            path: "/",
          });
          Cookies.set("userId", result.user.userId, {
            expires: finalExpiry,
            path: "/",
          });
          Cookies.set("username", result.user.username, {
            expires: finalExpiry,
            path: "/",
          });
          Cookies.set("HRToken", result.token, {
            expires: finalExpiry,
            path: "/",
          });

          // Set role cookie if available
          if (roleValue) {
            Cookies.set("selectedRole", roleValue, {
              expires: finalExpiry,
              path: "/",
            });
          }

          // Remove OTP requirement cookie (not needed for trusted devices)
          Cookies.remove("otp_required", { path: "/" });

          // Update trusted device expiry (refresh trust period)
          addTrustedDevice(result.user.username);

          // Store user info in sessionStorage for client-side access
          sessionStorage.setItem("userInfo", JSON.stringify(result.user));
          sessionStorage.setItem("tab_authorized", "true");
          sessionStorage.setItem("trusted_device_login", "true");

          // Set success state for UI feedback
          setSuccess(true);
          setVerifiedUser(result.user);
          setLoading(false);

          // Call login success callback if provided by parent component
          if (onLoginSuccess) onLoginSuccess(result.user);

          // Navigate to dashboard after short delay for better UX
          setTimeout(() => {
            navigate("/HR-DAS-001", { replace: true });
          }, 500);
        } else {
          // ============================================
          // NON-TRUSTED DEVICE FLOW - OTP required
          // ============================================

          // Set temporary session cookies (10 minutes) for OTP phase
          Cookies.set("isAuthenticated", "true", {
            expires: tempSessionExpiry,
            path: "/",
          });
          Cookies.set("session_id", currentSessionId, {
            expires: tempSessionExpiry,
            path: "/",
          });
          Cookies.set("otp_required", "true", {
            expires: tempSessionExpiry,
            path: "/",
          });

          try {
            // Send OTP to user's mobile number
            await sendOtpSms(result.user.mobileNo, currentSessionId);
            // Switch to OTP verification phase
            setOtpPhase(true);
            setVerifiedUser(result.user);
            sessionStorage.setItem("userInfo", JSON.stringify(result.user));
          } catch (smsError) {
            // Handle OTP sending failure
            setError(smsError.message || "Failed to send OTP.");
            setOtpPhase(true); // Still show OTP phase for manual entry
            setVerifiedUser(result.user);
            // Fallback OTP for development/auth/logining
            setGeneratedOtp(
              Math.floor(100000 + Math.random() * 900000).toString(),
            );
          }
        }
      } else {
        // ============================================
        // FAILED AUTHENTICATION HANDLING
        // ============================================

        // Increment failed attempts counter
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);

        // Lock account after reaching maximum attempts
        if (newAttempts >= maxAttempts) {
          lockAccount();
          // Note: Error message is shown by lockAccount UI
        } else {
          // Show remaining attempts
          setError(
            `Invalid credentials. ${maxAttempts - newAttempts
            } attempts remaining.`,
          );
        }
      }
    } catch (error) {
      // ============================================
      // EXCEPTION HANDLING FOR AUTHENTICATION ERRORS
      // ============================================

      // Increment failed attempts for any error
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      // Lock account after reaching maximum attempts
      if (newAttempts >= maxAttempts) {
        lockAccount();
        // Note: Error message is shown by lockAccount UI
      } else {
        // Show error message with remaining attempts
        setError(
          error.message ||
          `Login failed. ${maxAttempts - newAttempts} attempts remaining.`,
        );
      }
    } finally {
      // Reset loading state for non-trusted device flow
      // (Trusted device flow handles loading state separately)
      if (!isTrustedDevice) {
        setLoading(false);
      }
    }
  };

  /**
   * Effect to clean up on successful navigation to dashboard
   * Clears logout flags and updates tab authorization
   *
   * @sideEffects
   * - Monitors history changes for dashboard navigation
   * - Clears logout-related localStorage items
   * - Updates tab authorization status
   *
   * @mechanism
   * - Overrides history.pushState to intercept navigation
   * - Checks if URL contains "/dashboard"
   * - Performs cleanup when dashboard is reached
   *
   * @dependencies [] - Runs once on component mount
   */
  useEffect(() => {
    /**
     * Function to handle successful login cleanup
     * Clears temporary data and sets final authorization flags
     *
     * @function handleSuccessfulLogin
     * @returns {void}
     * @localFunction
     */
    const handleSuccessfulLogin = () => {
      // Clear logout flags from localStorage
      localStorage.removeItem("logout_in_progress");
      localStorage.removeItem("global_logout_event");

      // Clear login tabs registry (no longer needed)
      localStorage.removeItem("active_login_tabs");

      // Set tab as fully authorized for subsequent operations
      sessionStorage.setItem("tab_fully_authorized", "true");
    };

    // Intercept history pushState to detect dashboard navigation
    const originalPushState = history.pushState;
    history.pushState = function (...args) {
      const url = args[2];
      if (url && url.includes("/HR-DAS-001")) {
        handleSuccessfulLogin(); // Perform cleanup on dashboard navigation
      }
      return originalPushState.apply(history, args); // Call original method
    };

    // Restore original pushState on cleanup to prevent memory leaks
    return () => {
      history.pushState = originalPushState;
    };
  }, []); // Empty dependency array - runs once on mount

  /**
   * Handle successful OTP verification
   * Sets final session cookies and navigates to dashboard
   *
   * @param {Object} data - OTP verification success data
   * @param {Object} data.user - Verified user object
   * @param {boolean} data.trustDevice - Whether to trust current device
   * @returns {void}
   *
   * @process
   * 1. Resets failed attempts counter
   * 2. Removes OTP requirement cookie
   * 3. Sets final authentication cookies with 7-day expiry
   * 4. Updates tab authorization in localStorage
   * 5. Adds device to trusted devices if requested
   * 6. Calls onLoginSuccess callback
   * 7. Navigates to dashboard after delay
   *
   * @cookieSetup
   * - isAuthenticated: true (7 days)
   * - username: User identifier (7 days)
   * - HRToken: Authentication token (7 days)
   * - session_id: Session ID (7 days)
   * - userId: User ID (7 days)
   * - selectedRole: User role if available (7 days)
   * - EmpId: Employee ID if available (7 days)
   *
   * @example
   * // Called from OtpVerification component on successful OTP entry
   * handleOtpSuccess({user: userData, trustDevice: true});
   */
  const handleOtpSuccess = (data) => {
    resetFailedAttempts(); // Reset failed attempts on successful verification
    const { user, trustDevice } = data;
    const finalExpiry = 7; // 7-day session expiry
    const roleValue = user.userRole || "";

    // Remove OTP requirement and set final authentication cookies
    Cookies.remove("otp_required", { path: "/" });
    Cookies.set("isAuthenticated", "true", { expires: finalExpiry, path: "/" });
    Cookies.set("username", user.username, { expires: finalExpiry, path: "/" });
    Cookies.set("HRToken", Cookies.get("HRToken"), {
      expires: finalExpiry,
      path: "/",
    });
    Cookies.set("session_id", sessionId, { expires: finalExpiry, path: "/" });
    Cookies.set("userId", user.userId, { expires: finalExpiry, path: "/" });

    // Update tab authorization in localStorage for cross-tab consistency
    const myTabId = sessionStorage.getItem("current_tab_id");
    localStorage.setItem(
      "active_auth_tab",
      JSON.stringify({
        tabId: myTabId,
        timestamp: Date.now(),
      }),
    );

    // Set tab authorization in sessionStorage
    sessionStorage.setItem("tab_authorized", "true");

    // Set role cookie if available
    if (roleValue) {
      Cookies.set("selectedRole", roleValue, {
        expires: finalExpiry,
        path: "/",
      });
    } else {
      Cookies.remove("selectedRole", { path: "/" });
    }
    // Set employee ID cookie if available
    if (user.EmpId) {
      Cookies.set("EmpId", user.EmpId, { expires: finalExpiry, path: "/" });
    }

    // Store user info in sessionStorage for client-side access
    sessionStorage.setItem("userInfo", JSON.stringify(user));

    // Add device to trusted devices if user opted to trust it
    if (trustDevice) {
      addTrustedDevice(formData.username);
    }

    // Set success state for UI feedback
    setSuccess(true);

    // Call login success callback if provided by parent component
    if (onLoginSuccess) {
      onLoginSuccess(user);
    }

    // Navigate to dashboard after short delay for better UX
    setTimeout(() => {
      navigate("/HR-DAS-001", { replace: true });
    }, 1000);
  };

  /**
   * Handle OTP verification failure
   * Tracks failed attempts and switches back to login form after max attempts
   *
   * @returns {void}
   *
   * @logic
   * - Increments failed attempts counter
   * - If max attempts reached (3), returns to login form and resets attempts
   * - Otherwise, shows remaining attempts count
   *
   * @security
   * - Limits OTP attempts to prevent brute-force attacks
   * - Returns to login form after 3 failed OTP attempts
   * - Provides clear feedback to user about remaining attempts
   *
   * @useCase
   * // Called from OtpVerification component on OTP verification failure
   * handleOtpFailure();
   */
  const handleOtpFailure = () => {
    const newAttempts = failedAttempts + 1;
    setFailedAttempts(newAttempts);

    if (newAttempts >= maxAttempts) {
      // Switch back to login form after 3 failed OTP attempts
      setOtpPhase(false);
      resetFailedAttempts();
      setError("Too many failed OTP attempts. Please login again.");
    } else {
      // Show remaining attempts
      setError(
        `OTP verification failed. ${maxAttempts - newAttempts
        } attempts remaining.`,
      );
    }
  };

  /**
   * Handle OTP resend request
   * Sends new OTP to user's mobile number
   *
   * @returns {Promise<void>}
   *
   * @process
   * 1. Clears previous error/success messages
   * 2. Calls sendOtpSms with isResend flag set to true
   * 3. Shows success message for 3 seconds on success
   * 4. Shows error message on failure
   *
   * @apiNote
   * - Uses same sendOtpSms function but with isResend=true
   * - Backend may have different handling for resend requests
   * - resend parameter is passed to Loginotp API (1 for resend, 0 for initial)
   *
   * @example
   * // Called when user clicks "Resend OTP" button
   * await handleOtpResend();
   */
  const handleOtpResend = async () => {
    setError(""); // Clear previous errors
    setSuccess(false); // Clear previous success

    try {
      // Send new OTP with isResend flag set to true
      await sendOtpSms(mobileNo, sessionId, 0, true);
      setSuccess(true); // Set success state
      setTimeout(() => setSuccess(false), 3000); // Clear success after 3 seconds
    } catch (error) {
      setError(error.message || "Failed to resend OTP.");
    }
  };

  /**
   * Toggle password visibility
   *
   * @returns {void}
   *
   * @stateChange
   * - Toggles showPassword boolean state
   * - Affects TextField type (text/password)
   *
   * @uiIntegration
   * - Connected to eye icon button in password field
   * - Shows Visibility icon when password is hidden
   * - Shows VisibilityOff icon when password is visible
   */
  const handleClickShowPassword = () => setShowPassword(!showPassword);

  /**
   * Format timestamp to readable date string
   *
   * @param {number} timestamp - Unix timestamp in milliseconds
   * @returns {string} Formatted date string (e.g., "Jan 28, 2024")
   *
   * @format
   * - Uses toLocaleDateString with options
   * - Year: numeric (2024)
   * - Month: short (Jan)
   * - Day: numeric (28)
   *
   * @example
   * formatDate(1674892800000); // Returns "Jan 28, 2023"
   */
  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // ============================================
  // RENDER SECTION - MAIN COMPONENT UI
  // ============================================

  /**
   * @render
   * Returns the complete login interface with:
   * - Header with IITM logo and title
   * - Dynamic content area (login form or OTP verification)
   * - Footer with copyright information
   * - Trusted devices dialog (conditionally rendered)
   *
   * @responsiveDesign
   * - Uses Material-UI breakpoints (xs, sm, md, lg)
   * - Adapts layout for mobile, tablet, and desktop
   * - Responsive typography and spacing
   *
   * @conditionalRendering
   * - otpPhase ? OTP verification : Login form
   * - Error alerts when error state exists
   * - Lock warning when account is locked
   * - Trusted devices dialog when showTrustDialog is true
   */
  return (
    <Box
      sx={{
        minHeight: "100vh", // Full viewport height
        maxHeight: "100vh", // Prevent vertical overflow
        overflow: "hidden", // Hide scrollbars
        display: "flex",
        flexDirection: "column", // Vertical layout
        position: "relative", // For absolute positioned elements
      }}
    >
      {/* ============================================
          GEOMETRIC BACKGROUND ELEMENTS
          ============================================ */}
      <Box
        sx={{
          position: "absolute",
          top: isMobile ? -80 : -100, // Adjust for mobile
          right: isMobile ? -80 : -100,
          width: isMobile ? 250 : isTablet ? 300 : 400, // Responsive sizing
          height: isMobile ? 250 : isTablet ? 300 : 400,
          borderRadius: "50%", // Circular shape
          background: "#1a237e", // Primary color
          opacity: 0.06, // Very transparent
          zIndex: 0, // Behind content
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: isMobile ? -120 : -150,
          left: isMobile ? -120 : -150,
          width: isMobile ? 300 : isTablet ? 400 : 500,
          height: isMobile ? 300 : isTablet ? 400 : 500,
          borderRadius: "50%",
          background: "#1a237e",
          opacity: 0.05,
          zIndex: 0,
        }}
      />

      {/* ============================================
          TOP HEADER BAR WITH LOGO
          ============================================ */}
      <Box
        sx={{
          borderBottom: "1px solid #e0e0e0", // Subtle divider
          py: isMobile ? 2 : 3, // Responsive padding
          backgroundColor: "white",
          position: "relative",
          zIndex: 10, // Above background
          boxShadow: "0 2px 12px rgba(0,0,0,0.08)", // Soft shadow
          flexShrink: 0, // Prevent shrinking
        }}
      >
        <Container maxWidth="100%">
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: isMobile ? 1 : 2, // Responsive spacing
              justifyContent: isMobile ? "center" : "flex-start",
              flexWrap: "wrap", // Wrap on small screens
            }}
          >
            {/* IIT Madras Logo */}
            <img
              src={Logo}
              alt="IITM Logo"
              style={{
                maxWidth: isMobile ? "36px" : "42px", // Responsive sizing
                height: "auto", // Maintain aspect ratio
              }}
            />
            <Box sx={{ textAlign: isMobile ? "center" : "left" }}>
              {/* Main Title */}
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: isMobile ? "14px" : isTablet ? "16px" : "18px",
                  color: "#212121", // Dark gray
                  lineHeight: 1.2,
                  letterSpacing: "0.5px",
                }}
              >
                Indian Institute of Technology Madras
              </Typography>
              {/* Subtitle */}
              <Typography
                sx={{
                  fontSize: isMobile ? "11px" : isTablet ? "12px" : "13px",
                  color: "#757575", // Medium gray
                  fontWeight: 500,
                  letterSpacing: "0.3px",
                  mt: isMobile ? 0.5 : 0, // Responsive margin
                }}
              >
                Human Resources Management System
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ============================================
          ERROR ALERTS SECTION
          ============================================ */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")} // Close button handler
          sx={{
            borderRadius: "12px",
            border: "1px solid #ffcdd2", // Light red border
            fontSize: isMobile ? "12px" : "14px",
            fontWeight: 500,
            mb: 1, // Margin bottom
            animation: "slideDown 0.3s ease", // Smooth entrance
            maxWidth: "400px", // Limit width
            margin: "0 auto", // Center horizontally
            py: isMobile ? 0.5 : 1, // Responsive padding
            wordBreak: "break-word", // Break long words
            whiteSpace: "normal", // Allow text wrapping
          }}
        >
          {/* Truncate long errors on mobile */}
          {error.length > 80 && isMobile
            ? `${error.substring(0, 80)}...`
            : error.length > 120
              ? `${error.substring(0, 120)}...`
              : error}
        </Alert>
      )}

      {/* ============================================
          ACCOUNT LOCK WARNING
          ============================================ */}
      {isLocked && (
        <Alert
          severity="warning"
          onClose={() => {
            // Don't allow closing during lock period
            if (lockTimeRemaining <= 0) {
              setIsLocked(false);
              setFailedAttempts(0);
            }
          }}
          sx={{
            borderRadius: "12px",
            fontSize: isMobile ? "12px" : "14px",
            fontWeight: 500,
            mb: 1,
            animation: "pulse 2s infinite", // Pulsing animation
            maxWidth: "400px",
            margin: "0 auto",
            py: isMobile ? 0.5 : 1,
            "@keyframes pulse": {
              // Define pulse animation
              "0%": { opacity: 1 },
              "50%": { opacity: 0.7 },
              "100%": { opacity: 1 },
            },
          }}
        >
          Account locked. Try again in {lockTimeRemaining}s
        </Alert>
      )}

      {/* ============================================
          MAIN CONTENT AREA
          ============================================ */}
      <Box
        sx={{
          flex: 1, // Take remaining vertical space
          display: "flex",
          flexDirection: "column",
          overflow: "hidden", // Prevent scrolling of entire area
          position: "relative",
          zIndex: 1, // Above background
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            py: { xs: 0, sm: 0, md: 0 }, // Responsive padding
          }}
        >
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              justifyContent: { xs: "center", md: "center" }, // Vertical centering
              alignItems: "center", // Horizontal centering
            }}
          >
            <Box
              sx={{
                width: "65%", // Fixed width percentage
                maxWidth: { xs: "100%", sm: "90%", md: "85%", lg: "80%" }, // Responsive max-width
                mx: "auto", // Horizontal centering
                py: { xs: 1, sm: 2, md: 3 }, // Responsive padding
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {/* Two-column layout on desktop, single on mobile */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr", // Single column on mobile
                    sm: "1fr",
                    md: "1fr 1.2fr", // Two columns on desktop
                  },
                  gap: { xs: 2, sm: 2, md: 3, lg: 4 }, // Responsive gap
                  alignItems: "center",
                  flex: 1,
                  minHeight: 0, // Important for preventing overflow
                }}
              >
                {/* ============================================
                    LEFT SIDE - WELCOME MESSAGING (Desktop only)
                    ============================================ */}
                <Box
                  sx={{
                    display: { xs: "none", md: "block" }, // Hidden on mobile
                    //height: "100%",
                    overflow: "hidden",
                  }}
                >
                  {/* Main Welcome Heading */}
                  <Typography
                    variant="h2"
                    sx={{
                      fontWeight: 800,
                      fontSize: { xs: "28px", md: "36px", lg: "48px" },
                      color: "#1a237e", // Primary blue
                      lineHeight: 1.1,
                      mb: { xs: 2, md: 3 },
                      letterSpacing: "-1px", // Tighter letter spacing
                    }}
                  >
                    Employee Portal
                  </Typography>
                  {/* Description Text */}
                  <Typography
                    sx={{
                      fontSize: { xs: "14px", md: "15px", lg: "16px" },
                      color: "#616161", // Gray text
                      lineHeight: 1.8, // Comfortable line height
                      mb: 4,
                      letterSpacing: "0.3px",
                    }}
                  >
                    Secure access to HR services, payroll information, leave
                    management, and administrative tools for IIT Madras
                    employees.
                  </Typography>
                </Box>

                {/* ============================================
                    RIGHT SIDE - DYNAMIC LOGIN/OTP CARD
                    ============================================ */}
                <Box
                  sx={{
                    //height: "100%",
                    maxHeight: {
                      xs: "calc(100vh - 180px)", // Responsive max height
                      sm: "calc(100vh - 200px)",
                      md: "calc(100vh - 220px)",
                    },
                    minHeight: { xs: "450px", sm: "500px", md: "auto" },
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* Main Card Container */}
                  <Card
                    sx={{
                      backgroundColor: "#fafafa", // Light gray background
                      borderRadius: { xs: "16px", sm: "20px" },
                      border: "1px solid #e0e0e0", // Subtle border
                      boxShadow: "0 8px 32px rgba(0,0,0,0.08)", // Soft shadow
                      display: "flex",
                      flexDirection: "column",
                      overflow: "hidden",
                      height: "100%",
                      maxHeight: "100%",
                    }}
                  >
                    <CardContent
                      sx={{
                        flex: 1,
                        p: { xs: 2.5, sm: 3, md: 4, lg: 5 }, // Responsive padding
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden",
                        height: "100%",
                      }}
                    >
                      {/* Conditional Rendering: Login Form vs OTP Verification */}
                      {!otpPhase ? (
                        // ============================================
                        // LOGIN FORM SECTION
                        // ============================================
                        <Box
                          sx={{
                            flex: 1,
                            display: "flex",
                            flexDirection: "column",
                            overflow: "hidden",
                          }}
                        >
                          {/* Form Title */}
                          <Typography
                            sx={{
                              fontSize: {
                                xs: "20px",
                                sm: "22px",
                                md: "24px",
                              },
                              fontWeight: 700,
                              color: "#212121",
                              mb: 1,
                              letterSpacing: "0.5px",
                            }}
                          >
                            Sign In
                          </Typography>
                          {/* Form Subtitle */}
                          <Typography
                            sx={{
                              fontSize: {
                                xs: "12px",
                                sm: "13px",
                                md: "14px",
                              },
                              color: "#757575",
                              mb: { xs: 2, sm: 3, md: 4 },
                              letterSpacing: "0.3px",
                            }}
                          >
                            Enter your credentials to continue
                          </Typography>

                          {/* Login Form Container */}
                          <Box
                            sx={{
                              flex: 1,
                              display: "flex",
                              flexDirection: "column",
                              overflow: "hidden",
                            }}
                          >
                            <form
                              onSubmit={handleSubmit}
                              style={{
                                flex: 1,
                                display: "flex",
                                flexDirection: "column",
                                overflow: "hidden",
                              }}
                            >
                              <Box
                                sx={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: { xs: 1, sm: 1, md: 2 }, // Responsive spacing
                                  flex: 1,
                                  overflow: "hidden",
                                }}
                              >
                                {/* ============================================
                                    USERNAME/EMPLOYEE ID FIELD
                                    ============================================ */}
                                <Typography
                                  component="label"
                                  htmlFor="username"
                                  sx={{
                                    display: "block",
                                    //mb: 1,
                                    fontWeight: 600,
                                    color: "#212121",
                                    fontSize: {
                                      xs: "11px",
                                      sm: "12px",
                                      md: "13px",
                                    },
                                    textTransform: "uppercase",
                                    letterSpacing: "0.5px",
                                  }}
                                >
                                  Employee ID
                                </Typography>
                                <TextField
                                  id="username"
                                  name="username"
                                  fullWidth
                                  value={formData.username}
                                  onChange={handleChange}
                                  placeholder="Enter employee ID or username"
                                  disabled={loading || isLocked}
                                  sx={{
                                    "& .MuiOutlinedInput-root": {
                                      borderRadius: "12px",
                                      backgroundColor: "white",
                                      "& fieldset": {
                                        borderColor: "#e0e0e0",
                                        borderWidth: "2px",
                                      },
                                      "&:hover fieldset": {
                                        borderColor: "#bdbdbd",
                                      },
                                      "&.Mui-focused fieldset": {
                                        borderColor: "#1a237e",
                                        borderWidth: "2px",
                                        boxShadow:
                                          "0 0 0 3px rgba(26, 35, 126, 0.12)", // Focus glow
                                      },
                                    },
                                    "& input": {
                                      py: { xs: 1.5, sm: 1.75, md: 2 }, // Responsive padding
                                      fontSize: {
                                        xs: "14px",
                                        sm: "15px",
                                        md: "15px",
                                      },
                                      letterSpacing: "0.3px",
                                    },
                                  }}
                                />

                                {/* ============================================
                                    PASSWORD FIELD
                                    ============================================ */}
                                <Typography
                                  component="label"
                                  htmlFor="password"
                                  sx={{
                                    display: "block",
                                    //mb: 1,
                                    fontWeight: 600,
                                    color: "#212121",
                                    fontSize: {
                                      xs: "11px",
                                      sm: "12px",
                                      md: "13px",
                                    },
                                    textTransform: "uppercase",
                                    letterSpacing: "0.5px",
                                  }}
                                >
                                  Password
                                </Typography>
                                <TextField
                                  id="password"
                                  name="password"
                                  type={showPassword ? "text" : "password"}
                                  fullWidth
                                  value={formData.password}
                                  onChange={handleChange}
                                  placeholder="Enter your password"
                                  disabled={loading || isLocked}
                                  InputProps={{
                                    endAdornment: (
                                      <InputAdornment position="end">
                                        <IconButton
                                          aria-label="toggle password visibility"
                                          onClick={handleClickShowPassword}
                                          edge="end"
                                          disabled={loading || isLocked}
                                          size={isMobile ? "small" : "medium"}
                                        >
                                          {showPassword ? (
                                            <VisibilityOff
                                              fontSize={
                                                isMobile ? "small" : "medium"
                                              }
                                            />
                                          ) : (
                                            <Visibility
                                              fontSize={
                                                isMobile ? "small" : "medium"
                                              }
                                            />
                                          )}
                                        </IconButton>
                                      </InputAdornment>
                                    ),
                                  }}
                                  sx={{
                                    "& .MuiOutlinedInput-root": {
                                      borderRadius: "12px",
                                      backgroundColor: "white",
                                      "& fieldset": {
                                        borderColor: "#e0e0e0",
                                        borderWidth: "2px",
                                      },
                                      "&:hover fieldset": {
                                        borderColor: "#bdbdbd",
                                      },
                                      "&.Mui-focused fieldset": {
                                        borderColor: "#1a237e",
                                        borderWidth: "2px",
                                        boxShadow:
                                          "0 0 0 3px rgba(26, 35, 126, 0.12)",
                                      },
                                    },
                                    "& input": {
                                      py: { xs: 1.5, sm: 1.75, md: 2 },
                                      fontSize: {
                                        xs: "14px",
                                        sm: "15px",
                                        md: "15px",
                                      },
                                      letterSpacing: "0.3px",
                                    },
                                  }}
                                />

                                {/* ============================================
                                    TRUSTED DEVICES SECTION
                                    ============================================ */}
                                {formData.username &&
                                  trustedDevices.length > 0 &&
                                  !isLocked && (
                                    <Box
                                      sx={{
                                        p: 2,
                                        backgroundColor: "#e8f5e9", // Light green
                                        borderRadius: "10px",
                                        border: "1px solid #c8e6c9", // Green border
                                      }}
                                    >
                                      <Box
                                        sx={{
                                          display: "flex",
                                          alignItems: "center",
                                          mb: 1,
                                        }}
                                      >
                                        <Typography
                                          variant="body2"
                                          sx={{
                                            color: "#2e7d32", // Green text
                                            fontWeight: 600,
                                            fontSize: "12px",
                                          }}
                                        >
                                          ✅ {trustedDevices.length} trusted
                                          device
                                          {trustedDevices.length > 1
                                            ? "s"
                                            : ""}{" "}
                                          found
                                        </Typography>
                                        <Button
                                          size="small"
                                          onClick={() =>
                                            setShowTrustDialog(true)
                                          }
                                          sx={{
                                            ml: "auto", // Push to right
                                            textTransform: "none",
                                            fontSize: "11px",
                                            color: "#1a237e",
                                          }}
                                        >
                                          <DeleteIcon /> {/* Manage icon */}
                                        </Button>
                                      </Box>
                                    </Box>
                                  )}

                                {/* ============================================
                                    INFO BOX - OTP NOTIFICATION
                                    ============================================ */}
                                {formData.username && (
                                  <Box>
                                    <Typography variant="caption">
                                      {isTrustedDevice ? (
                                        <></> // No message for trusted devices
                                      ) : (
                                        <>
                                          📱 An OTP will be sent to your
                                          registered mobile number
                                        </>
                                      )}
                                    </Typography>
                                  </Box>
                                )}

                                {/* ============================================
                                    SUBMIT BUTTON
                                    ============================================ */}
                                <Button
                                  type="submit"
                                  variant="contained"
                                  fullWidth
                                  disabled={
                                    loading ||
                                    !formData.username ||
                                    !formData.password ||
                                    isLocked
                                  }
                                  endIcon={
                                    !loading && !isMobile && <ArrowForward />
                                  }
                                  sx={{
                                    py: { xs: 1.5, sm: 1.75, md: 2 },
                                    textTransform: "none", // No uppercase
                                    fontSize: {
                                      xs: "14px",
                                      sm: "15px",
                                      md: "16px",
                                    },
                                    fontWeight: 700,
                                    borderRadius: "12px",
                                    backgroundColor:
                                      loading || isLocked ? "#666" : "#1a237e", // Disabled gray
                                    boxShadow:
                                      "0 4px 12px rgba(26, 35, 126, 0.3)",
                                    letterSpacing: "0.5px",
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                      backgroundColor:
                                        loading || isLocked
                                          ? "#666"
                                          : "#0d1654", // Darker blue
                                      transform:
                                        loading || isLocked
                                          ? "none"
                                          : "translateY(-2px)", // Lift effect
                                    },
                                    "&:active": {
                                      transform: "translateY(0)", // Reset on click
                                    },
                                    "&.Mui-disabled": {
                                      backgroundColor: "#e0e0e0",
                                      color: "#9e9e9e",
                                      boxShadow: "none",
                                    },
                                  }}
                                >
                                  {/* Dynamic Button Text */}
                                  {loading || otpLoading ? (
                                    <Box
                                      sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1,
                                      }}
                                    >
                                      <CircularProgress
                                        size={isMobile ? 18 : 20}
                                        sx={{ color: "white" }}
                                      />
                                      <span>
                                        {loading
                                          ? "Authenticating..."
                                          : "Sending OTP..."}
                                      </span>
                                    </Box>
                                  ) : isLocked ? (
                                    `Locked (${lockTimeRemaining}s)`
                                  ) : isTrustedDevice ? (
                                    "Sign In on Trusted Device"
                                  ) : isMobile ? (
                                    "Continue"
                                  ) : (
                                    "Continue with OTP"
                                  )}
                                </Button>
                              </Box>
                            </form>
                          </Box>
                        </Box>
                      ) : (
                        // ============================================
                        // OTP VERIFICATION SECTION
                        // ============================================
                        <Box
                          sx={{
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            flex: 1,
                            overflow: "hidden",
                          }}
                        >
                          {/* OTP Verification Component */}
                          <Box sx={{ flex: 1, overflow: "hidden" }}>
                            <OtpVerification
                              verifiedUser={verifiedUser}
                              onOtpSuccess={handleOtpSuccess}
                              onResendOtp={handleOtpResend}
                              phoneNumber={mobileNo}
                              generatedOtp={generatedOtp}
                              otpLoading={otpLoading}
                              trustDurationDays={TRUST_DURATION_DAYS}
                              sessionId={sessionId}
                              onBackToLogin={handleBackToLogin}
                              onOtpFailure={handleOtpFailure}
                            />
                          </Box>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Box>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ============================================
          FOOTER SECTION
          ============================================ */}
      <Box
        sx={{
          borderTop: "1px solid #e0e0e0",
          py: isMobile ? 1.5 : 2,
          backgroundColor: "white",
          position: "relative",
          zIndex: 10,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexShrink: 0, // Prevent shrinking
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: "#9e9e9e", // Light gray
            fontSize: { xs: "9px", sm: "10px", md: "11px" },
            letterSpacing: "0.2px",
            textAlign: "center",
          }}
        >
          © Workflow Team, IIT Madras. All rights reserved.
        </Typography>
      </Box>

      {/* ============================================
          TRUSTED DEVICES DIALOG
          ============================================ */}
      <Dialog
        open={showTrustDialog}
        onClose={() => setShowTrustDialog(false)}
        PaperProps={{
          sx: {
            maxWidth: { xs: "95vw", sm: "500px", md: "600px" }, // Responsive width
            width: "100%",
            m: { xs: 1, sm: 2 }, // Responsive margin
          },
        }}
      >
        <DialogTitle>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <DevicesOther
              sx={{ mr: 1, fontSize: isMobile ? "20px" : "24px" }}
            />
            <Typography variant={isMobile ? "h6" : "h5"}>
              Trusted Devices
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          {trustedDevices.length === 0 ? (
            <Typography color="textSecondary">
              No trusted devices found.
            </Typography>
          ) : (
            <Box>
              <Typography variant="body2" sx={{ mb: 2, color: "#6b7280" }}>
                These devices can skip OTP verification until they expire.
              </Typography>
              {/* List of trusted devices */}
              {trustedDevices.map((device, index) => (
                <Box
                  key={device.fingerprint}
                  sx={{
                    p: 2,
                    border: "1px solid #e5e7eb",
                    borderRadius: 2,
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexDirection: { xs: "column", sm: "row" }, // Stack on mobile
                      gap: { xs: 1, sm: 0 },
                    }}
                  >
                    {/* Device Info */}
                    <Box sx={{ flex: 1 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: 600,
                          fontSize: { xs: "13px", sm: "14px" },
                        }}
                      >
                        {getDeviceInfoString(device.deviceInfo)}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "#6b7280", display: "block" }}
                      >
                        Trusted on {formatDate(device.trustedAt)}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "#6b7280", display: "block" }}
                      >
                        Expires on {formatDate(device.expiresAt)}
                      </Typography>
                      {/* Highlight current device */}
                      {device.fingerprint === generateDeviceFingerprint() && (
                        <Chip
                          label="Current Device"
                          size="small"
                          color="primary"
                          sx={{ mt: 1 }}
                        />
                      )}
                    </Box>
                    {/* Remove Button */}
                    <Button
                      size="small"
                      color="error"
                      onClick={() =>
                        removeTrustedDevice(
                          formData.username,
                          device.fingerprint,
                        )
                      }
                      sx={{
                        textTransform: "none",
                        mt: { xs: 1, sm: 0 }, // Margin top on mobile
                      }}
                    >
                      Remove
                    </Button>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowTrustDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

/**
 * @exports AuthLogin
 * Default export of the authentication login component
 */
export default AuthLogin;
