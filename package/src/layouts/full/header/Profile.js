/**
 * @file Profile.jsx
 * @author Susmitha V
 * @date 29-12-2025
 * @version 2.0.0
 *
 * @overview Main Profile Component for User Management and Session Handling
 *
 * @description
 * This component serves as the primary user profile management interface with comprehensive
 * session handling, role management, and cross-tab synchronization capabilities.
 * It integrates with backend APIs using encrypted communication and provides
 * real-time session monitoring with configurable inactivity timeouts.
 *
 * @features
 * - User profile menu with avatar and role selection
 * - Multi-role support with dynamic switching
 * - Real-time session validation and monitoring
 * - Cross-tab session synchronization
 * - Comprehensive logout with cleanup
 * - Inactivity detection with configurable timeouts
 * - Encrypted API communication
 *
 * @dependencies
 * - React 18+ with Hooks
 * - React Router DOM v6+
 * - Material-UI v5+ for UI components
 * - js-cookie for cookie management
 * - Custom encryption utilities
 * - Host configuration for API endpoints
 *
 * @usage
 * ```jsx
 * import Profile from './components/Profile';
 *
 * // Use in application header/layout
 * function AppHeader() {
 *   return (
 *     <header>
 *       <Profile />
 *     </header>
 *   );
 * }
 * ```
 *
 * @props
 * This component does not accept any props.
 *
 * @state
 * - anchorEl2: Controls dropdown menu visibility
 * - roleData: Stores user roles from API
 * - selectedRole: Current active role
 * - loading: API call loading state
 * - error: Error message state
 *
 * @lifecycle
 * - Mount: Initializes session monitoring, fetches roles
 * - Update: Handles user activity, session checks
 * - Unmount: Cleans up intervals, stops monitoring
 *
 * @security
 * - Uses Web Crypto API for encryption
 * - Secure token handling via HTTP-only cookies
 * - Comprehensive storage cleanup on logout
 * - Session validation with backend
 *
 * @performance
 * - Memoized callbacks with useCallback
 * - Debounced session checks
 * - Passive event listeners
 * - Efficient state management
 *
 * @notes
 * - Requires browser support for Web Crypto API
 * - Session cookies must be HTTP-only
 * - Backend must support encrypted payloads
 * - Cross-tab communication via localStorage
 */

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import {
  Avatar,
  Box,
  Menu,
  Button,
  IconButton,
  MenuItem,
  ListItemText,
  Typography,
  Divider,
  CircularProgress,
  Alert,
} from "@mui/material";

// Static profile image import
//import ProfileImg from "src/assets/images/profile/user-1.jpg";



// Import encryption utilities for secure data transmission
import {
  encryptPayloadForGo,
  decryptData,
  isWebCryptoSupported,
  isSessionRelatedError,
  clearKeyCache,
} from "src/components/Encryption/EncryptionKey";

// Import cookie management library for browser cookie operations
import Cookies from "js-cookie";

// Import API host configuration from centralized location
import { HostName } from "src/assets/host/Host";

/**
 * Generates HTTP headers for authenticated API requests with encrypted token
 *
 * @async
 * @function getAuthHeaders
 * @returns {Promise<Object>} Headers object containing Content-Type and Authorization
 *
 * @example
 * // Usage in API calls:
 * const headers = await getAuthHeaders();
 * // Returns: {
 * //   "Content-Type": "application/json",
 * //   "Authorization": "Bearer <encrypted-token>"
 * // }
 *
 * @throws {Error} If cookie retrieval fails or token is missing
 * @since 1.0.0
 */
const getAuthHeaders = async () => {
  // Retrieve encrypted authentication token from browser cookies
  const encryptedToken = Cookies.get("HRToken"); // Token name specific to HR system

  // Return standardized headers for JSON API communication
  return {
    "Content-Type": "application/json", // Specify JSON payload format
    Authorization: `Bearer ${encryptedToken}`, // Include token in Authorization header (Bearer scheme)
  };
};

/**
 * Main Profile Component - Handles user profile, roles, and session management
 *
 * @component
 * @returns {JSX.Element} Rendered profile component with menu, roles, and logout
 *
 * @example
 * // Basic usage in application:
 * <Profile />
 *
 * @stateManagement
 * Uses React hooks for state management:
 * - useState for local component state
 * - useCallback for memoized event handlers
 * - useEffect for side effects and cleanup
 * - useRef for mutable references
 *
 * @eventHandlers
 * - handleClick2: Opens profile menu
 * - handleClose2: Closes profile menu
 * - handleRoleSelect: Selects user role
 * - handleLogout: Comprehensive logout process
 * - handleUserActivity: Tracks user interaction
 *
 * @sessionManagement
 * - Real-time session validation
 * - Inactivity monitoring
 * - Cross-tab synchronization
 * - Automatic logout on expiry
 *
 * @roleManagement
 * - Fetches available roles from API
 * - Allows role switching
 * - Persists role selection
 * - Updates UI on role change
 */
const Profile = () => {
  // ============================== STATE DECLARATIONS ==============================

  /**
   * State for controlling profile dropdown menu anchor element
   * @type {[HTMLElement|null, Function]}
   * @default null
   * @description
   * - null: Menu is closed
   * - HTMLElement: Menu is anchored to this element
   * Used by Material-UI Menu component for positioning
   */
  const [anchorEl2, setAnchorEl2] = useState(null);

  /**
   * State for storing user role data fetched from backend API
   * @type {[Object|null, Function]}
   * @default null
   * @description
   * Contains array of available roles with details like RoleName, permissions, etc.
   * Structure: { Records: [{ RoleName: string, ... }] }
   */
  const [roleData, setRoleData] = useState(null);

  /**
   * State for currently selected/active user role
   * @type {[string|null, Function]}
   * @default null
   * @description
   * Stores the name of the currently active role.
   * Used to highlight selected role in UI and for role-based functionality.
   */
  const [selectedRole, setSelectedRole] = useState(null);

  /**
   * State for loading indicator during API operations
   * @type {[boolean, Function]}
   * @default false
   * @description
   * Controls visibility of loading spinners and disables interactive elements
   * during API calls to prevent duplicate requests.
   */
  const [loading, setLoading] = useState(false);

  /**
   * State for error messages and API error handling
   * @type {[string|null, Function]}
   * @default null
   * @description
   * Stores error messages from failed API calls or session issues.
   * Displayed to user in Alert components.
   */
  const [error, setError] = useState(null);

  // ============================== HOOKS INITIALIZATION ==============================

  /**
   * React Router navigation hook for programmatic routing
   * @type {Function}
   * @description
   * Enables navigation to different routes without full page reload.
   * Used for redirecting to login page after logout.
   */
  const navigate = useNavigate();

  // ============================== CONFIGURATION CONSTANTS ==============================

  /**
   * Configuration flag for immediate logout on session issues
   * @constant {boolean}
   * @default true
   * @description
   * When true, triggers immediate logout on session validation failure.
   * When false, may show warnings or retry before logging out.
   */
  const IMMEDIATE_LOGOUT_MODE = true;

  /**
   * Interval for checking user inactivity in milliseconds
   * @constant {number}
   * @default 10000 (10 seconds)
   * @description
   * How frequently to check if user has been inactive.
   * Lower values increase responsiveness but also API load.
   */
  const INACTIVITY_CHECK_INTERVAL = 10 * 1000; // 10 seconds

  /**
   * Maximum allowed inactivity time before automatic logout
   * @constant {number}
   * @default 120000 (2 minutes)
   * @description
   * Time in milliseconds of no user activity before session is terminated.
   * Originally 10 minutes, reduced to 2 minutes for enhanced security.
   */
  const INACTIVITY_TIMEOUT = 10 * 60 * 1000; // 10 minutes

  /**
   * Number of retry attempts for failed API calls
   * @constant {number}
   * @default 2
   * @description
   * How many times to retry failed session validation calls.
   * Helps handle temporary network issues without immediate logout.
   */
  const RETRY_ATTEMPTS = 2;

  /**
   * Delay between retry attempts in milliseconds
   * @constant {number}
   * @default 2000 (2 seconds)
   * @description
   * Wait time between retry attempts.
   * Uses exponential backoff (multiplied by retry count).
   */
  const RETRY_DELAY = 2000;

  /**
   * Minimum interval between session checks to prevent API flooding
   * @constant {number}
   * @default 30000 (30 seconds)
   * @description
   * Minimum time that must pass between session validation API calls
   * (except for user-initiated checks).
   */
  const MIN_CHECK_INTERVAL = 30 * 1000; // 30 seconds

  // ============================== REFS FOR MUTABLE VALUES ==============================

  /**
   * Ref for storing inactivity timeout ID for cleanup
   * @type {React.MutableRefObject<number|null>}
   * @default null
   * @description
   * Stores the timeout ID returned by setTimeout for inactivity logout.
   * Used to clear timeout during cleanup or when user becomes active.
   */
  const timeoutRef = React.useRef(null);

  /**
   * Ref for storing inactivity check interval ID
   * @type {React.MutableRefObject<number|null>}
   * @default null
   * @description
   * Stores the interval ID returned by setInterval for periodic inactivity checks.
   * Used to clear interval during component unmount or logout.
   */
  const inactivityCheckRef = React.useRef(null);

  /**
   * Ref for tracking retry count across API calls
   * @type {React.MutableRefObject<number>}
   * @default 0
   * @description
   * Tracks how many retry attempts have been made for the current API call.
   * Reset to 0 on successful API call.
   */
  const retryCountRef = React.useRef(0);

  /**
   * Ref to prevent multiple simultaneous session checks
   * @type {React.MutableRefObject<boolean>}
   * @default false
   * @description
   * Flag to indicate if a session check is currently in progress.
   * Prevents race conditions and duplicate API calls.
   */
  const isCheckingSessionRef = React.useRef(false);

  /**
   * Ref to track component mount status for cleanup
   * @type {React.MutableRefObject<boolean>}
   * @default true
   * @description
   * Indicates whether component is currently mounted.
   * Set to false in cleanup function to prevent state updates after unmount.
   */
  const isComponentMountedRef = React.useRef(true);

  /**
   * Ref to store timestamp of last successful session check
   * @type {React.MutableRefObject<number|null>}
   * @default null
   * @description
   * Stores Date.now() timestamp of last successful session validation.
   * Used for rate limiting and preventing excessive API calls.
   */
  const lastSuccessfulCheckRef = React.useRef(null);

  // ============================== MENU HANDLER FUNCTIONS ==============================

  /**
   * Opens the profile dropdown menu when avatar is clicked
   *
   * @function handleClick2
   * @param {React.MouseEvent<HTMLButtonElement>} event - Click event from profile avatar
   * @returns {void}
   *
   * @description
   * Sets the anchor element for Material-UI Menu component.
   * The menu will be positioned relative to the clicked avatar.
   *
   * @example
   * // Triggered by:
   * <Avatar onClick={handleClick2} />
   *
   * @since 1.0.0
   */
  const handleClick2 = (event) => {
    // Set the clicked button as anchor element for menu positioning
    setAnchorEl2(event.currentTarget);
  };

  /**
   * Closes the profile dropdown menu
   *
   * @function handleClose2
   * @returns {void}
   *
   * @description
   * Clears the anchor element, causing Material-UI Menu to close.
   * Called when user clicks outside menu or selects an option.
   *
   * @example
   * // Used in:
   * <Menu onClose={handleClose2} />
   *
   * @since 1.0.0
   */
  const handleClose2 = () => {
    // Clear anchor element to trigger menu closure
    setAnchorEl2(null);
  };

  // ============================== COOKIE UTILITY FUNCTIONS ==============================

  /**
   * Retrieves a cookie value by name from document.cookie
   *
   * @function getCookie
   * @param {string} name - Name of the cookie to retrieve
   * @returns {string|null} Cookie value if found, null otherwise
   *
   * @description
   * Parses document.cookie string to find cookie with specified name.
   * Returns the value or null if cookie doesn't exist.
   *
   * @example
   * // Get session ID cookie:
   * const sessionId = getCookie("session_id");
   * // Returns: "abc123def456" or null
   *
   * @algorithm
   * 1. Prepend "; " to document.cookie for consistent parsing
   * 2. Split by "; name=" pattern
   * 3. If found, get value and remove trailing cookie data
   *
   * @since 1.0.0
   */
  const getCookie = (name) => {
    // Prepend semicolon and space for consistent parsing
    const value = `; ${document.cookie}`;

    // Split cookies to find the one with specified name
    const parts = value.split(`; ${name}=`);

    // If cookie found (array has 2 parts), extract and return value
    if (parts.length === 2) {
      // Get second part, split by semicolon to remove other cookies, return first part
      return parts.pop().split(";").shift();
    }

    // Return null if cookie not found
    return null;
  };

  /**
   * Sets a cookie with expiration date
   *
   * @function setCookie
   * @param {string} name - Cookie name
   * @param {string} value - Cookie value
   * @param {number} [days=1] - Number of days until expiration
   * @returns {void}
   *
   * @description
   * Creates or updates a cookie with specified name, value, and expiration.
   * Sets path to root ("/") for accessibility across entire application.
   *
   * @example
   * // Set user role cookie for 7 days:
   * setCookie("userRole", "admin", 7);
   *
   * @algorithm
   * 1. Calculate expiration date from current time + days
   * 2. Convert to UTC string format
   * 3. Set document.cookie with name, value, expiration, and path
   *
   * @since 1.0.0
   */
  const setCookie = (name, value, days = 1) => {
    // Create Date object for current time
    const date = new Date();

    // Calculate expiration time: current time + (days * 24h * 60m * 60s * 1000ms)
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);

    // Convert expiration date to UTC string format required by cookies
    const expires = `expires=${date.toUTCString()}`;

    // Set cookie with name, value, expiration, and root path
    document.cookie = `${name}=${value};${expires};path=/`;
  };

  // ============================== SESSION MANAGEMENT UTILITIES ==============================

  /**
   * Generates a unique session ID combining timestamp, random string, and tab ID
   *
   * @function generateNewSessionId
   * @returns {string} Unique session identifier
   *
   * @description
   * Creates a unique identifier for session tracking.
   * Used for logout events and session rotation markers.
   *
   * @example
   * // Returns format:
   * // "session_1642234567890_a1b2c3d4e_tab_1642234567890_f5g6h7i8j"
   *
   * @algorithm
   * 1. Get current timestamp for uniqueness
   * 2. Generate random alphanumeric string
   * 3. Get current tab ID from sessionStorage
   * 4. Combine with "session_" prefix
   *
   * @since 1.1.0
   */
  const generateNewSessionId = () => {
    // Get current timestamp in milliseconds since Unix epoch
    const timestamp = Date.now();

    // Generate random 9-character alphanumeric string
    // Math.random() generates 0-1, toString(36) converts to base-36 (0-9, a-z)
    // substr(2, 9) removes "0." prefix and takes 9 characters
    const random = Math.random().toString(36).substr(2, 9);

    // Get current tab ID or default to "unknown"
    const tabId = sessionStorage.getItem("current_tab_id") || "unknown";

    // Combine components with underscores for readability
    return `session_${timestamp}_${random}_${tabId}`;
  };

  /**
   * Retrieves login username from various storage locations with priority
   *
   * @function getLoginName
   * @returns {string} Username or empty string if not found
   *
   * @description
   * Attempts to retrieve username from storage locations in order:
   * 1. sessionStorage (most volatile, per-tab)
   * 2. localStorage (persistent across tabs)
   * 3. Cookies (persistent across sessions)
   *
   * @priority
   * sessionStorage > localStorage > Cookies
   *
   * @example
   * // Returns: "john.doe@example.com" or ""
   *
   * @since 1.0.0
   */
  const getLoginName = () => {
    // Check storage locations in order of volatility
    const loginName =
      sessionStorage.getItem("username") || // Session-specific storage
      localStorage.getItem("username") || // Persistent across tabs
      getCookie("username"); // Persistent across browser sessions

    return loginName; // Returns value or empty string if all null
  };

  /**
   * Enumeration of logout reasons for analytics and debugging
   * @constant {Object} LogoutReason
   * @property {string} MANUAL - User manually clicked logout button
   * @property {string} IDLE_TIMEOUT - Inactivity timeout reached
   * @property {string} SESSION_TIMEOUT - Server-side session timeout
   * @property {string} MULTIPLE_TAB - Multiple tabs with same session detected
   * @property {string} SESSION_EXPIRED - Session expired on server
   * @property {string} BROWSER_CLOSED - Browser window closed
   * @property {string} API_ERROR - API communication failure
   * @property {string} ENCRYPTION_ERROR - Encryption/decryption failure
   * @property {string} ROLE_CHANGE - User changed roles
   * @property {string} FORCED_LOGOUT - System-forced logout
   *
   * @description
   * Standardized reasons for logout events.
   * Used for analytics, debugging, and server-side logging.
   *
   * @since 1.2.0
   */
  const LogoutReason = {
    MANUAL: "manual_logout",
    IDLE_TIMEOUT: "idle_timeout",
    SESSION_TIMEOUT: "session_timeout",
    MULTIPLE_TAB: "multiple_tab",
    SESSION_EXPIRED: "session_expired",
    BROWSER_CLOSED: "browser_closed",
    API_ERROR: "api_error",
    ENCRYPTION_ERROR: "encryption_error",
    ROLE_CHANGE: "role_change",
    FORCED_LOGOUT: "forced_logout",
    TAB_CLOSED: "tab_closed"
  };


  //========================================Photo========================

  const [encryptedPhotoBase64, setEncryptedPhotoBase64] = useState(null);
  const [profileImg, setProfileImg] = useState(null);


  const fetchImageEncryptedData = async () => {
    const employeeId = Cookies.get("EmpId")
    const response = await fetch(
      `https://wfapi-uat.iitm.ac.in/photos?token=V4ers3RRs2Dk1Sm&id=${employeeId}`,
      { method: "POST" }
    );

    const encryptedResponse = await response.json();
    setEncryptedPhotoBase64(encryptedResponse.data);
  };

  useEffect(() => {
    fetchImageEncryptedData();
  }, []);

  function base64ToUint8Array(base64) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);

    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  useEffect(() => {
    if (!encryptedPhotoBase64) return;

    async function decryptAndShow() {
      try {
        const secretKeyString = "mG3z0bP3z6hY+eL9pZ1Rz8P8c0A1l5c9JmZ6+ZkK2fA=";

        // Convert string to UTF-8 bytes (matching Go's []byte conversion)
        const encoder = new TextEncoder();
        let keyBytes = encoder.encode(secretKeyString);

        // Truncate to 32 bytes (matching Go's logic)
        if (keyBytes.length > 32) {
          keyBytes = keyBytes.slice(0, 32);
        }
        // If < 32, pad with zeros (matching Go's padding)
        else if (keyBytes.length < 32) {
          const paddedKey = new Uint8Array(32);
          paddedKey.set(keyBytes);
          keyBytes = paddedKey;
        }

        // Decode encrypted payload from base64
        const encryptedData = base64ToUint8Array(encryptedPhotoBase64);

        // Extract nonce (first 12 bytes) and ciphertext
        const nonce = encryptedData.slice(0, 12);
        const ciphertext = encryptedData.slice(12);

        // Import the key
        const cryptoKey = await crypto.subtle.importKey(
          "raw",
          keyBytes,
          { name: "AES-GCM" },
          false,
          ["decrypt"]
        );

        // Decrypt
        const decryptedBuffer = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: nonce },
          cryptoKey,
          ciphertext
        );

        // Create image blob
        const blob = new Blob([new Uint8Array(decryptedBuffer)], {
          type: "image/jpeg",
        });

        setProfileImg(URL.createObjectURL(blob));

      } catch (err) {
        console.error("❌ AES-GCM decrypt failed:", err);
      }
    }

    decryptAndShow();
  }, [encryptedPhotoBase64]);



  // ============================== MAIN LOGOUT HANDLER ==============================

  /**
   * Comprehensive logout handler with multi-tab synchronization and cleanup
   *
   * @async
   * @function handleLogout
   * @param {boolean} [isAutoLogout=false] - Whether logout is automatic (true) or manual (false)
   * @param {string} [reason=LogoutReason.MANUAL] - Reason for logout
   * @returns {Promise<void>}
   *
   * @description
   * Handles complete logout process including:
   * 1. Multi-tab synchronization via localStorage events
   * 2. Backend session termination
   * 3. Comprehensive client-side cleanup
   * 4. Navigation to login with cache busting
   *
   * @process
   * 1. Prepare session data and create logout event
   * 2. Broadcast logout to all tabs via localStorage
   * 3. Stop all monitoring intervals/timeouts
   * 4. Send logout request to backend
   * 5. Perform comprehensive client-side cleanup
   * 6. Navigate to login page with cache prevention
   *
   * @errorHandling
   * - Non-critical errors logged but don't stop process
   * - Critical errors trigger emergency hard reset
   * - Fallback to window.location.href if navigation fails
   *
   * @security
   * - Invalidates session on server side
   * - Clears all sensitive client-side data
   * - Prevents session reuse with unique markers
   * - Clears encryption key cache
   *
   * @performance
   * - Aborts pending API requests
   * - Clears all intervals/timeouts
   * - Uses async/await for non-blocking operations
   *
   * @example
   * // Manual logout:
   * await handleLogout(false, LogoutReason.MANUAL);
   *
   * // Automatic logout due to inactivity:
   * await handleLogout(true, LogoutReason.IDLE_TIMEOUT);
   *
   * @since 1.0.0
   */
  const handleLogout = useCallback(
    async (isAutoLogout = false, reason = LogoutReason.MANUAL) => {
      try {
        // STEP 1: PREPARE SESSION DATA FOR LOGOUT PROCESS

        // Get current session ID from cookies
        const oldSessionId = getCookie("session_id");

        // Get username for logging and server communication
        const username = getLoginName();

        // Generate unique marker for new session to prevent reuse
        const newSessionMarker = generateNewSessionId();

        // STEP 1A: CREATE LOGOUT EVENT FOR MULTI-TAB SYNCHRONIZATION

        // Construct logout event object with all necessary data
        const logoutEvent = {
          type: "FORCE_LOGOUT_ALL_TABS", // Event type for other tabs to recognize
          timestamp: Date.now(), // Current time for sequencing
          reason: reason, // Logout reason for analytics
          username: username, // User identifier
          oldSessionId: oldSessionId, // Session being terminated
          newSessionMarker: newSessionMarker, // Unique marker for new session
          immediate: true, // Flag for immediate action
          clearAll: true, // Flag to clear all data
          forceNewSession: true, // Flag to force new session on next login
          tabId: sessionStorage.getItem("current_tab_id"), // Source tab identifier
        };

        // Store logout event in localStorage for other tabs to detect
        localStorage.setItem(
          "global_logout_event",
          JSON.stringify(logoutEvent), // Convert to JSON string for storage
        );

        // Store session rotation marker for tracking
        localStorage.setItem("session_rotation_marker", newSessionMarker);

        // STEP 2: STOP ALL MONITORING TO PREVENT RACE CONDITIONS

        // Stop session monitoring intervals
        stopSessionMonitoring();

        // Clear inactivity timeout if exists
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }

        // Clear inactivity check interval if exists
        if (inactivityCheckRef.current) {
          clearInterval(inactivityCheckRef.current);
          inactivityCheckRef.current = null;
        }

        // STEP 3: TERMINATE BACKEND SESSION (if session exists)

        if (oldSessionId) {
          try {
            // Get authentication headers for API request
            const headers = await getAuthHeaders();

            /**
             * Converts logout reason code to human-readable message for server logging
             * @function getReasonMessage
             * @param {string} reasonCode - Logout reason constant
             * @returns {string} Human-readable reason message
             */
            const getReasonMessage = (reasonCode) => {
              switch (reasonCode) {
                case LogoutReason.MANUAL:
                  return "User clicked logout button";
                case LogoutReason.IDLE_TIMEOUT:
                  return "Session expired due to inactivity";
                case LogoutReason.MULTIPLE_TAB:
                  return "Multiple tabs detected - session conflict";
                case LogoutReason.SESSION_EXPIRED:
                  return "Session timeout expired due to 10 minutes of inactivity after logged in";
                case LogoutReason.API_ERROR:
                  return "API error occurred";
                case LogoutReason.ENCRYPTION_ERROR:
                  return "Encryption/decryption error";
                case LogoutReason.TAB_CLOSED:
                  return "Tab closed by user";
                default:
                  return "Unknown reason";
              }
            };
            // Construct logout request payload for backend
            const requestBodyPayload = {
              token: "HRFGVJISOVp1fncC", // API authentication token
              reason: getReasonMessage(reason), // Human-readable logout reason
              P_id: oldSessionId, // Session ID to invalidate on server
              idletimeout: isAutoLogout ? 1 : 0, // 1 for auto logout, 0 for manual
              logout_type: isAutoLogout ? "auto" : "manual", // Logout type flag
            };

            // Encrypt payload before sending to server
            const encryptedRequestData =
              await encryptPayloadForGo(requestBodyPayload);

            // Set up abort controller for request timeout (5 seconds)
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            // Send logout request to server endpoint
            const response = await fetch(
              `${HostName}/SessionTimeout`, // Backend logout endpoint
              {
                method: "POST", // HTTP POST method
                headers: headers, // Authentication headers
                body: JSON.stringify({ Data: encryptedRequestData }), // Encrypted payload
                signal: controller.signal, // Abort signal for timeout
              },
            );

            // Clear the timeout since request completed
            clearTimeout(timeoutId);

            // If request successful, perform additional cleanup
            if (response.ok) {
              // Read response (though not used further)
              const responseText = await response.text();

              // Clear encryption key cache for security
              await clearKeyCache();

              // Store session rotation data for debugging and analytics
              localStorage.setItem(
                "last_session_rotation",
                JSON.stringify({
                  oldSessionId, // Old session ID
                  newSessionMarker, // New session marker
                  timestamp: Date.now(), // When rotation occurred
                  username, // Which user
                  logout_reason: reason, // Why logout happened
                }),
              );
            } else {
              // Log warning for failed backend logout (non-critical)
            }
          } catch (apiError) {
            // Non-critical error - log but continue with client cleanup
          }
        }

        // STEP 4: COMPREHENSIVE CLIENT-SIDE CLEANUP

        /**
         * Performs thorough cleanup of all client-side storage and caches
         * @function performComprehensiveCleanup
         * @returns {void}
         */
        const performComprehensiveCleanup = () => {
          // 4A: CLEAR ALL COOKIES (except trusted device cookies)

          // Split all cookies into array
          const allCookies = document.cookie.split(";");

          // Create unique suffix to prevent cookie reuse
          const cookieSuffix = `_cleared_${Date.now()}`;

          // Process each cookie
          allCookies.forEach((cookie) => {
            // Split cookie into name and value
            const parts = cookie.split("=");
            const name = parts[0].trim(); // Get cookie name

            // Skip trusted device and fingerprint cookies
            if (
              !name.includes("trusted_device") && // Trusted device cookies
              !name.includes("device_fingerprint") // Device fingerprint cookies
            ) {
              // Clear cookie from all possible paths and domains
              document.cookie = `${name}=expired${cookieSuffix}; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
              document.cookie = `${name}=expired${cookieSuffix}; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/auth;`;
              document.cookie = `${name}=expired${cookieSuffix}; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/HR-DAS-001;`;
              document.cookie = `${name}=expired${cookieSuffix}; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=${window.location.hostname}; path=/;`;

              // Additional technique: Set temporary cookie then clear it
              const futureDate = new Date(Date.now() + 1000).toUTCString();
              document.cookie = `${name}=temp${cookieSuffix}; expires=${futureDate}; path=/;`;
              setTimeout(() => {
                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
              }, 10);
            }
          });

          // 4B: CLEAR SESSION STORAGE (preserve device info)

          // Get all sessionStorage keys
          const sessionKeys = Object.keys(sessionStorage);

          sessionKeys.forEach((key) => {
            // Skip device-related keys
            if (
              !key.includes("device_fingerprint") && // Device fingerprint
              !key.includes("trusted_device") // Trusted device info
            ) {
              // Mark as cleared then remove
              sessionStorage.setItem(key, `cleared_${Date.now()}`);
              sessionStorage.removeItem(key);
            }
          });

          // 4C: CLEAR LOCAL STORAGE (selective preservation)

          // List of keys to preserve for multi-tab synchronization
          const keysToKeep = [
            "global_logout_event", // Logout event for other tabs
            "session_rotation_marker", // Session rotation marker
            "last_session_rotation", // Last rotation info
            "active_login_tabs", // Active tabs tracking
          ];

          // Get all localStorage keys
          const allLocalKeys = Object.keys(localStorage);

          allLocalKeys.forEach((key) => {
            // Keep keys in keep list or trusted device keys
            if (
              !keysToKeep.includes(key) && // Not in preservation list
              !key.startsWith("trusted_devices_") // Not trusted device key
            ) {
              // Mark as cleared then remove
              localStorage.setItem(key, `cleared_${Date.now()}`);
              localStorage.removeItem(key);
            }
          });

          // 4D: CLEAR ENCRYPTION CACHE

          // Clear cached encryption keys if function exists
          if (typeof clearKeyCache === "function") {
            clearKeyCache();
          }

          // 4E: CLEAR INDEXEDDB (preserve device databases)

          if (window.indexedDB) {
            window.indexedDB.databases().then((databases) => {
              databases.forEach((db) => {
                // Skip device and trusted databases
                if (
                  !db.name.includes("device") && // Device databases
                  !db.name.includes("trusted") // Trusted databases
                ) {
                  window.indexedDB.deleteDatabase(db.name);
                }
              });
            });
          }

          // 4F: CLEAR SERVICE WORKER CACHES

          if ("caches" in window) {
            caches.keys().then((cacheNames) => {
              cacheNames.forEach((cacheName) => {
                caches.delete(cacheName);
              });
            });
          }

          // 4G: CLEAR APPLICATION CACHE

          if (window.applicationCache) {
            window.applicationCache.clear();
          }
        };

        // Execute the comprehensive cleanup
        performComprehensiveCleanup();

        // STEP 5: NAVIGATE TO LOGIN WITH CACHE BUSTING

        // Use setTimeout to ensure cleanup completes before navigation
        setTimeout(() => {
          // Set flags to prevent immediate re-login
          localStorage.setItem("logout_in_progress", Date.now().toString());
          localStorage.setItem("session_cleared", Date.now().toString());

          // Generate cache-busting parameters
          const cacheBuster = Date.now(); // Current timestamp
          const rotationId = newSessionMarker; // Unique rotation ID

          // Navigate to login page if component still mounted
          if (isComponentMountedRef.current) {
            navigate(`/auth/login`, {
              replace: true, // Replace current history entry
              state: {
                message: reason || "Logged out successfully", // Logout message
                logoutTimestamp: Date.now(), // When logout occurred
                preventCache: true, // Flag to prevent caching
                sessionRotation: true, // Flag indicating session rotation
              },
            });
          } else {
            // If component unmounted, force hard redirect
            const redirectUrl = `/auth/login`;
            window.location.href = redirectUrl; // Hard navigation
            window.location.reload(true); // Force reload from server
          }
        }, 200); // 200ms delay to ensure cleanup completion
      } catch (error) {
        // EMERGENCY HARD RESET IF REGULAR LOGOUT FAILS

        const emergencyUrl = `/auth/login`;

        // Emergency cleanup of all cookies
        document.cookie.split(";").forEach((cookie) => {
          const name = cookie.split("=")[0].trim();
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
        });

        // Emergency clearance of all storage
        sessionStorage.clear();
        localStorage.clear();

        // Force hard navigation to login
        window.location.href = emergencyUrl;
        setTimeout(() => {
          window.location.reload(true); // Force reload from server
        }, 100);
      }

      // Close the profile menu if open
      handleClose2();
    },
    [navigate], // Only navigate as dependency for useCallback
  );

  const handleEditProfile = () => {
    handleClose2();
    // IMPORTANT: Replace '/staff/additional-details' with the actual route path
    // defined in your routes.js for the StaffAdditionalDetails component.
    navigate("HR-EPC-001");
  };

  // ============================== SESSION STATUS CHECKER ==============================

  /**
   * Validates current session status by checking with backend server
   *
   * @async
   * @function checkSessionStatus
   * @param {boolean} [isRetry=false] - Whether this is a retry attempt
   * @param {boolean} [isUserInteraction=false] - Whether triggered by user activity
   * @returns {Promise<boolean>} True if session is valid, false otherwise
   *
   * @description
   * Performs comprehensive session validation:
   * 1. Rate limiting to prevent excessive API calls
   * 2. Web Crypto API availability check
   * 3. Session ID validation
   * 4. Encrypted API request to backend
   * 5. Response decryption and parsing
   * 6. Session status interpretation
   *
   * @retryLogic
   * - Maximum RETRY_ATTEMPTS retries
   * - Exponential backoff delay
   * - Retry only for non-session-related errors
   *
   * @errorClassification
   * - Session-related errors: Immediate logout
   * - Temporary errors: Retry with backoff
   * - Permanent errors: Return false
   *
   * @security
   * - Uses encrypted communication
   * - Validates Web Crypto support
   * - Aborts timed-out requests
   * - Clears encryption cache on failure
   *
   * @performance
   * - Debounced checks via MIN_CHECK_INTERVAL
   * - AbortController for timeouts
   * - Concurrent check prevention
   *
   * @example
   * // Check session status:
   * const isValid = await checkSessionStatus();
   * if (!isValid) {
   *   // Handle expired session
   * }
   *
   * @since 1.0.0
   */
  const checkSessionStatus = useCallback(
    async (isRetry = false, isUserInteraction = false) => {
      // PREVENTION: Check if already checking to avoid concurrent calls
      if (isCheckingSessionRef.current) {
        return true; // Assume valid to prevent multiple simultaneous checks
      }

      // RATE LIMITING: Skip check if recent successful check (except user interactions)
      if (
        !isUserInteraction && // Not triggered by user
        lastSuccessfulCheckRef.current && // Last check timestamp exists
        Date.now() - lastSuccessfulCheckRef.current < MIN_CHECK_INTERVAL // Within minimum interval
      ) {
        return true; // Skip check, assume session still valid
      }

      // VALIDATION: Check Web Crypto API support (required for encryption)
      if (!isWebCryptoSupported()) {
        isCheckingSessionRef.current = false; // Reset checking flag
        return false; // Cannot validate without crypto support
      }

      // COMPONENT STATUS: Ensure component is still mounted
      if (!isComponentMountedRef.current) {
        return false; // Component unmounted, stop checking
      }

      // SET FLAG: Mark that session check is in progress
      isCheckingSessionRef.current = true;

      try {
        // STEP 1: RETRIEVE SESSION ID FROM COOKIES

        const sessionId = getCookie("session_id"); // Get current session ID

        // VALIDATION: Check if session ID exists
        if (!sessionId) {
          isCheckingSessionRef.current = false; // Reset checking flag
          await handleLogout(true, "Session ID not found"); // Trigger logout
          return false; // Session invalid
        }

        // STEP 2: PREPARE API REQUEST

        const headers = await getAuthHeaders(); // Get authentication headers

        // Set up request timeout with AbortController (5 second timeout)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        // STEP 3: PREPARE AND ENCRYPT REQUEST PAYLOAD

        const requestPayloadBody = {
          token: "HRFGVJISOVp1fncC", // API authentication token
          Session_id: sessionId, // Session ID for validation
          P_id: sessionId, // Process ID (same as session ID)
        };

        // Encrypt payload using Web Crypto API
        const encryptedPayloadData =
          await encryptPayloadForGo(requestPayloadBody);

        // STEP 4: SEND VALIDATION REQUEST TO BACKEND

        const response = await fetch(
          `${HostName}/Sessiondata`, // Session validation endpoint
          {
            method: "POST", // HTTP POST method
            headers: headers, // Authentication headers
            body: JSON.stringify({ Data: encryptedPayloadData }), // Encrypted payload
            signal: controller.signal, // Abort signal for timeout
          },
        );

        // Clear timeout since request completed
        clearTimeout(timeoutId);

        // STEP 5: HANDLE HTTP RESPONSE ERRORS

        if (!response.ok) {
          // Get HTTP status code
          const status = response.status;

          // Create error with status information
          const error = new Error(
            `Session check failed with status: ${status}`,
          );

          // Classify error: 401/403 are authentication errors, 5xx are server errors
          error.isSessionRelated =
            status === 401 || status === 403 || (status >= 500 && status < 600);

          // Set user-friendly message based on error type
          error.userMessage = error.isSessionRelated
            ? status >= 500
              ? "Server error occurred. Please log in again." // Server error
              : "Your session has expired. Please log in again." // Auth error
            : "Unable to connect to server. Please try again."; // Network error

          throw error; // Throw to be caught in catch block
        }

        // STEP 6: PARSE ENCRYPTED RESPONSE

        const encryptedResponse = await response.json(); // Parse JSON response

        // VALIDATION: Check if response contains encrypted data
        if (!encryptedResponse.Data) {
          throw new Error("No encrypted data received from server");
        }

        // STEP 7: DECRYPT AND PARSE RESPONSE DATA

        let decryptedData;
        let parsedData;

        try {
          // Decrypt the response data using Web Crypto API
          decryptedData = await decryptData(encryptedResponse.Data);

          // HANDLE RESPONSE FORMAT: String vs Object
          if (typeof decryptedData === "string") {
            try {
              // Attempt to parse as JSON
              parsedData = JSON.parse(decryptedData);
            } catch (parseError) {
              // If not JSON, check for status indicators in string
              if (
                decryptedData.includes("active") || // Contains "active"
                decryptedData.includes("inactive") // Contains "inactive"
              ) {
                // Create object with message
                parsedData = { message: decryptedData };
              } else {
                // Attempt to extract status from string using regex
                const statusMatch = decryptedData.match(/"Status":(\d+)/);
                const status = statusMatch ? parseInt(statusMatch[1]) : null;
                parsedData = {
                  Status: status, // Extracted status
                  message: decryptedData, // Original message
                };
              }
            }
          } else {
            // Response already an object, use as-is
            parsedData = decryptedData;
          }
        } catch (decryptError) {
          // CLASSIFY DECRYPTION ERRORS
          if (
            decryptError.message.includes("session") || // Session-related
            decryptError.message.includes("expired") || // Expiry-related
            decryptError.message.includes("invalid") || // Invalid data
            decryptError.message.includes("key") || // Key-related
            decryptError.message.includes("decryption failed") // Decryption failure
          ) {
            // Create session-specific error
            const sessionError = new Error(
              "Session decryption failed - possible session expiry",
            );
            sessionError.isSessionRelated = true; // Mark as session-related
            sessionError.userMessage =
              "Your session has expired. Please log in again."; // User message
            throw sessionError; // Throw for session error handling
          }

          // For generic decryption errors, retry instead of immediate logout
          throw new Error(
            "Temporary decryption issue: " + decryptError.message,
          );
        }

        // STEP 8: EXTRACT STATUS AND DATA FROM RESPONSE

        // Extract status with multiple possible field names
        const status =
          parsedData.Status || parsedData.status || parsedData.code;

        // Extract data with multiple possible field names
        const data =
          parsedData.Data ||
          parsedData.data ||
          parsedData.records ||
          parsedData;

        // STEP 9: CHECK FOR EXPLICIT FAILURE MESSAGES

        if (
          parsedData.message && // Message exists
          (parsedData.message.toLowerCase().includes("invalid") || // Invalid
            parsedData.message.toLowerCase().includes("expired") || // Expired
            parsedData.message.toLowerCase().includes("not found") || // Not found
            parsedData.message.toLowerCase().includes("failed")) // Failed
        ) {
          return false; // Session invalid based on message
        }

        // STEP 10: VALIDATE HTTP STATUS CODE

        // Only accept 200 status as clear success
        if (status && status !== 200) {
          return false; // Non-200 status indicates failure
        }

        // STEP 11: EXTRACT SESSION RECORD FROM DATA

        const sessionData = data; // Rename for clarity
        let sessionRecord;

        // Handle multiple possible data structures
        if (
          sessionData.Records && // Has Records field
          Array.isArray(sessionData.Records) && // Records is array
          sessionData.Records.length > 0 // Array not empty
        ) {
          sessionRecord = sessionData.Records[0]; // Use first record
        } else if (Array.isArray(sessionData) && sessionData.length > 0) {
          sessionRecord = sessionData[0]; // Use first array element
        } else if (typeof sessionData === "object" && sessionData !== null) {
          sessionRecord = sessionData; // Use object directly
        } else {
          return false; // No valid session data found
        }

        // STEP 12: CHECK SESSION ACTIVE STATUS

        // Extract active status with multiple possible field names
        const isActive =
          sessionRecord.is_active ?? // ES2020 nullish coalescing
          sessionRecord.active ??
          sessionRecord.status ??
          sessionRecord.isActive;

        // CHECK: Explicit inactive status
        if (
          isActive === 0 || // Numeric 0
          isActive === "0" || // String "0"
          isActive === false || // Boolean false
          isActive === "false" || // String "false"
          isActive === "inactive" // String "inactive"
        ) {
          throw new Error("Session deactivated"); // Throw for error handling
        }

        // CHECK: Explicit active status
        if (
          isActive === 1 || // Numeric 1
          isActive === "1" || // String "1"
          isActive === true || // Boolean true
          isActive === "true" || // String "true"
          isActive === "active" // String "active"
        ) {
          // SUCCESS: Update tracking and reset counters
          lastSuccessfulCheckRef.current = Date.now(); // Update last successful check
          retryCountRef.current = 0; // Reset retry count
          isCheckingSessionRef.current = false; // Reset checking flag

          return true; // Session is active and valid
        }

        // HANDLE: Undefined or null status (conservative approach)
        if (isActive === undefined || isActive === null) {
          return false; // Status unknown, assume inactive
        }

        // DEFAULT: Unknown status value, assume inactive
        return false;
      } catch (err) {
        // ERROR HANDLING: Reset checking flag
        isCheckingSessionRef.current = false;

        // CLASSIFY: Check if error is clearly session-related
        const isClearSessionError =
          err.isSessionRelated || // Marked as session-related
          err.message.includes("Session expired") || // Expiry message
          err.message.includes("Session deactivated") || // Deactivation message
          err.message.includes("Session decryption failed") || // Decryption failure
          err.message.includes("session expiry"); // Session expiry

        // HANDLE: Clear session errors with immediate logout
        if (isClearSessionError) {
          await handleLogout(
            true, // Auto logout
            err.userMessage || "Your session has expired", // Reason
          );
          return false; // Session invalid
        }

        // RETRY LOGIC: For temporary errors
        if (!isRetry && retryCountRef.current < RETRY_ATTEMPTS) {
          retryCountRef.current++; // Increment retry count

          // Exponential backoff: RETRY_DELAY * retryCount
          await new Promise((resolve) =>
            setTimeout(resolve, RETRY_DELAY * retryCountRef.current),
          );

          // Retry the session check
          return await checkSessionStatus(true, isUserInteraction);
        }

        // FINAL: Return false after all retries exhausted
        return false;
      }
    },
    [handleLogout], // Dependency: logout handler
  );

  // ============================== ROLE MANAGEMENT ==============================

  /**
   * Fetches available roles for current user from backend API
   *
   * @async
   * @function fetchRoleData
   * @returns {Promise<void>}
   *
   * @description
   * Retrieves list of roles available to current user:
   * 1. Validates Web Crypto API support
   * 2. Retrieves user credentials
   * 3. Sends encrypted API request
   * 4. Decrypts and parses response
   * 5. Updates component state with roles
   * 6. Sets default role if none selected
   *
   * @errorHandling
   * - Web Crypto validation errors
   * - API response errors
   * - Decryption errors
   * - JSON parsing errors
   * - Session-related errors trigger logout
   *
   * @stateUpdates
   * - roleData: Set with fetched roles
   * - selectedRole: Set to saved or default role
   * - loading: Tracks API call progress
   * - error: Stores error messages
   *
   * @example
   * // Fetch roles on component mount:
   * useEffect(() => {
   *   fetchRoleData();
   * }, []);
   *
   * @since 1.0.0
   */
  const fetchRoleData = useCallback(async () => {
    // VALIDATION: Check Web Crypto API support
    if (!isWebCryptoSupported()) {
      setError("Web Crypto API not supported in this browser");
      return; // Exit early, cannot proceed without encryption
    }

    // SET STATE: Start loading, clear previous errors
    setLoading(true);
    setError(null);

    try {
      // STEP 1: PREPARE REQUEST DATA

      const loginName = getLoginName(); // Get username
      const headers = await getAuthHeaders(); // Get auth headers
      const sessionId = Cookies.get("session_id"); // Get session ID

      // Construct request payload
      const requestBody = {
        token: "HRFGVJISOVp1fncC", // API token
        UserName: loginName, // Username
        P_id: sessionId, // Session ID
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(requestBody);

      // STEP 2: SEND API REQUEST

      const response = await fetch(`${HostName}/Defaultrole`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      // STEP 3: HANDLE HTTP ERRORS

      if (!response.ok) {
        const status = response.status;
        const error = new Error(`Role fetch failed with status: ${status}`);

        // Classify error type
        error.isSessionRelated =
          status === 401 || status === 403 || (status >= 500 && status < 600);

        // Set user-friendly message
        error.userMessage = error.isSessionRelated
          ? status >= 500
            ? "Server error occurred. Please log in again."
            : "Your session has expired. Please log in again."
          : "Unable to connect to server. Please try again.";

        throw error;
      }

      // STEP 4: PARSE RESPONSE

      const encryptedResponse = await response.json();

      // Validate response has encrypted data
      if (!encryptedResponse.Data) {
        throw new Error("No encrypted data received from API");
      }

      // STEP 5: DECRYPT RESPONSE

      let decryptedData;
      let parsedData;

      try {
        decryptedData = await decryptData(encryptedResponse.Data);

        // Handle string vs object response
        if (typeof decryptedData === "string") {
          try {
            parsedData = JSON.parse(decryptedData);
          } catch (parseError) {
            throw new Error("Invalid JSON format in decrypted data");
          }
        } else {
          parsedData = decryptedData; // Already an object
        }
      } catch (decryptError) {
        // Handle session-related decryption errors
        if (isSessionRelatedError(decryptError)) {
          const userMessage =
            decryptError.userMessage ||
            "Your session has expired. Please log in again.";

          await handleLogout(true, userMessage);
          return; // Exit function
        }
        throw decryptError; // Re-throw for generic error handling
      }

      // STEP 6: EXTRACT AND VALIDATE DATA

      const status = parsedData.Status || parsedData.status || parsedData.code;
      const data = parsedData.Data || parsedData.data || parsedData.records;

      // Validate response status and data
      if (status !== 200 || !data) {
        const error = new Error(
          parsedData.message ||
          `Invalid role response - Status: ${status || "No status"}`,
        );
        error.isSessionRelated = true;
        error.userMessage =
          "Unable to load roles. Your session may have expired.";
        throw error;
      }

      // STEP 7: UPDATE STATE WITH ROLE DATA

      setRoleData(data); // Store role data in state

      // Get saved role from cookies
      const savedRole = getCookie("selectedRole");
      const allAvailableRoles = data.Records || data.records || [];

      // STEP 8: SET SELECTED ROLE

      // If saved role exists and is still available, use it
      if (
        savedRole &&
        allAvailableRoles.some((role) => role.RoleName === savedRole)
      ) {
        setSelectedRole(Cookies.get("userRole"));
      } else if (allAvailableRoles.length > 0) {
        // Otherwise use first available role as default
        const defaultRole = allAvailableRoles[0].RoleName;
        setSelectedRole(Cookies.get("userRole"));
        setCookie("selectedRole", defaultRole); // Save default to cookies
      }
    } catch (err) {
      // ERROR HANDLING: Show error without automatic logout for role fetch failures
      if (isSessionRelatedError(err)) {
        setError(
          err.userMessage ||
          "Unable to load user roles. Please refresh the page.",
        );
      } else {
        setError(
          err.userMessage ||
          err.message ||
          "Unable to load data. Please try again.",
        );
      }
    } finally {
      // CLEANUP: Reset loading state regardless of outcome
      setLoading(false);
    }
  }, [handleLogout]); // Dependency: logout handler

  // ============================== SESSION MONITORING ==============================

  /**
   * Starts periodic session monitoring with initial validation
   *
   * @function startSessionMonitoring
   * @returns {void}
   *
   * @description
   * Initiates session monitoring with delayed initial check:
   * 1. Waits 3 seconds for other initialization to complete
   * 2. Performs initial session validation
   * 3. Sets flag to indicate monitoring started
   *
   * @timing
   * - Initial check: After 3-second delay
   * - Subsequent checks: Via checkSessionStatus calls
   *
   * @purpose
   * - Avoids race conditions with other initialization
   * - Provides baseline session validation
   * - Sets up monitoring infrastructure
   *
   * @since 1.0.0
   */
  const startSessionMonitoring = useCallback(() => {
    let initialCheckDone = false; // Flag to track initial check completion

    /**
     * Performs initial session check after delay
     * @async
     * @function immediateCheck
     * @returns {Promise<void>}
     */
    const immediateCheck = async () => {
      // Check if component still mounted
      if (!isComponentMountedRef.current) {
        return;
      }

      try {
        // Perform initial session check (lenient mode)
        const success = await checkSessionStatus(false, false);
        initialCheckDone = true; // Mark as completed
      } catch (error) {
        initialCheckDone = true; // Mark as completed even on error
      }
    };

    // Wait 3 seconds before first check to avoid race conditions
    setTimeout(immediateCheck, 3000);
  }, [checkSessionStatus]); // Dependency: session checker

  /**
   * Starts inactivity monitoring with configurable intervals
   *
   * @function startInactivityMonitoring
   * @returns {void}
   *
   * @description
   * Sets up periodic inactivity checks:
   * 1. Clears any existing interval
   * 2. Sets new interval for inactivity checks
   * 3. Checks last activity timestamp against timeout
   * 4. Triggers logout if inactive beyond timeout
   *
   * @interval
   * - Checks: Every INACTIVITY_CHECK_INTERVAL (10 seconds)
   * - Timeout: INACTIVITY_TIMEOUT (2 minutes) of inactivity
   *
   * @logic
   * 1. Get last activity timestamp from sessionStorage
   * 2. Calculate time since last activity
   * 3. If > timeout, trigger logout
   *
   * @since 1.0.0
   */
  const startInactivityMonitoring = useCallback(() => {
    // Clear existing interval if any
    if (inactivityCheckRef.current) {
      clearInterval(inactivityCheckRef.current);
    }

    /**
     * Checks user inactivity and triggers logout if timeout exceeded
     * @async
     * @function checkInactivity
     * @returns {Promise<void>}
     */
    const checkInactivity = async () => {
      // Check if component still mounted
      if (!isComponentMountedRef.current) {
        return;
      }

      // Get last activity timestamp from sessionStorage
      const lastActivity = parseInt(
        sessionStorage.getItem("lastActivity") || "0", // Default to 0 if not set
        10, // Parse as base-10 integer
      );

      // Calculate time since last activity in milliseconds
      const timeSinceLastActivity = Date.now() - lastActivity;

      // If inactive beyond timeout, trigger logout
      if (timeSinceLastActivity >= INACTIVITY_TIMEOUT) {
        await handleLogout(true, "session_expired");
      }
    };

    // Start periodic inactivity checks
    inactivityCheckRef.current = setInterval(
      checkInactivity, // Function to execute
      INACTIVITY_CHECK_INTERVAL, // Interval duration
    );
  }, [handleLogout]); // Dependency: logout handler

  // ============================== CROSS-TAB SESSION HANDLING ==============================

  /**
   * Effect: Monitors session validity across browser tabs
   *
   * @effect
   * @dependencies handleLogout
   *
   * @description
   * Checks every 3 seconds if current tab has proper authorization.
   * Prevents unauthorized tab access to authenticated sessions.
   *
   * @logic
   * 1. Check if session cookie exists
   * 2. Check if tab is authorized (has tab_authorized flag)
   * 3. If session exists but tab not authorized, trigger logout
   *
   * @interval
   * - Runs every 3 seconds
   * - Cleared on component unmount
   *
   * @purpose
   * - Enforces single-tab or authorized multi-tab access
   * - Prevents session hijacking across tabs
   * - Maintains session integrity
   */
  useEffect(() => {
    /**
     * Checks if current tab is properly authorized for the session
     * @function checkSession
     * @returns {void}
     */
    const checkSession = () => {
      if (
        Cookies.get("session_id") && // Session exists
        !sessionStorage.getItem("tab_authorized") // Tab not authorized
      ) {
        // Trigger logout with appropriate reason
        handleLogout(true, "Session cleared due to new tab access");
      }
    };

    // Set up interval for cross-tab session checking
    const interval = setInterval(checkSession, 3000); // Check every 3 seconds

    // Cleanup: Clear interval on component unmount
    return () => clearInterval(interval);
  }, [handleLogout]); // Dependency: logout handler

  /**
   * Effect: Initializes tab authentication on component mount
   *
   * @effect
   * @dependencies handleLogout
   *
   * @description
   * Sets up tab identification and authentication:
   * 1. Generates unique tab ID
   * 2. Checks for existing session
   * 3. Registers tab after login completion delay
   * 4. Sets authentication flags
   *
   * @timing
   * - Immediate: Generate tab ID
   * - Delayed (3s): Register tab (allows login to complete)
   *
   * @purpose
   * - Unique tab identification
   * - Proper tab authentication
   * - Multi-tab session management
   */
  useEffect(() => {
    // Generate unique ID for this browser tab
    const currentTabId = `tab_${Date.now()}_${Math.random()
      .toString(36) // Convert to base-36 string (0-9, a-z)
      .substr(2, 9)}`; // Remove "0." prefix, take 9 characters

    // Store tab ID in sessionStorage for this tab only
    sessionStorage.setItem("current_tab_id", currentTabId);

    // Check for existing session and tab authentication status
    const hasSessionCookie = Cookies.get("session_id");
    const isTabAuthenticated = sessionStorage.getItem("tab_authenticated");

    // Delay tab registration to allow login process to complete
    const timer = setTimeout(async () => {
      try {
        // If no session cookie, don't register tab
        if (!hasSessionCookie) {
          return;
        }

        // Get current active tabs from localStorage
        const activeTabsStr = localStorage.getItem("active_login_tabs") || "[]";

        // Set authentication flags for this tab
        sessionStorage.setItem("tab_authenticated", "true");
        sessionStorage.setItem("tab_authorized", "true");

        // Register this tab in active tabs list
        const updatedTabs = [
          ...JSON.parse(activeTabsStr), // Existing tabs
          {
            tabId: currentTabId, // This tab's ID
            timestamp: Date.now(), // Current time
            url: window.location.href, // Current URL
          },
        ];

        // Update active tabs in localStorage
        localStorage.setItem("active_login_tabs", JSON.stringify(updatedTabs));
      } catch (error) {
        // Log error but don't crash
      }
    }, 3000); // 3-second delay for login completion

    // Cleanup: Clear timeout on unmount
    return () => {
      clearTimeout(timer);
    };
  }, [handleLogout]); // Dependency: logout handler

  /**
   * Effect: Maintains active tab tracking and cleanup
   *
   * @effect
   * @dependencies None (empty array = run once on mount)
   *
   * @description
   * Manages tab activity tracking and cleanup:
   * 1. Updates tab activity on user interactions
   * 2. Periodic cleanup of stale tabs
   * 3. Removes tab from active list on unmount
   *
   * @events
   * - click: User clicks anywhere
   * - keydown: User presses key
   * - mousemove: User moves mouse
   * - visibilitychange: Tab becomes visible
   *
   * @cleanup
   * - Every 15 seconds: Remove tabs inactive > 60 seconds
   * - On unmount: Remove this tab from active list
   *
   * @purpose
   * - Accurate tab activity tracking
   * - Cleanup of orphaned tab entries
   * - Memory management
   */
  useEffect(() => {
    // Get current tab ID from sessionStorage
    const currentTabId = sessionStorage.getItem("current_tab_id");

    // If no tab ID, exit (should not happen if effect runs after initialization)
    if (!currentTabId) return;

    /**
     * Updates this tab's last activity timestamp in localStorage
     * @function updateTabActivity
     * @returns {void}
     */
    const updateTabActivity = () => {
      try {
        // Get current active tabs from localStorage
        const activeTabsStr = localStorage.getItem("active_login_tabs") || "[]";
        const activeTabs = JSON.parse(activeTabsStr);

        // Find this tab in active tabs list
        const tabIndex = activeTabs.findIndex(
          (tab) => tab.tabId === currentTabId,
        );

        // If found, update timestamp
        if (tabIndex !== -1) {
          activeTabs[tabIndex].timestamp = Date.now();
          localStorage.setItem("active_login_tabs", JSON.stringify(activeTabs));
        }
      } catch (error) {
        // Log error but don't crash
      }
    };

    /**
     * Event handler for user activity - updates tab activity
     * @function activityHandler
     * @returns {void}
     */
    const activityHandler = () => {
      updateTabActivity();
    };

    // Add event listeners for common user interactions
    window.addEventListener("click", activityHandler);
    window.addEventListener("keydown", activityHandler);
    window.addEventListener("mousemove", activityHandler);

    // Set up periodic cleanup of stale tabs (inactive > 60 seconds)
    const cleanupInterval = setInterval(() => {
      try {
        const activeTabsStr = localStorage.getItem("active_login_tabs") || "[]";
        const activeTabs = JSON.parse(activeTabsStr);

        // Filter out tabs inactive for more than 60 seconds
        const freshTabs = activeTabs.filter(
          (tab) => Date.now() - tab.timestamp < 60000, // 60 seconds in milliseconds
        );

        // Update storage if any tabs were removed
        if (freshTabs.length !== activeTabs.length) {
          localStorage.setItem("active_login_tabs", JSON.stringify(freshTabs));
        }
      } catch (error) {
        // Log error but don't crash
      }
    }, 15000); // Cleanup every 15 seconds

    // Cleanup function - runs when component unmounts
    return () => {
      // Remove event listeners
      window.removeEventListener("click", activityHandler);
      window.removeEventListener("keydown", activityHandler);
      window.removeEventListener("mousemove", activityHandler);

      // Clear cleanup interval
      clearInterval(cleanupInterval);

      // Remove this tab from active tabs list
      try {
        const activeTabsStr = localStorage.getItem("active_login_tabs") || "[]";
        const activeTabs = JSON.parse(activeTabsStr);

        // Filter out this tab
        const updatedTabs = activeTabs.filter(
          (tab) => tab.tabId !== currentTabId,
        );

        // Update localStorage
        localStorage.setItem("active_login_tabs", JSON.stringify(updatedTabs));
      } catch (error) {
        // Log error but don't crash
      }
    };
  }, []); // Empty dependency array = run once on mount



  /**
   * Effect: Handles browser tab visibility changes
   *
   * @effect
   * @dependencies None (empty array = run once on mount)
   *
   * @description
   * Updates tab activity when user switches to this tab.
   * Uses visibilitychange event to detect tab focus changes.
   *
   * @event
   * visibilitychange: Fired when tab becomes visible or hidden
   *
   * @logic
   * - When tab becomes visible: Update tab activity timestamp
   * - When tab becomes hidden: No action needed
   *
   * @purpose
   * - Accurate activity tracking when switching between tabs
   * - Prevents false inactivity detection during tab switching
   */
  useEffect(() => {
    /**
     * Handles tab visibility change events
     * @function handleVisibilityChange
     * @returns {void}
     */
    const handleVisibilityChange = () => {
      // Get current tab ID
      const currentTabId = sessionStorage.getItem("current_tab_id");
      if (!currentTabId) return;

      // Only update when tab becomes visible (user switched to this tab)
      if (document.visibilityState === "visible") {
        try {
          const activeTabsStr =
            localStorage.getItem("active_login_tabs") || "[]";
          const activeTabs = JSON.parse(activeTabsStr);

          // Find this tab and update timestamp
          const tabIndex = activeTabs.findIndex(
            (tab) => tab.tabId === currentTabId,
          );
          if (tabIndex !== -1) {
            activeTabs[tabIndex].timestamp = Date.now();
            localStorage.setItem(
              "active_login_tabs",
              JSON.stringify(activeTabs),
            );
          }
        } catch (error) {
          // Log error but don't crash
        }
      }
    };

    // Add visibility change listener
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Cleanup: Remove listener on unmount
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []); // Empty dependency array = run once on mount

  // ============================== MONITORING CONTROL ==============================

  /**
   * Stops all session and inactivity monitoring
   *
   * @function stopSessionMonitoring
   * @returns {void}
   *
   * @description
   * Cleans up all monitoring intervals and resets flags:
   * 1. Clears inactivity check interval
   * 2. Resets checking flag
   * 3. Resets retry counter
   *
   * @cleanup
   * - Intervals: Cleared and nullified
   * - Flags: Reset to default values
   * - Refs: Reset tracking values
   *
   * @purpose
   * - Prevents memory leaks
   * - Stops unnecessary API calls
   * - Prepares for component unmount or logout
   *
   * @since 1.0.0
   */
  const stopSessionMonitoring = useCallback(() => {
    // Clear inactivity check interval if exists
    if (inactivityCheckRef.current) {
      clearInterval(inactivityCheckRef.current);
      inactivityCheckRef.current = null; // Reset ref
    }

    // Reset session checking flag
    isCheckingSessionRef.current = false;

    // Reset retry counter
    retryCountRef.current = 0;
  }, []); // No dependencies

  // ============================== COMPONENT INITIALIZATION ==============================

  /**
   * Main initialization effect - runs once on component mount
   *
   * @effect
   * @dependencies fetchRoleData, startSessionMonitoring, startInactivityMonitoring, stopSessionMonitoring
   *
   * @description
   * Sets up the component on mount:
   * 1. Sets component mount flag
   * 2. Initializes last activity timestamp
   * 3. Fetches user role data
   * 4. Starts session monitoring
   * 5. Starts inactivity monitoring
   * 6. Returns cleanup function
   *
   * @lifecycle
   * - Mount: Initializes all functionality
   * - Update: No re-runs (specific dependencies)
   * - Unmount: Cleanup via returned function
   *
   * @cleanup
   * - Sets mount flag to false
   * - Stops all monitoring
   * - Prevents memory leaks
   *
   * @performance
   * - Runs only once on mount
   * - Cleanup prevents memory leaks
   * - Async operations don't block render
   */
  useEffect(() => {
    // Set mount flag to true
    isComponentMountedRef.current = true;

    // Initialize last activity timestamp in sessionStorage
    sessionStorage.setItem("lastActivity", Date.now().toString());

    // Start all required operations
    fetchRoleData(); // Fetch user roles
    startSessionMonitoring(); // Start session validation
    startInactivityMonitoring(); // Start inactivity monitoring

    // Cleanup function - runs when component unmounts
    return () => {
      // Set mount flag to false to prevent state updates
      isComponentMountedRef.current = false;

      // Stop all monitoring
      stopSessionMonitoring();
    };
  }, [
    fetchRoleData, // Dependency: role fetcher
    startSessionMonitoring, // Dependency: session monitoring starter
    startInactivityMonitoring, // Dependency: inactivity monitoring starter
    stopSessionMonitoring, // Dependency: monitoring stopper
  ]);

  // ============================== ROLE SELECTION HANDLER ==============================

  /**
   * Handles user role selection with session validation
   *
   * @async
   * @function handleRoleSelect
   * @param {string} roleName - The name of the role to select
   * @returns {Promise<void>}
   *
   * @description
   * Manages role selection process:
   * 1. Validates current session
   * 2. Updates selected role state
   * 3. Persists role in cookies and storage
   * 4. Dispatches role change event
   * 5. Navigates to dashboard if needed
   *
   * @process
   * 1. Check session validity
   * 2. Update state and persistence
   * 3. Close profile menu
   * 4. Dispatch custom event
   * 5. Navigate if role changed or initial selection
   *
   * @persistence
   * - Cookies: selectedRole, userRole, userData
   * - sessionStorage: userRole
   * - localStorage: userRole
   *
   * @navigation
   * - Role changed: Hard redirect to /dashboard
   * - Initial selection: navigate() to /dashboard
   * - Same role: No navigation
   *
   * @events
   * - roleChanged: Custom event dispatched to window
   *
   * @example
   * // Select admin role:
   * await handleRoleSelect("Administrator");
   *
   * @since 1.0.0
   */
  const handleRoleSelect = async (roleName) => {
    // STEP 1: VALIDATE SESSION BEFORE ALLOWING ROLE CHANGE

    const isSessionValid = await checkSessionStatus(false, true); // User-initiated check

    // If session invalid, exit without changing role
    if (!isSessionValid) {
      return;
    }

    // STEP 2: STORE PREVIOUS ROLE FOR COMPARISON

    const previousRole = selectedRole;

    // STEP 3: UPDATE SELECTED ROLE STATE

    setSelectedRole(roleName); // Update React state

    // Persist role in cookies with different expiration strategies
    setCookie("selectedRole", roleName); // Session cookie (no expiration)
    setCookie("userRole", roleName, 7); // Persistent cookie (7 days)

    // STEP 4: UPDATE ROLE IN USER DATA COOKIE IF EXISTS

    const userDataCookie = getCookie("userData");
    if (userDataCookie) {
      try {
        const userData = JSON.parse(userDataCookie); // Parse existing user data
        userData.role = roleName; // Update role field
        setCookie("userData", JSON.stringify(userData), 7); // Save back with 7-day expiry
      } catch (e) {
        // Silently handle parsing errors - don't crash on corrupt cookie
      }
    }

    // STEP 5: UPDATE ROLE IN OTHER STORAGE LOCATIONS

    // Update sessionStorage if userRole exists there
    if (sessionStorage.getItem("userRole")) {
      sessionStorage.setItem("userRole", roleName);
    }

    // Update localStorage if userRole exists there
    if (localStorage.getItem("userRole")) {
      localStorage.setItem("userRole", roleName);
    }

    // STEP 6: CLOSE PROFILE MENU

    handleClose2(); // Close the dropdown menu

    // STEP 7: DISPATCH ROLE CHANGE EVENT FOR OTHER COMPONENTS

    window.dispatchEvent(
      new CustomEvent("roleChanged", {
        detail: { newRole: roleName }, // Pass new role in event detail
      }),
    );

    // STEP 8: NAVIGATE TO DASHBOARD IF APPROPRIATE

    // If role changed (not initial selection), hard redirect
    if (previousRole && previousRole !== roleName) {
      window.location.href = "/HR-DAS-001"; // Hard redirect for full page refresh
    } else if (!previousRole) {
      // If this is initial role selection, use navigate()
      navigate("/HR-DAS-001"); // Programmatic navigation
    }
    // If same role selected, no navigation needed
  };

  // ============================== USER ACTIVITY DETECTION ==============================

  /**
   * Handles user activity detection for session extension
   *
   * @async
   * @function handleUserActivity
   * @param {Event} event - The user activity event (click, keydown, mousemove)
   * @returns {Promise<void>}
   *
   * @description
   * Updates last activity timestamp and triggers session check:
   * 1. Only processes click events (for performance)
   * 2. Updates last activity in sessionStorage
   * 3. In immediate logout mode, triggers session check
   *
   * @performance
   * - Only handles click events (reduces overhead)
   * - Debounced session checks (10ms minimum)
   * - Async/await for non-blocking operation
   *
   * @logic
   * - All events: Update activity timestamp
   * - Click events + immediate mode: Check session
   * - Rate limited: 10ms minimum between checks
   *
   * @purpose
   * - Extends session on user activity
   * - Provides real-time session validation
   * - Prevents unnecessary API calls
   *
   * @since 1.0.0
   */
  const handleUserActivity = useCallback(
    async (event) => {
      // Only process click events to reduce performance impact
      // Keydown and mousemove events are captured elsewhere for tab activity
      if (event.type !== "click") {
        return;
      }

      // Update last activity timestamp in sessionStorage
      sessionStorage.setItem("lastActivity", Date.now().toString());

      // In immediate logout mode, check session status after user activity
      if (IMMEDIATE_LOGOUT_MODE) {
        const lastCheck = lastSuccessfulCheckRef.current || 0;
        const timeSinceLastCheck = Date.now() - lastCheck;

        // Only check if enough time has passed since last check (10ms debounce)
        if (timeSinceLastCheck > 60000) {
          await checkSessionStatus(false, true); // User-initiated check
        }
      }
    },
    [checkSessionStatus], // Dependency: session checker
  );

  /**
   * Effect: Sets up user activity event listeners
   *
   * @effect
   * @dependencies handleUserActivity
   *
   * @description
   * Adds click event listener for user activity detection:
   * 1. Sets up passive event listener for performance
   * 2. Uses capture phase for reliability
   * 3. Cleans up on component unmount
   *
   * @performance
   * - Passive listener: Improves scrolling performance
   * - Capture phase: Ensures event capture
   * - Single event type: Reduces overhead
   *
   * @cleanup
   * - Removes event listener
   * - Clears any pending timeouts
   *
   * @purpose
   * - Detect user activity for session extension
   * - Minimal performance impact
   * - Reliable event capture
   */
  useEffect(() => {
    // Define events to monitor - only click for performance
    const events = ["click"];

    /**
     * Adds event listeners for user activity detection
     * @function addEventListeners
     * @returns {void}
     */
    const addEventListeners = () => {
      events.forEach((event) => {
        // Add event listener with performance optimizations
        document.addEventListener(event, handleUserActivity, {
          passive: true, // Improves scrolling performance
          capture: true, // Ensures event capture in all phases
        });
      });
    };

    /**
     * Removes event listeners during cleanup
     * @function removeEventListeners
     * @returns {void}
     */
    const removeEventListeners = () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleUserActivity, {
          capture: true, // Must match capture setting
        });
      });
    };

    // Add event listeners on mount
    addEventListeners();

    // Cleanup function - runs on unmount
    return () => {
      removeEventListeners(); // Remove event listeners

      // Clear any pending timeouts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [handleUserActivity]); // Dependency: activity handler

  // ============================== UI HANDLERS ==============================

  /**
   * Handles manual logout trigger from UI button
   *
   * @function handleManualLogout
   * @returns {void}
   *
   * @description
   * Triggers manual logout process when user clicks logout button.
   * Calls the main logout handler with manual flag.
   *
   * @example
   * // Called by logout button:
   * <Button onClick={handleManualLogout}>Logout</Button>
   *
   * @since 1.0.0
   */
  const handleManualLogout = () => {
    handleLogout(false); // false = manual logout
  };

  /**
   * Handles refreshing role data from UI
   *
   * @function handleRefreshRoles
   * @returns {void}
   *
   * @description
   * Triggers re-fetch of role data from backend.
   * Useful when roles may have changed or if fetch failed previously.
   *
   * @example
   * // Could be called by refresh button:
   * <Button onClick={handleRefreshRoles}>Refresh Roles</Button>
   *
   * @note Currently not attached to UI element, available for future use
   *
   * @since 1.1.0
   */
  const handleRefreshRoles = () => {
    fetchRoleData();
  };

  // ============================== RENDER LOGIC ==============================

  /**
   * Extract available roles from roleData state
   * @type {Array<Object>}
   * @description
   * Array of role objects available to current user.
   * Each role object should have at least a RoleName property.
   * Defaults to empty array if no roleData or Records.
   */
  const availableRoles = roleData?.Records || [];

  /**
   * Main render function - returns JSX for profile component
   * @returns {JSX.Element} Profile component UI
   *
   * @structure
   * 1. Profile avatar button (opens menu)
   * 2. Dropdown menu with:
   *    - Current role display
   *    - Available roles list
   *    - Error/loading states
   *    - Logout button
   *
   * @styling
   * - Uses Material-UI components
   * - Custom colors for selected state
   * - Responsive sizing
   * - Accessible markup
   */
  return (
    <Box>
      {/* 
        PROFILE AVATAR BUTTON 
        Clicking this opens the profile dropdown menu
      */}
      <IconButton
        size="large" // Large touch target for accessibility
        aria-label="profile menu" // Screen reader label
        color="inherit" // Inherit color from parent
        aria-controls="msgs-menu" // Associated menu ID
        aria-haspopup="true" // Indicates has popup menu
        sx={{
          // Conditional styling when menu is open
          ...(typeof anchorEl2 === "object" && {
            color: "#ed553b", // Brand color when menu open
          }),
        }}
        onClick={handleClick2} // Click handler to open menu
      >
        {/* 
          USER AVATAR 
          Displays profile image or default avatar
        */}
        <Avatar
          src={profileImg} // Profile image source
          alt={profileImg} // Alt text (same as src for now)
          sx={{
            width: 45, // Fixed width
            height: 45, // Fixed height (square)
          }}
        />
      </IconButton>

      {/* 
        PROFILE DROPDOWN MENU 
        Contains role selection and logout options
      */}
      <Menu
        id="msgs-menu" // ID referenced by aria-controls
        anchorEl={anchorEl2} // Element to anchor menu to
        keepMounted // Keep in DOM when closed for performance
        open={Boolean(anchorEl2)} // Open when anchorEl2 is set
        onClose={handleClose2} // Handler for closing menu
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }} // Anchor position
        transformOrigin={{ horizontal: "right", vertical: "top" }} // Menu position
        sx={{
          "& .MuiMenu-paper": {
            // Style the menu paper component
            width: "300px", // Fixed width
            maxHeight: "400px", // Maximum height
            overflowY: "auto", // Vertical scroll if needed
          },
        }}
      >
        {/* 
          CURRENT ROLE DISPLAY SECTION 
          Shows currently selected role when available
        */}
        {selectedRole && (
          <Box px={2} py={1}>
            {" "}
            {/* Padding: 2 horizontal, 1 vertical */}
            <Typography variant="subtitle2" color="text.secondary">
              Current Role: {/* Label */}
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: "bold" }}>
              {selectedRole} {/* Selected role name */}
            </Typography>
          </Box>
        )}

        {/* Horizontal divider between sections */}
        <Divider />

        {/* 
          ROLES SECTION 
          Contains available roles, loading states, and errors
        */}
        <Box px={2} py={1}>
          {/* 
            ERROR DISPLAY 
            Shows error messages when API calls fail
          */}
          {error && (
            <Alert
              severity="error" // Error styling
              sx={{
                mb: 1, // Margin bottom: 1 spacing unit
                fontSize: "0.75rem", // Smaller font for compact display
              }}
            >
              {error} {/* Error message from state */}
            </Alert>
          )}

          {/* 
            LOADING INDICATOR 
            Shows spinner when fetching roles (and no data yet)
          */}
          {loading && !roleData && (
            <Box
              display="flex" // Flex container
              justifyContent="center" // Center horizontally
              py={2} // Padding vertical: 2 spacing units
            >
              <CircularProgress size={20} /> {/* Small loading spinner */}
            </Box>
          )}

          {/* 
            AVAILABLE ROLES LIST 
            Shows when roles are available and loaded
          */}
          {availableRoles.length > 0 && (
            <Box>
              {/* 
                ROLE COUNT DISPLAY 
                Shows number of available roles
              */}
              <Typography
                variant="caption" // Small caption text
                color="textSecondary" // Secondary text color
                sx={{
                  mb: 1, // Margin bottom: 1 spacing unit
                  display: "block", // Block display for proper spacing
                }}
              >
                {availableRoles.length} role
                {availableRoles.length !== 1 ? "s" : ""} available
                {/* Dynamic pluralization */}
              </Typography>

              {/* 
                ROLE ITEMS 
                Map through available roles to create menu items
              */}
              {availableRoles.map((role, index) => (
                <MenuItem
                  key={index} // Unique key for React list
                  onClick={() => handleRoleSelect(role.RoleName)} // Click handler
                  selected={role.RoleName === selectedRole} // Selected state
                  sx={{
                    mb: 1, // Margin bottom between items
                    borderRadius: 1, // Slightly rounded corners
                    // Background color based on selection state
                    bgcolor:
                      role.RoleName === selectedRole
                        ? "#ed553b" // Brand color when selected
                        : "background.paper", // Default paper color
                    // Hover styles
                    "&:hover": {
                      bgcolor:
                        role.RoleName === selectedRole
                          ? "#f8c6b0" // Light brand color on hover when selected
                          : "action.hover", // Default hover color
                    },
                  }}
                >
                  {/* 
                    ROLE NAME TEXT 
                    Displays the role name with appropriate styling
                  */}
                  <ListItemText
                    primary={role.RoleName} // Role name as primary text
                    primaryTypographyProps={{
                      // Font weight based on selection
                      fontWeight:
                        role.RoleName === Cookies.get("userRole") ? "bold" : "normal",
                      // Text color based on selection
                      color:
                        role.RoleName === Cookies.get("userRole")
                          ? "#ed553b" // Brand color when selected
                          : "text.primary", // Default text color
                    }}
                  />
                </MenuItem>
              ))}
            </Box>
          )}

          {/* 
            NO ROLES AVAILABLE MESSAGE 
            Shows when role data exists but no roles are available
          */}
          {roleData && availableRoles.length === 0 && (
            <Box
              py={2} // Padding vertical: 2 spacing units
              textAlign="center" // Center align text
            >
              <Typography variant="body2" color="text.secondary">
                No roles available {/* Informative message */}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Horizontal divider between roles and logout */}
        <Divider />

        {/* --- NEW EDIT PROFILE MENU ITEM --- */}
        <MenuItem onClick={handleEditProfile} sx={{ px: 2, py: 1.5 }}>
          <ListItemText primary="Edit Profile" />
        </MenuItem>

        <Divider />
        {/* 
          LOGOUT BUTTON SECTION 
          Contains the logout button at bottom of menu
        */}
        <Box
          mt={1} // Margin top: 1 spacing unit
          py={1} // Padding vertical: 1 spacing unit
          px={2} // Padding horizontal: 2 spacing units
        >
          <Button
            variant="contained" // Filled button style
            color="primary" // Primary color theme
            fullWidth // Full width of container
            onClick={handleManualLogout} // Click handler
            sx={{
              backgroundColor: "#ed553b", // Custom brand color
              "&:hover": {
                backgroundColor: "#d94a32", // Darker brand color on hover
              },
            }}
          >
            Logout {/* Button text */}
          </Button>
        </Box>
      </Menu>
    </Box>
  );
};

// Export the component as default
export default Profile;
