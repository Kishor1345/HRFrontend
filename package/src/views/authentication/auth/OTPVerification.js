/**
 * @file OtpVerification.jsx
 * @author Susmitha V
 * @date 24-12-2025
 * @version 1.0.0
 *
 * @overview Secure OTP (One-Time Password) Verification Component
 *
 * @description
 * This component provides a secure two-factor authentication (2FA) system using OTP.
 * It includes features like trusted device management, multi-tab session handling,
 * encrypted communication, and device fingerprinting for enhanced security.
 *
 * @features
 * - 6-digit OTP input with auto-focus and keyboard navigation
 * - Device fingerprinting for trusted device recognition
 * - 30-day trusted device persistence
 * - Multi-tab session conflict management
 * - Encrypted API communication using Web Crypto API
 * - Auto-submit on complete OTP entry
 * - Resend OTP with attempt limiting
 * - Countdown timer for OTP expiration
 *
 * @dependencies
 * - React 18+ with Hooks
 * - Material-UI 5+ for UI components
 * - js-cookie for cookie management
 * - react-router-dom for navigation
 * - Custom encryption/decryption utilities
 *
 * @security-features
 * - Web Crypto API for encryption/decryption
 * - Device fingerprinting (canvas-based + browser features)
 * - Session-based authentication tokens
 * - HTTPS-only API communication
 * - Trusted device expiration (30 days)
 * - Multi-tab session validation
 *
 * @usage
 * // Basic usage in a login flow
 * <OtpVerification
 *   verifiedUser={userData}
 *   onOtpSuccess={(data) => handleSuccess(data)}
 *   onResendOtp={resendOtpFunction}
 *   phoneNumber="+1234567890"
 *   otpLoading={false}
 *   sessionId="abc123-session-id"
 *   onOtpFailure={handleOtpFailure}
 *   onBackToLogin={goBackToLogin}
 * />
 *
 * @props
 * @prop {Object} verifiedUser - User object from previous verification step
 * @prop {Function} onOtpSuccess - Callback fired on successful OTP verification
 * @prop {Function} onResendOtp - Function to resend OTP to user's phone
 * @prop {string} phoneNumber - User's phone number (will be masked in UI)
 * @prop {boolean} [otpLoading=false] - Loading state for OTP resend operation
 * @prop {string} sessionId - Current session identifier from backend
 * @prop {Function} onOtpFailure - Callback fired on OTP verification failure
 * @prop {Function} onBackToLogin - Callback to navigate back to login screen
 *
 * @returns {JSX.Element} Rendered OTP verification interface
 */

// ============================================================================
// IMPORT SECTION
// ============================================================================

// React core imports - used for component creation and lifecycle management
import React, { useState, useEffect, useRef, forwardRef } from "react";

// React Router import - for programmatic navigation
import { useNavigate } from "react-router-dom";

// Material-UI component imports - for building the user interface
import {
  Box, // Container component for layout
  TextField, // Input field for OTP digits
  Button, // Interactive buttons for actions
  CircularProgress, // Loading indicator
  Typography, // Text display component
  Checkbox, // Toggle for trust device option
  FormControlLabel, // Label wrapper for checkbox
  Divider, // Visual separator
  Chip, // Small status indicators
} from "@mui/material";

// Material-UI icon imports - for visual indicators
import {
  Refresh, // Icon for resend OTP action
  CheckCircle, // Icon for success states
  Timer, // Icon for countdown timer
  Check, // Icon for verification
  Delete, // Icon for delete action (not used but imported)
} from "@mui/icons-material";

// Cookie management library - for handling browser cookies
import Cookies from "js-cookie";

// Security utility imports - for encryption and WebCrypto checks
import { isWebCryptoSupported } from "src/components/Decryption/Decrypt";
import {
  decryptData, // Function to decrypt API responses
  encryptPayloadForGo, // Function to encrypt data for backend
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
// ============================================================================
// CONSTANTS AND UTILITY FUNCTIONS
// ============================================================================

/**
 * @constant {number} TRUST_DURATION_DAYS
 * @description Number of days a device remains trusted after user approval
 * @default 30
 * @note This affects security - shorter duration means more frequent verification
 */
const TRUST_DURATION_DAYS = 30;

/**
 * @function getAuthHeaders
 * @async
 * @description Constructs authentication headers for API requests by retrieving
 *              encrypted token from cookies and formatting authorization header
 *
 * @algorithm
 * 1. Retrieve HRToken from browser cookies
 * 2. Format as Bearer token in Authorization header
 * 3. Set Content-Type to application/json
 *
 * @returns {Promise<Object>} Headers object for fetch requests
 * @returns {string} headers["Content-Type"] - Always "application/json"
 * @returns {string} headers["Authorization"] - Bearer token from cookies
 *
 * @example
 * // Returns: { "Content-Type": "application/json", "Authorization": "Bearer abc123" }
 * const headers = await getAuthHeaders();
 *
 * @throws {Error} If cookie retrieval fails (handled by calling function)
 */
const getAuthHeaders = async () => {
  // Step 1: Get encrypted authentication token from HRToken cookie
  const encryptedToken = Cookies.get("HRToken");

  // Step 2: Return formatted headers object
  return {
    "Content-Type": "application/json", // Required for JSON API
    Authorization: `Bearer ${encryptedToken}`, // Bearer token format
  };
};

/**
 * @function generateDeviceFingerprint
 * @description Creates a unique identifier for the current device/browser combination
 *              using multiple browser and hardware characteristics
 *
 * @security-note This is a client-side fingerprinting technique that combines:
 * - Browser user agent and language
 * - Screen resolution
 * - Timezone offset
 * - Canvas fingerprinting (creates unique image data)
 * - Hardware concurrency (CPU cores)
 * - Device memory (RAM)
 *
 * @algorithm
 * 1. Create canvas element and draw text (canvas fingerprinting)
 * 2. Collect 7 browser/device characteristics
 * 3. Join with pipe separator to create fingerprint string
 * 4. Apply simple hash algorithm (DJB2 variant) to string
 * 5. Convert hash to hexadecimal string
 *
 * @returns {string} Hexadecimal hash representing the device fingerprint
 * @example "1a2b3c4d5e6f"
 *
 * @note Canvas fingerprinting is used because it produces slightly different
 *       results across browsers/devices due to rendering differences
 */
const generateDeviceFingerprint = () => {
  // Step 1: Canvas fingerprinting - creates unique identifier based on graphics rendering
  const canvas = document.createElement("canvas"); // Create in-memory canvas
  const ctx = canvas.getContext("2d"); // Get 2D drawing context

  // Configure canvas for consistent fingerprinting
  ctx.textBaseline = "top"; // Set text alignment
  ctx.font = "14px Arial"; // Set font (affects rendering)
  ctx.fillText("Device fingerprint", 2, 2); // Draw text to canvas

  // Step 2: Collect browser and device characteristics
  const fingerprint = [
    navigator.userAgent, // Browser identification string
    navigator.language, // User's preferred language
    `${screen.width}x${screen.height}`, // Screen resolution (e.g., "1920x1080")
    new Date().getTimezoneOffset(), // Timezone offset in minutes from UTC
    canvas.toDataURL(), // Canvas data URL (unique per device)
    navigator.hardwareConcurrency || "unknown", // Number of CPU cores
    navigator.deviceMemory || "unknown", // Device memory in GB
  ].join("|"); // Join with pipe for consistent formatting

  // Step 3: Simple hash algorithm (DJB2 variant) to convert string to numeric hash
  let hash = 0; // Initialize hash value
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i); // Get ASCII code of character
    hash = (hash << 5) - hash + char; // hash * 33 + char (DJB2 algorithm)
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Step 4: Return absolute hexadecimal value (always positive)
  return Math.abs(hash).toString(16);
};

/**
 * @function getDeviceInfo
 * @description Extracts human-readable device and browser information from user agent string
 *
 * @algorithm
 * 1. Check user agent for mobile device patterns
 * 2. Determine specific device type (iPhone, iPad, Android, etc.)
 * 3. Identify browser type (Chrome, Firefox, Safari, Edge)
 * 4. Format as "DeviceType - Browser"
 *
 * @returns {string} Formatted device information string
 * @example "iPhone - Safari" or "Desktop - Chrome"
 */
const getDeviceInfo = () => {
  const ua = navigator.userAgent; // Full user agent string from browser
  let deviceType = "Unknown Device";
  let browser = "Unknown Browser";

  // Device detection logic
  if (/Mobile|Android|iPhone|iPad/i.test(ua)) {
    // Mobile device detected
    if (/iPhone/i.test(ua)) deviceType = "iPhone";
    else if (/iPad/i.test(ua)) deviceType = "iPad";
    else if (/Android/i.test(ua)) deviceType = "Android Device";
    else deviceType = "Mobile Device"; // Generic mobile
  } else {
    deviceType = "Desktop"; // Not mobile, assume desktop
  }

  // Browser detection logic (order matters for accurate detection)
  if (/Chrome/i.test(ua) && !/Edge/i.test(ua)) browser = "Chrome";
  else if (/Firefox/i.test(ua)) browser = "Firefox";
  else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/Edge/i.test(ua)) browser = "Edge";

  return `${deviceType} - ${browser}`;
};

// ============================================================================
// REACT COMPONENTS
// ============================================================================

/**
 * @component OtpInput
 * @description Individual OTP digit input component with keyboard navigation support
 * @extends React.ForwardRefExoticComponent
 *
 * @prop {string} value - Current digit value (0-9 or empty)
 * @prop {Function} onChange - Callback when digit value changes
 * @prop {boolean} disabled - Whether input is disabled (e.g., during verification)
 * @prop {number} index - Position in OTP sequence (0-5)
 * @prop {Function} onKeyDown - Keyboard event handler for navigation
 * @prop {Function} onPaste - Paste event handler for bulk input
 * @prop {React.Ref} ref - Forwarded ref to the TextField input element
 *
 * @features
 * - Single digit input only (0-9)
 * - Auto-focus management
 * - Keyboard navigation (arrows, home, end)
 * - Paste handling for multiple digits
 * - Visual feedback for focus and hover states
 *
 * @example
 * <OtpInput
 *   value="5"
 *   onChange={(index, value) => handleChange(index, value)}
 *   disabled={false}
 *   index={2}
 *   onKeyDown={handleKeyDown}
 *   onPaste={handlePaste}
 * />
 */
const OtpInput = forwardRef(
  ({ value, onChange, disabled, index, onKeyDown, onPaste }, ref) => {
    /**
     * @function handleChange
     * @description Handles input change events for the OTP digit
     * @param {Event} e - Input change event
     *
     * @algorithm
     * 1. Extract input value
     * 2. Remove any non-digit characters using regex
     * 3. Limit to first character only (single digit)
     * 4. Call parent onChange with index and cleaned value
     */
    const handleChange = (e) => {
      // Sanitize input: allow only digits, take only first character
      const val = e.target.value.replace(/\D/g, "").slice(0, 1);
      onChange(index, val); // Notify parent component
    };

    /**
     * @function handleKeyDown
     * @description Handles keyboard events for navigation and input control
     * @param {KeyboardEvent} e - Keyboard event
     */
    const handleKeyDown = (e) => {
      onKeyDown(e, index); // Delegate to parent handler
    };

    /**
     * @function handlePaste
     * @description Handles paste events for bulk OTP input
     * @param {ClipboardEvent} e - Paste event
     */
    const handlePaste = (e) => {
      onPaste(e, index); // Delegate to parent handler
    };

    return (
      <TextField
        // React ref forwarding to access DOM element
        inputRef={ref}
        // Value binding
        value={value}
        // Event handlers
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        // Disabled state (during verification, expiration, etc.)
        disabled={disabled}
        // Input element properties
        inputProps={{
          maxLength: 1, // Enforce single character limit
          style: {
            textAlign: "center", // Center digit
            fontSize: "1.5rem", // Large font for visibility
            fontWeight: "500", // Medium weight
            padding: "12px 0", // Vertical padding
          },
          autoComplete: "one-time-code", // Browser hint for OTP fields
        }}
        // Material-UI styling with sx prop
        sx={{
          width: "50px", // Fixed width for consistent layout

          // Style the outlined input root
          "& .MuiOutlinedInput-root": {
            borderRadius: "8px", // Rounded corners
            transition: "all 0.2s ease-in-out", // Smooth transitions

            // Hover state styling
            "&:hover fieldset": {
              borderColor: disabled ? "#e0e0e0" : "#1976d2", // Blue when active
              borderWidth: "2px", // Thicker border on hover
            },

            // Focus state styling
            "&.Mui-focused fieldset": {
              borderColor: "#1976d2", // Blue border
              borderWidth: "2px", // Thicker border
              boxShadow: "0 0 0 3px rgba(25, 118, 210, 0.12)", // Glow effect
            },

            // Fieldset (border) styling
            "& fieldset": {
              transition: "all 0.2s ease-in-out", // Smooth border transitions
            },
          },

          // Input text styling
          "& .MuiInputBase-input": {
            transition: "all 0.2s ease-in-out", // Smooth text transitions
          },
        }}
      />
    );
  },
);

// ============================================================================
// MAIN OTP VERIFICATION COMPONENT
// ============================================================================

/**
 * @component OtpVerification
 * @description Main OTP verification component with comprehensive security features
 * @extends React.Component
 *
 * @lifecycle
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │ 1. MOUNT: Initialize component, check trusted device                   │
 * │ 2. EFFECT: Auto-submit OTP when complete                               │
 * │ 3. RENDER: Display OTP inputs, timer, and actions                      │
 * │ 4. EVENT: Handle user input, verification, resend                      │
 * │ 5. UNMOUNT: Cleanup timers and listeners                               │
 * └─────────────────────────────────────────────────────────────────────────┘
 *
 * @state-management
 * - useState: Local component state (OTP values, timers, errors, etc.)
 * - useRef: DOM references and interval management
 * - useEffect: Side effects and lifecycle management
 * - Cookies: Persistent authentication state
 * - localStorage: Trusted device storage
 * - sessionStorage: Session-specific data
 *
 * @error-handling
 * - Network errors: Display user-friendly messages
 * - API errors: Decrypt and parse error responses
 * - Validation errors: OTP length, expiration, session validity
 * - Security errors: WebCrypto unsupported, encryption failures
 */
const OtpVerification = ({
  // Component props with destructuring
  verifiedUser, // User data from previous authentication step
  onOtpSuccess, // Success callback function
  onResendOtp, // Function to request new OTP
  phoneNumber, // User's phone number (for display)
  otpLoading = false, // Loading state with default value
  sessionId, // Current session identifier
  onOtpFailure, // Failure callback function
  onBackToLogin, // Navigation callback to login
}) => {
  // ========================================================================
  // STATE DECLARATIONS
  // ========================================================================

  /**
   * @state {Array<string>} otpValues
   * @description Array of 6 strings representing each OTP digit
   * @initial ["", "", "", "", "", ""]
   * @example ["1", "2", "3", "4", "5", "6"]
   */
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);

  /**
   * @state {string} error
   * @description Error message to display to user
   * @initial "" (empty string)
   */
  const [error, setError] = useState("");

  /**
   * @state {string} success
   * @description Success message to display to user
   * @initial "" (empty string)
   */
  const [success, setSuccess] = useState("");

  /**
   * @state {boolean} isVerifying
   * @description Flag indicating OTP verification API call is in progress
   * @initial false
   */
  const [isVerifying, setIsVerifying] = useState(false);

  /**
   * @state {number} timeLeft
   * @description Seconds remaining until OTP expires
   * @initial 45 (seconds)
   */
  const [timeLeft, setTimeLeft] = useState(45);

  /**
   * @state {boolean} isOtpExpired
   * @description Flag indicating OTP has expired
   * @initial false
   */
  const [isOtpExpired, setIsOtpExpired] = useState(false);

  /**
   * @state {number} otpSentTime
   * @description Timestamp (ms) when OTP was sent to user
   * @initial Date.now()
   */
  const [otpSentTime, setOtpSentTime] = useState(Date.now());

  /**
   * @state {number} resendAttempts
   * @description Number of remaining OTP resend attempts
   * @initial 3
   */
  const [resendAttempts, setResendAttempts] = useState(3);

  /**
   * @state {boolean} trustThisDevice
   * @description User preference to trust current device for 30 days
   * @initial false
   */
  const [trustThisDevice, setTrustThisDevice] = useState(false);

  /**
   * @state {Array<Object>} trustedDevices
   * @description List of trusted devices for current user
   * @initial [] (empty array)
   */
  const [trustedDevices, setTrustedDevices] = useState([]);

  /**
   * @state {boolean} isCurrentDeviceTrusted
   * @description Flag indicating current device is already trusted
   * @initial false
   */
  const [isCurrentDeviceTrusted, setIsCurrentDeviceTrusted] = useState(false);

  /**
   * @state {boolean} isSkippingOtp
   * @description Flag indicating trusted device OTP skip is in progress
   * @initial false
   */
  const [isSkippingOtp, setIsSkippingOtp] = useState(false);

  /**
   * @state {boolean} isInitialized
   * @description Flag indicating component initialization is complete
   * @initial false
   */
  const [isInitialized, setIsInitialized] = useState(false);

  /**
   * @state {boolean} isCheckingTrustedDevice
   * @description Flag indicating trusted device check is in progress
   * @initial true (checks on mount)
   */
  const [isCheckingTrustedDevice, setIsCheckingTrustedDevice] = useState(true);

  /**
   * @state {boolean} isVerified
   * @description Flag indicating OTP verification was successful
   * @initial false
   */
  const [isVerified, setIsVerified] = useState(false);

  /**
   * @state {boolean} showSuccess
   * @description Flag to control display of success animation/UI
   * @initial false
   */
  const [showSuccess, setShowSuccess] = useState(false);

  /**
   * @state {string|null} tabId
   * @description Unique identifier for current browser tab
   * @initial null (set during initialization)
   */
  const [tabId, setTabId] = useState(null);

  // ========================================================================
  // REF DECLARATIONS
  // ========================================================================

  /**
   * @ref {React.MutableRefObject<NodeJS.Timeout|null>} timerRef
   * @description Reference to OTP countdown timer interval
   * @initial null
   * @usage Stores setInterval ID for cleanup
   */
  const timerRef = useRef(null);

  /**
   * @ref {React.MutableRefObject<Array<React.RefObject>>} inputRefs
   * @description Array of refs to individual OTP input fields
   * @initial [] (empty array, populated in render)
   * @usage Manage focus between OTP inputs
   */
  const inputRefs = useRef([]);

  // Initialize input refs array - creates refs for each OTP digit
  // This pattern ensures refs persist across re-renders
  inputRefs.current = otpValues.map(
    (_, i) => inputRefs.current[i] ?? React.createRef(),
  );

  // ========================================================================
  // HOOKS AND CONSTANTS
  // ========================================================================

  /**
   * @hook useNavigate
   * @description React Router navigation hook for programmatic routing
   */
  const navigate = useNavigate();

  /**
   * @constant {string} API_TOKEN
   * @description Static API token for server authentication
   * @security-note In production, consider:
   * - Environment variables
   * - Dynamic token generation
   * - Token rotation
   * - Secure backend storage
   */
  const API_TOKEN = "HRFGVJISOVp1fncC";

  // ========================================================================
  // HELPER FUNCTIONS
  // ========================================================================

  /**
   * @function getUsername
   * @description Retrieves username from multiple storage locations in priority order
   *
   * @priority-chain
   * 1. sessionStorage (highest priority, most secure for session)
   * 2. localStorage (persistent across sessions)
   * 3. Cookies (server-readable, sent with requests)
   *
   * @returns {string} Username or empty string if not found
   */
  const getUsername = () => {
    const username =
      sessionStorage.getItem("username") || // Session-scoped storage
      localStorage.getItem("username") || // Persistent storage
      Cookies.get("username"); // Cookie storage
    return username || "";
  };

  /**
   * @function checkTrustedDevice
   * @description Checks if current device is trusted for given username
   *
   * @algorithm
   * 1. Generate current device fingerprint
   * 2. Retrieve trusted devices from localStorage
   * 3. Parse JSON and filter expired devices
   * 4. Update localStorage with valid devices (cleanup)
   * 5. Compare fingerprints for match
   * 6. Update component state
   *
   * @param {string} username - User identifier
   * @returns {boolean} True if device is trusted and not expired
   *
   * @side-effects
   * - Updates trustedDevices state
   * - Cleans up expired devices in localStorage
   */
  const checkTrustedDevice = (username) => {
    // Early return if no username
    if (!username) return false;

    // Step 1: Generate fingerprint of current device
    const deviceFingerprint = generateDeviceFingerprint();

    // Step 2: Retrieve trusted devices from localStorage
    // Key format: trusted_devices_{username} for user-specific storage
    const trustedDevicesData = localStorage.getItem(
      `trusted_devices_${username}`,
    );

    // If trusted devices exist for this user
    if (trustedDevicesData) {
      try {
        // Step 3: Parse JSON data
        let devices = JSON.parse(trustedDevicesData);
        const currentTime = new Date().getTime();

        // Step 4: Filter out expired devices (expiresAt < currentTime)
        const validDevices = devices.filter(
          (device) => currentTime < device.expiresAt,
        );

        // Step 5: Update storage if expired devices were removed
        if (validDevices.length !== devices.length) {
          localStorage.setItem(
            `trusted_devices_${username}`,
            JSON.stringify(validDevices),
          );
        }

        // Step 6: Update component state with valid devices
        setTrustedDevices(validDevices);

        // Step 7: Check if current device fingerprint matches any trusted device
        const isTrusted = validDevices.some(
          (device) => device.fingerprint === deviceFingerprint,
        );
        return isTrusted;
      } catch (error) {
        // JSON parsing error - corrupted storage
        return false;
      }
    }

    // No trusted devices found for this user
    return false;
  };

  /**
   * @function addTrustedDevice
   * @description Adds current device to trusted devices list with 30-day expiration
   *
   * @param {string} username - User identifier
   *
   * @algorithm
   * 1. Generate device fingerprint and info
   * 2. Calculate expiration timestamp (current + 30 days)
   * 3. Remove existing entry for same device (avoid duplicates)
   * 4. Create new device object with metadata
   * 5. Update localStorage and component state
   *
   * @side-effects
   * - Updates localStorage
   * - Updates trustedDevices state
   * - Sets isCurrentDeviceTrusted to true
   */
  const addTrustedDevice = (username) => {
    // Early return if no username
    if (!username) return;

    // Step 1: Generate device identification
    const deviceFingerprint = generateDeviceFingerprint();
    const deviceInfo = getDeviceInfo();
    const currentTime = new Date().getTime();

    // Step 2: Calculate expiration (30 days from now)
    const expiresAt = currentTime + TRUST_DURATION_DAYS * 24 * 60 * 60 * 1000;

    // Step 3: Retrieve existing trusted devices
    const existingDevices = JSON.parse(
      localStorage.getItem(`trusted_devices_${username}`) || "[]",
    );

    // Step 4: Remove existing entry for this device (prevent duplicates)
    const filteredDevices = existingDevices.filter(
      (device) => device.fingerprint !== deviceFingerprint,
    );

    // Step 5: Create new device object
    const newDevice = {
      fingerprint: deviceFingerprint, // Unique device identifier
      deviceInfo, // Human-readable device description
      trustedAt: currentTime, // When device was trusted
      expiresAt, // When trust expires
      location: "Current Location", // TODO: Implement geolocation
    };

    // Step 6: Update devices list
    const updatedDevices = [...filteredDevices, newDevice];

    // Step 7: Persist to localStorage
    localStorage.setItem(
      `trusted_devices_${username}`,
      JSON.stringify(updatedDevices),
    );

    // Step 8: Update component state
    setTrustedDevices(updatedDevices);
    setIsCurrentDeviceTrusted(true);
  };






  /**
   * @function removeTrustedDevice
   * @description Removes a device from trusted devices list
   *
   * @param {string} username - User identifier
   * @param {string} fingerprint - Device fingerprint to remove
   *
   * @side-effects
   * - Updates localStorage
   * - Updates trustedDevices state
   * - Rechecks current device trust status
   * - Shows success message (clears after 3 seconds)
   */
  const removeTrustedDevice = (username, fingerprint) => {
    // Retrieve existing devices
    let existingDevices = JSON.parse(
      localStorage.getItem(`trusted_devices_${username}`) || "[]",
    );

    // Filter out device with matching fingerprint
    const updatedDevices = existingDevices.filter(
      (device) => device.fingerprint !== fingerprint,
    );

    // Update storage
    localStorage.setItem(
      `trusted_devices_${username}`,
      JSON.stringify(updatedDevices),
    );

    // Update state
    setTrustedDevices(updatedDevices);
    setIsCurrentDeviceTrusted(checkTrustedDevice(username));

    // Show success feedback
    setSuccess("Device removed successfully.");
    setTimeout(() => setSuccess(""), 3000); // Auto-clear after 3 seconds
  };

  /**
   * @function skipOtpForTrustedDevice
   * @async
   * @description Skips OTP verification for trusted devices (automatic login)
   *
   * @algorithm
   * 1. Validate required data (username, sessionId)
   * 2. Generate current device fingerprint
   * 3. Check for valid, non-expired trusted device
   * 4. Update device trust expiration (refresh)
   * 5. Set authentication cookies
   * 6. Store user data in sessionStorage
   * 7. Navigate to dashboard or call success callback
   *
   * @returns {Promise<boolean>} True if skip successful, false otherwise
   *
   * @error-handling
   * - Falls back to OTP verification if device not trusted
   * - Shows appropriate error messages
   * - Resets component state for OTP flow
   */
  const skipOtpForTrustedDevice = async () => {
    // Validate required data
    const username = getUsername();
    if (!username || !sessionId) {
      setIsCheckingTrustedDevice(false);
      return false;
    }

    try {
      // Set loading state
      setIsSkippingOtp(true);
      setSuccess("Trusted device recognized. Logging you in securely...");

      // Generate current device fingerprint
      const currentFingerprint = generateDeviceFingerprint();

      // Retrieve trusted devices from storage
      const trustedDevicesData = localStorage.getItem(
        `trusted_devices_${username}`,
      );

      // Check if any trusted devices exist
      if (!trustedDevicesData) {
        throw new Error("No trusted devices found");
      }

      // Parse devices and check expiration
      const devices = JSON.parse(trustedDevicesData);
      const now = Date.now();

      // Find valid trusted device (matching fingerprint and not expired)
      const validTrustedDevice = devices.find(
        (device) =>
          device.fingerprint === currentFingerprint && device.expiresAt > now,
      );

      // If no valid trusted device found
      if (!validTrustedDevice) {
        throw new Error("Device not trusted or trust expired");
      }

      // Refresh trust period (update expiration)
      addTrustedDevice(username);

      // Set authentication cookies
      Cookies.set("session_id", sessionId, {
        expires: 7, // 7-day cookie
        path: "/", // Available site-wide
      });
      Cookies.set("trusted_device", "true", {
        expires: 7,
        path: "/",
      });
      Cookies.set("isAuthenticated", "true", {
        expires: 7,
        path: "/",
      });

      // Ensure username cookie is set
      if (!Cookies.get("username")) {
        Cookies.set("username", username, {
          expires: 7,
          path: "/",
        });
      }

      // Clear OTP timer if active
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      // Prepare user data object
      const userData = {
        ...verifiedUser, // Spread verified user properties
        username, // Add username
        mobileNo: phoneNumber, // Add phone number
      };

      // Store in sessionStorage for client-side access
      sessionStorage.setItem("userInfo", JSON.stringify(userData));
      sessionStorage.setItem("tab_authorized", "true");
      sessionStorage.setItem("trusted_device_login", "true");

      // Trigger success with delay for better UX
      setTimeout(() => {
        if (onOtpSuccess) {
          // Call parent success callback with detailed data
          onOtpSuccess({
            user: userData,
            sessionId,
            deviceTrusted: true,
            skippedOtp: true,
          });
        } else {
          // Default navigation if no callback provided
          navigate("/HR-DAS-001", { replace: true });
        }
      }, 1000); // 1-second delay for smooth transition

      return true; // Success
    } catch (err) {
      // Fallback to OTP verification
      setSuccess(""); // Clear success message
      setError("Device not trusted. Please enter OTP."); // Show error

      // Reset states
      setIsSkippingOtp(false);
      setIsCheckingTrustedDevice(false);

      // Start OTP timer for manual verification
      startOtpTimer();

      // Focus first OTP input
      setTimeout(() => focusInput(0), 100);

      return false; // Failure
    }
  };
  const IDLE_TIMEOUT = 4 * 60 * 1000;
  const idleTimerRef = useRef(null);
  async function sendSessionTimeout(reason) {
    const oldSessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken")
    try {
      // Prepare request payload
      const requestBodyPayload = {
        token: "HRFGVJISOVp1fncC", // API authentication token
        reason: reason, // Human-readable logout reason
        P_id: oldSessionId, // Session ID to invalidate
        idletimeout: 1, // 1 = auto, 0 = manual
        logout_type: "auto", // Logout type
      };

      // Encrypt payload
      const encryptedRequestData =
        await encryptPayloadForGo(requestBodyPayload);

      // Setup abort controller with 5s timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      // Send request
      const response = await fetch(`${HostName}/SessionTimeout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedRequestData }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      window.location.reload();
      if (!response.ok) {
        throw new Error(`Logout request failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      if (error.name === "AbortError") {
        console.error("Logout request timed out");
      } else {
        console.error("Logout request error:", error);
      }
      throw error;
    }
  }
  const resetIdleTimer = () => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }

    idleTimerRef.current = setTimeout(() => {

      sendSessionTimeout("Session timeout expired due to 3 minutes of inactivity in OTP page");

    }, IDLE_TIMEOUT);
  };

  useEffect(() => {
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    const handleUserActivity = () => {
      resetIdleTimer();
    };

    // Attach listeners
    events.forEach((event) =>
      window.addEventListener(event, handleUserActivity)
    );

    // Start timer initially
    resetIdleTimer();

    return () => {
      // Cleanup listeners
      events.forEach((event) =>
        window.removeEventListener(event, handleUserActivity)
      );

      // Cleanup timer
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onUnload = () => {
      sendSessionTimeout("Tab Closed in send otp page");
    };

    window.addEventListener("unload", onUnload);

    return () => {
      window.removeEventListener("unload", onUnload);
    };
  }, []);

  /**
   * @constant {string} otp
   * @description Concatenated OTP string from individual digits
   * @computed From otpValues array
   * @example "123456"
   */
  const otp = otpValues.join("");

  /**
   * @function focusInput
   * @description Focuses on specific OTP input field by index
   *
   * @param {number} index - Index of input to focus (0-5)
   *
   * @validation
   * - Index must be between 0 and 5 inclusive
   * - Input ref must exist at index
   * - Input element must have current property
   */
  const focusInput = (index) => {
    // Validate index bounds and ref existence
    if (index >= 0 && index < 6 && inputRefs.current[index]?.current) {
      inputRefs.current[index].current.focus();
    }
  };

  /**
   * @function startOtpTimer
   * @description Starts 45-second countdown timer for OTP expiration
   *
   * @algorithm
   * 1. Reset timer state (45 seconds, not expired)
   * 2. Record current time as OTP sent time
   * 3. Clear existing timer if running
   * 4. Start new interval that decrements every second
   * 5. Handle expiration (set flag, clear interval)
   * 6. Auto-refresh page if resend attempts exhausted
   *
   * @side-effects
   * - Sets timeLeft state
   * - Sets isOtpExpired state
   * - Sets otpSentTime state
   * - Creates interval in timerRef
   * - May trigger page refresh
   */
  const startOtpTimer = () => {
    // Step 1: Reset timer state
    setTimeLeft(45);
    setIsOtpExpired(false);
    setOtpSentTime(Date.now());

    // Step 2: Clear existing timer if running
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Step 3: Start new countdown interval (1000ms = 1 second)
    timerRef.current = setInterval(() => {
      // Update function receives previous time value
      setTimeLeft((prevTime) => {
        // Check if time has expired (≤ 1 second left)
        if (prevTime <= 1) {
          // Step 4: Handle expiration
          setIsOtpExpired(true); // Set expired flag
          clearInterval(timerRef.current); // Stop timer

          // Step 5: Auto-refresh if no resend attempts left
          if (resendAttempts <= 0) {
            setTimeout(() => window.location.reload(), 2000); // 2-second delay
          }
          return 0; // Timer at zero
        }
        // Decrement timer by 1 second
        return prevTime - 1;
      });
    }, 1000);
  };

  // ========================================================================
  // EFFECT HOOKS
  // ========================================================================

  /**
   * @effect Component Initialization
   * @description Initializes component on mount and checks trusted device status
   *
   * @dependencies [sessionId, verifiedUser]
   * @trigger Component mount, sessionId change, verifiedUser change
   *
   * @algorithm
   * 1. Delay initialization for DOM stability (300ms)
   * 2. Retrieve username from storage
   * 3. Check if device is trusted
   * 4. If trusted: skip OTP verification
   * 5. If not trusted: start OTP timer and focus first input
   * 6. Set initialization flags
   * 7. Cleanup on unmount
   *
   * @cleanup
   * - Clears initialization timeout
   * - Clears OTP timer interval
   */
  useEffect(() => {
    /**
     * @function initializeComponent
     * @async
     * @description Async initialization logic wrapped for cleanup
     */
    const initializeComponent = async () => {
      // Get username from storage
      const username = getUsername();

      // Check if we have required data
      if (username && sessionId) {
        // Step 1: Check if current device is trusted
        const isTrusted = checkTrustedDevice(username);
        setIsCurrentDeviceTrusted(isTrusted);

        // Step 2: Handle based on trust status
        if (isTrusted) {
          // Trusted device - skip OTP verification
          await skipOtpForTrustedDevice();
        } else {
          // Not trusted - start normal OTP flow
          startOtpTimer();
          setTimeout(() => focusInput(0), 200); // Focus after brief delay
        }
      } else {
        // Missing data - start normal OTP flow anyway
        startOtpTimer();
        setTimeout(() => focusInput(0), 200);
      }

      // Step 3: Set initialization flags
      setIsInitialized(true);
      setIsCheckingTrustedDevice(false);
    };

    // Delay initialization for DOM stability
    const timer = setTimeout(initializeComponent, 300);

    // Cleanup function
    return () => {
      clearTimeout(timer); // Clear initialization timeout
      if (timerRef.current) clearInterval(timerRef.current); // Clear OTP timer
    };
  }, [sessionId, verifiedUser]); // Re-run if sessionId or verifiedUser changes

  /**
   * @effect Auto-Submit OTP
   * @description Automatically submits OTP when all 6 digits are entered
   *
   * @dependencies [otp, isInitialized]
   * @trigger OTP value changes, initialization complete
   *
   * @conditions All must be true:
   * 1. OTP length is exactly 6 digits
   * 2. Not currently verifying (isVerifying = false)
   * 3. OTP not expired (isOtpExpired = false)
   * 4. Device not trusted (isCurrentDeviceTrusted = false)
   * 5. Component initialized (isInitialized = true)
   * 6. Not already verified (isVerified = false)
   */
  useEffect(() => {
    if (
      otp.length === 6 &&
      !isVerifying &&
      !isOtpExpired &&
      !isCurrentDeviceTrusted &&
      isInitialized &&
      !isVerified
    ) {
      handleOtpSubmit();
    }
  }, [otp, isInitialized]);

  // ========================================================================
  // EVENT HANDLERS
  // ========================================================================

  /**
   * @function handleOtpChange
   * @description Handles changes to individual OTP digit inputs
   *
   * @param {number} index - Index of changed digit (0-5)
   * @param {string} value - New digit value (single character or empty)
   *
   * @algorithm
   * 1. Prevent changes if already verified
   * 2. Create copy of current OTP values
   * 3. Update specific index with new value
   * 4. Update state with new array
   * 5. Clear any error/success messages
   * 6. Auto-focus next input if value entered and not last digit
   *
   * @side-effects
   * - Updates otpValues state
   * - Clears error state
   * - Clears success state
   * - May trigger focus change
   */
  const handleOtpChange = (index, value) => {
    // Prevent changes if OTP already verified
    if (isVerified) return;

    // Step 1: Create shallow copy of current OTP values
    const newOtpValues = [...otpValues];

    // Step 2: Update specific index
    newOtpValues[index] = value;

    // Step 3: Update state
    setOtpValues(newOtpValues);

    // Step 4: Clear messages
    if (error) setError("");
    if (success) setSuccess("");

    // Step 5: Auto-focus next input if value entered and not at last digit
    if (value && index < 5) {
      setTimeout(() => focusInput(index + 1), 10); // Small delay for smooth UX
    }
  };

  /**
   * @function handleKeyDown
   * @description Handles keyboard events for OTP input navigation and control
   *
   * @param {KeyboardEvent} e - Keyboard event object
   * @param {number} index - Index of focused input field
   *
   * @key-handling
   * - Backspace: Clear current/previous field, move focus left
   * - Delete: Clear current field only
   * - ArrowLeft: Move focus left
   * - ArrowRight: Move focus right
   * - Home: Jump to first field
   * - End: Jump to last field
   * - Enter: Submit OTP if complete
   * - Digits (0-9): Input digit with validation
   * - Tab/Shift: Allow default navigation
   * - Others: Prevent default to restrict input
   */
  const handleKeyDown = (e, index) => {
    // Prevent keyboard events if already verified
    if (isVerified) {
      e.preventDefault();
      return;
    }

    // Handle different keys with switch statement
    switch (e.key) {
      case "Backspace":
        e.preventDefault(); // Prevent browser back navigation
        const newValues = [...otpValues]; // Copy current values

        if (otpValues[index]) {
          // If current field has value, clear it
          newValues[index] = "";
          setOtpValues(newValues);
        } else if (index > 0) {
          // If current field empty, clear previous field and move focus
          newValues[index - 1] = "";
          setOtpValues(newValues);
          focusInput(index - 1); // Move focus left
        }
        break;

      case "Delete":
        e.preventDefault();
        const deleteValues = [...otpValues];
        deleteValues[index] = ""; // Clear current field only
        setOtpValues(deleteValues);
        break;

      case "ArrowLeft":
        e.preventDefault();
        focusInput(Math.max(0, index - 1)); // Move left, minimum index 0
        break;

      case "ArrowRight":
        e.preventDefault();
        focusInput(Math.min(5, index + 1)); // Move right, maximum index 5
        break;

      case "Home":
        e.preventDefault();
        focusInput(0); // Jump to first field
        break;

      case "End":
        e.preventDefault();
        focusInput(5); // Jump to last field
        break;

      case "Enter":
        // Submit OTP if complete and not already verified
        if (otp.length === 6 && !isVerified) {
          handleOtpSubmit();
        }
        break;

      // Digit keys (0-9)
      case "0":
      case "1":
      case "2":
      case "3":
      case "4":
      case "5":
      case "6":
      case "7":
      case "8":
      case "9":
        e.preventDefault(); // Prevent default to control input
        handleOtpChange(index, e.key); // Handle digit input
        break;

      default:
        // Allow Tab and Shift for navigation, prevent other keys
        if (!/^\d$/.test(e.key) && !["Tab", "Shift"].includes(e.key)) {
          e.preventDefault(); // Restrict non-digit input
        }
        break;
    }
  };

  /**
   * @function handlePaste
   * @description Handles paste events for bulk OTP input
   *
   * @param {ClipboardEvent} e - Paste event object
   * @param {number} index - Index where paste occurred
   *
   * @algorithm
   * 1. Prevent default paste behavior
   * 2. Extract and sanitize clipboard data (digits only)
   * 3. Calculate available slots from paste position
   * 4. Extract digits that fit in available slots
   * 5. Update OTP values array with pasted digits
   * 6. Focus next available field after paste
   */
  const handlePaste = (e, index) => {
    // Prevent paste if already verified
    if (isVerified) {
      e.preventDefault();
      return;
    }

    e.preventDefault(); // Prevent default paste behavior

    // Extract and sanitize clipboard data (remove non-digits)
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "");

    // If there's data to paste
    if (pastedData.length > 0) {
      const newOtpValues = [...otpValues]; // Copy current values

      // Calculate how many slots are available from paste position
      const availableSlots = 6 - index;

      // Take only as many digits as will fit
      const digitsToPaste = pastedData.slice(0, availableSlots);

      // Fill OTP fields with pasted digits
      for (let i = 0; i < digitsToPaste.length; i++) {
        // Ensure we don't exceed array bounds
        if (index + i < 6) {
          newOtpValues[index + i] = digitsToPaste[i];
        }
      }

      // Update state with new values
      setOtpValues(newOtpValues);

      // Calculate next field to focus (either after pasted digits or last field)
      const nextFocusIndex = Math.min(index + digitsToPaste.length, 5);

      // Focus next field after brief delay
      setTimeout(() => focusInput(nextFocusIndex), 10);
    }
  };

  /**
   * @function clearOtpInputs
   * @description Clears all OTP input fields and focuses first field
   *
   * @conditions Only clears if not already verified
   */
  const clearOtpInputs = () => {
    if (!isVerified) {
      // Reset all fields to empty strings
      setOtpValues(["", "", "", "", "", ""]);
      // Focus first field after brief delay
      setTimeout(() => focusInput(0), 100);
    }
  };

  /**
   * @function handleOtpSubmit
   * @async
   * @description Main OTP verification submission handler
   *
   * @algorithm
   * 1. Validation checks (OTP length, expiry, session)
   * 2. Multi-tab session conflict resolution
   * 3. Payload encryption using Web Crypto API
   * 4. API request to verify OTP
   * 5. Response decryption and validation
   * 6. Success/failure handling with state updates
   * 7. Callback execution for parent components
   *
   * @security-steps
   * - Validates Web Crypto API support
   * - Encrypts payload before transmission
   * - Decrypts server response
   * - Validates session integrity
   * - Manages multi-tab conflicts
   *
   * @error-categories
   * 1. Validation errors (OTP length, session)
   * 2. Network errors (fetch failures)
   * 3. API errors (invalid OTP, server errors)
   * 4. Security errors (encryption/decryption failures)
   * 5. Session errors (conflicts, expiration)
   */
  const handleOtpSubmit = async () => {
    // ============ STEP 1: PRE-VALIDATION ============

    // Prevent submission if already verified
    if (isVerified) return;

    // Prevent submission for trusted devices or uninitialized state
    if (isCurrentDeviceTrusted || !isInitialized) return;

    // Validate OTP length
    if (otp.length !== 6) {
      setError("Please enter all 6 digits");
      return;
    }

    // Check OTP expiration
    if (isOtpExpired) {
      setError("OTP has expired. Please request a new one.");
      return;
    }

    // Validate session ID exists
    if (!sessionId) {
      setError("Session expired. Please try again.");
      return;
    }

    // ============ STEP 2: SETUP ============

    // Set verification in progress state
    setIsVerifying(true);
    setError(""); // Clear any previous errors

    try {
      // ============ STEP 3: DATA PREPARATION ============

      const username = getUsername();

      // Validate username exists
      if (!username) {
        throw new Error("Username not found. Please login again.");
      }

      // Validate session ID (redundant check for safety)
      if (!sessionId) {
        throw new Error("Session ID not found. Please login again.");
      }

      // ============ STEP 4: MULTI-TAB SESSION CHECK ============

      // Check for other active sessions in different tabs
      const userTabs = JSON.parse(
        localStorage.getItem(`user_tabs_${username}`) || "[]",
      );

      // Filter to only active tabs
      const activeUserTabs = userTabs.filter((tabId) => {
        const tabData = localStorage.getItem(`tab_${tabId}`);
        return tabData ? JSON.parse(tabData).active : false;
      });

      // Handle multiple active sessions (potential conflict)
      if (activeUserTabs.length > 0 && activeUserTabs[0] !== tabId) {
        // Ask user for confirmation to continue (will logout other tabs)
        const confirmContinue = window.confirm(
          "Another tab is already logged in with this account. " +
          "Continuing here will log out other tabs. Continue?",
        );

        // If user cancels, abort verification
        if (!confirmContinue) {
          setIsVerifying(false);
          return;
        }

        // Broadcast logout command to other tabs via localStorage
        localStorage.setItem(
          "logout_other_tabs",
          JSON.stringify({
            timestamp: Date.now(),
            keepTabId: tabId, // Keep current tab active
            username: username,
            action: "replace_session",
          }),
        );
      }

      // ============ STEP 5: API REQUEST PREPARATION ============

      // Get authentication headers (includes encrypted token)
      const headers = await getAuthHeaders();

      // Construct request body with all required fields
      const requestBody = {
        token: API_TOKEN, // Static API token
        username: username, // User identifier
        mobileno: parseInt(phoneNumber?.replace(/\D/g, "") || "0"), // Clean phone number
        P_id: sessionId, // Session identifier
        otp: parseInt(otp), // OTP as integer
        otpsendon: new Date(otpSentTime).toISOString(), // When OTP was sent
        otpverifiedon: new Date().toISOString(), // Current timestamp
        status: 1, // Verification status (1 = verify)
        updatedon: new Date().toISOString(), // Last update timestamp
      };

      // ============ STEP 6: SECURITY VALIDATION ============

      // Verify Web Crypto API is supported (required for encryption)
      if (!isWebCryptoSupported()) {
        throw new Error(
          "Browser security features not supported. Please update your browser.",
        );
      }

      // Encrypt payload for secure transmission
      const encryptedPayload = await encryptPayloadForGo(requestBody);

      // ============ STEP 7: API REQUEST ============

      // Send verification request to backend
      const response = await fetch(`${HostName}/Loginotpupdate`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ Data: encryptedPayload }), // Wrap encrypted data
      });

      // Handle HTTP errors (non-2xx responses)
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Verification failed. Please try again.`);
      }

      // ============ STEP 8: RESPONSE PROCESSING ============

      // Parse JSON response
      const responseData = await response.json();

      // Validate response contains encrypted data
      if (!responseData.Data) {
        throw new Error("No response data received from server");
      }

      // Decrypt the response data
      const decryptedData = await decryptData(responseData.Data);

      // Parse decrypted data (could be string or already object)
      let result =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;

      // ============ STEP 9: SUCCESS DETERMINATION ============

      // Check multiple possible success indicators from backend
      const isSuccess =
        result.success === true || // Boolean true
        result.success === "true" || // String "true"
        result.Status === 200 || // HTTP 200 status
        result.validcheck === "1" || // String "1"
        result.validcheck === 1; // Number 1

      // ============ STEP 10: SUCCESS HANDLING ============

      if (isSuccess) {
        // Extract session ID from response or use existing
        const finalSessionId = result.session_id || result.P_id || sessionId;

        // Update UI state for success
        setSuccess("OTP verified successfully!");
        setResendAttempts(3); // Reset resend attempts
        setIsVerified(true); // Mark as verified
        setShowSuccess(true); // Show success UI

        // Set authentication cookies
        Cookies.set("session_id", finalSessionId, { expires: 7 });

        // Set username cookie if not already set
        if (!Cookies.get("username")) {
          Cookies.set("username", username, { expires: 7 });
        }

        // Add device to trusted devices if user requested
        if (trustThisDevice && !isCurrentDeviceTrusted) {
          addTrustedDevice(username);
          setSuccess("OTP verified successfully! Device trusted for 30 days.");
        }

        // Clear OTP countdown timer
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }

        // Prepare user data object
        const userData = {
          ...verifiedUser, // Spread verified user properties
          username: username, // Add username
          mobileNo: phoneNumber, // Add phone number
        };

        // ============ STEP 11: SUCCESS CALLBACK ============

        // Delay success callback for better UX (shows success state)
        setTimeout(() => {
          if (onOtpSuccess) {
            // Call parent success callback with detailed data
            onOtpSuccess({
              user: userData, // User information
              sessionId: finalSessionId, // Session identifier
              apiResponse: result, // Full API response
              deviceTrusted: trustThisDevice || isCurrentDeviceTrusted, // Trust status
              skippedOtp: false, // OTP was entered (not skipped)
              tabId: tabId, // Current tab ID
            });
          }
        }, 1500); // 1.5 second delay
      } else {
        // ============ STEP 12: FAILURE HANDLING ============

        // Extract error message or use default
        const errorMessage = result.message || "Invalid OTP. Please try again.";

        // Update UI state for failure
        setError(errorMessage);
        clearOtpInputs(); // Clear OTP fields for retry

        // Call parent failure callback if provided
        if (onOtpFailure) {
          onOtpFailure();
        }
      }
    } catch (error) {
      // ============ STEP 13: ERROR HANDLING ============

      // Categorize and handle different error types
      if (
        error.message.includes("Decryption failed") ||
        error.message.includes("session") ||
        error.message.includes("encryption") ||
        error.message.includes("decryption")
      ) {
        // Security/session related errors
        setError("Session conflict detected. Please try again.");
      } else if (
        error.message.includes("Network") ||
        error.message.includes("fetch")
      ) {
        // Network connectivity errors
        setError("Network error. Please check your connection and try again.");
      } else {
        // Generic/other errors
        setError(error.message || "OTP verification failed. Please try again.");

        // Call parent failure callback for generic errors
        if (onOtpFailure) {
          onOtpFailure();
        }
      }

      // Clear OTP inputs on any error
      clearOtpInputs();
    } finally {
      // ============ STEP 14: CLEANUP ============

      // Always reset verification state (success or failure)
      setIsVerifying(false);
    }
  };

  /**
   * @function handleResendOtp
   * @async
   * @description Handles OTP resend requests with attempt limiting
   *
   * @algorithm
   * 1. Validate remaining resend attempts
   * 2. Clear current OTP and messages
   * 3. Call parent resend function
   * 4. Decrement attempt counter
   * 5. Restart OTP timer
   * 6. Show success feedback
   *
   * @error-handling
   * - Validates session before resend
   * - Checks attempt limits
   * - Shows appropriate error messages
   */
  const handleResendOtp = async () => {
    // Prevent resend if already verified
    if (isVerified) return;

    // Check resend attempt limits
    if (resendAttempts <= 0) {
      setError("Maximum resend attempts reached. Please refresh the page.");
      return;
    }

    try {
      // Reset UI state
      setError("");
      clearOtpInputs();
      setSuccess("");

      // Validate session exists
      if (!sessionId) {
        throw new Error("Session ID not available. Please login again.");
      }

      // Call parent resend function (makes API call)
      await onResendOtp();

      // Update attempt counter
      const newAttempts = resendAttempts - 1;
      setResendAttempts(newAttempts);

      // Check if attempts exhausted after decrement
      if (newAttempts <= 0) {
        setError("This was your last resend attempt.");
        return;
      }

      // Restart OTP timer with fresh 45 seconds
      startOtpTimer();

      // Show success feedback
      setSuccess("New verification code sent!");
      setTimeout(() => setSuccess(""), 3000); // Auto-clear after 3 seconds
    } catch (error) {
      // Handle resend errors
      setError(error.message || "Failed to resend OTP. Please try again.");
    }
  };

  /**
   * @function formatTime
   * @description Formats seconds into MM:SS display format for timer
   *
   * @param {number} seconds - Time in seconds
   * @returns {string} Formatted time string (e.g., "01:23")
   *
   * @example
   * formatTime(65) // returns "1:05"
   * formatTime(5)  // returns "0:05"
   */
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60); // Calculate minutes
    const secs = seconds % 60; // Calculate remaining seconds
    return `${mins}:${secs.toString().padStart(2, "0")}`; // Format with leading zero
  };

  /**
   * @constant {boolean} isOTPComplete
   * @description Computed property checking if all OTP digits are filled
   * @returns {boolean} True if all 6 OTP fields have non-empty values
   */
  const isOTPComplete = otpValues.every((digit) => digit !== "");

  // ========================================================================
  // RENDER LOGIC
  // ========================================================================

  /**
   * @render
   * @description Main render method returning JSX structure
   *
   * @ui-structure
   * 1. Progress Indicator (top)
   * 2. Header with title and phone number
   * 3. OTP Input Area (dynamic based on verification state)
   * 4. Timer Display (when OTP active)
   * 5. Trust Device Option (for non-trusted devices)
   * 6. Action Buttons (Resend, etc.)
   *
   * @conditional-rendering
   * - Verified vs Not Verified states
   * - Timer shows only when OTP active
   * - Trust option only for non-trusted devices
   * - Resend button only when not verified
   */
  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* =========================================== */}
      {/* PROGRESS INDICATOR */}
      {/* =========================================== */}

      {/* Small circular indicator showing verification status */}
      <Box sx={{ mb: 2, textAlign: "center" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
            mb: 1,
          }}
        >
          <Box
            sx={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              backgroundColor: isVerified ? "#4caf50" : "#1a237e", // Green when verified
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {isVerified ? (
              <Check sx={{ color: "white", fontSize: 14 }} />
            ) : (
              <CheckCircle sx={{ color: "white", fontSize: 14 }} />
            )}
          </Box>
        </Box>
      </Box>

      {/* =========================================== */}
      {/* HEADER SECTION */}
      {/* =========================================== */}

      <Box sx={{ textAlign: "center", mb: 2 }}>
        {/* Main title */}
        <Typography
          sx={{
            fontSize: "22px",
            fontWeight: 700,
            color: "#1a237e", // Dark blue color
            mb: 0.5,
          }}
        >
          {isVerified ? "OTP Verified" : "Verify OTP"}
        </Typography>

        {/* Subtitle */}
        <Typography
          sx={{
            fontSize: "13px",
            color: "#616161", // Gray color
            mb: 1,
          }}
        >
          {isVerified ? "Code verified successfully" : "Code sent to"}
        </Typography>

        {/* Phone number display (masked) or verified status */}
        {!isVerified ? (
          // Masked phone number chip (shows only last 4 digits)
          <Chip
            label={`••••••${phoneNumber?.slice(-4) || "••••"}`}
            size="small"
            sx={{
              backgroundColor: "#1a237e",
              color: "white",
              fontWeight: 600,
              fontSize: "11px",
              height: 24,
            }}
          />
        ) : (
          // Verified status chip
          <Chip
            label="Verified ✓"
            size="small"
            sx={{
              backgroundColor: "#4caf50", // Green color
              color: "white",
              fontWeight: 600,
              fontSize: "11px",
              height: 24,
            }}
          />
        )}
      </Box>

      {/* =========================================== */}
      {/* MAIN FORM AREA */}
      {/* =========================================== */}

      <Box sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {/* Form wrapper for OTP submission */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // Prevent default form submission
            if (!isVerified) {
              handleOtpSubmit(); // Manual submit handler
            }
          }}
          style={{ flex: 1, display: "flex", flexDirection: "column" }}
        >
          <Box
            sx={{ display: "flex", flexDirection: "column", gap: 1.5, flex: 1 }}
          >
            {/* =========================================== */}
            {/* OTP INPUT AREA */}
            {/* =========================================== */}

            {!isVerified ? (
              // OTP INPUT FIELDS (pre-verification)
              <Box>
                <Box
                  sx={{
                    display: "flex",
                    gap: 1.5,
                    justifyContent: "center",
                    mb: 1,
                  }}
                >
                  {/* Render 6 OTP input fields */}
                  {otpValues.map((digit, index) => (
                    <OtpInput
                      key={index} // React key for list rendering
                      ref={inputRefs.current[index]} // Ref to input element
                      value={digit} // Current digit value
                      onChange={handleOtpChange} // Change handler
                      onKeyDown={handleKeyDown} // Keyboard handler
                      onPaste={handlePaste} // Paste handler
                      disabled={isVerifying || isOtpExpired || isVerified} // Disabled states
                      index={index} // Position in OTP sequence
                    />
                  ))}
                </Box>
              </Box>
            ) : (
              // VERIFIED OTP DISPLAY (post-verification)
              <Box sx={{ textAlign: "center", py: 2 }}>
                {/* Display OTP in green boxes after verification */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 1.5,
                    mb: 2,
                  }}
                >
                  {otpValues.map((digit, index) => (
                    <Box
                      key={index}
                      sx={{
                        width: 50,
                        height: 50,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#e8f5e9", // Light green background
                        borderRadius: "8px",
                        border: "2px solid #4caf50", // Green border
                        fontSize: "1.5rem",
                        fontWeight: "500",
                        color: "#1b5e20", // Dark green text
                      }}
                    >
                      {digit} {/* Display digit */}
                    </Box>
                  ))}
                </Box>

                {/* Success message with icon */}
                <Typography
                  variant="h6"
                  sx={{
                    color: "#4caf50", // Green color
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                  }}
                >
                  <CheckCircle sx={{ fontSize: 24 }} />
                  Verified Successfully
                </Typography>

                {/* Redirect message */}
                <Typography
                  variant="caption"
                  sx={{
                    color: "#616161", // Gray color
                    display: "block",
                    mt: 1,
                  }}
                >
                  Redirecting to dashboard...
                </Typography>
              </Box>
            )}

            {/* =========================================== */}
            {/* TIMER DISPLAY */}
            {/* =========================================== */}

            {/* Show timer only when OTP is active and not expired */}
            {!isVerified && !isOtpExpired && (
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                mt={2}
                mb={1.5}
              >
                {/* Timer icon with color change when time is low */}
                <Timer
                  sx={{
                    mr: 1,
                    color: timeLeft <= 10 ? "#f44336" : "#1976d2", // Red when ≤10s
                    fontSize: 20,
                    animation: timeLeft <= 10 ? "pulse 1s infinite" : "none", // Pulse animation
                  }}
                />

                {/* Timer text */}
                <Typography
                  variant="body1"
                  color={timeLeft <= 10 ? "error" : "primary"} // Error color when low
                  fontWeight="600"
                  sx={{ fontSize: "1rem" }}
                >
                  {formatTime(timeLeft)} {/* Formatted time display */}
                </Typography>
              </Box>
            )}

            {/* =========================================== */}
            {/* TRUST DEVICE OPTION */}
            {/* =========================================== */}

            {/* Show trust option only for non-trusted devices */}
            {!isCurrentDeviceTrusted && !isVerified && (
              <>
                {/* Visual divider */}
                <Divider sx={{ my: 1 }} />

                {/* Checkbox for trusting device */}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={trustThisDevice}
                        onChange={(e) => setTrustThisDevice(e.target.checked)}
                        color="primary"
                        size="small"
                      />
                    }
                    label={
                      <Typography variant="caption" color="text.secondary">
                        Trust this device for 30 days
                      </Typography>
                    }
                    sx={{ m: 0 }}
                  />
                </Box>

                {/* Helper text explaining the option */}
                <Typography
                  variant="caption"
                  color="text.secondary"
                  textAlign="center"
                  display="block"
                  sx={{ mt: 1 }}
                >
                  Skip OTP verification on this device
                </Typography>
              </>
            )}

            {/* =========================================== */}
            {/* ACTION BUTTONS */}
            {/* =========================================== */}

            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1,
                width: "60%",
                justifyContent: "center",
                marginLeft: "100px", // Right alignment
              }}
            >
              {/* RESEND BUTTON - Only show when not verified */}
              {!isVerified && (
                <Button
                  variant="outlined" // Outlined style
                  fullWidth // Full container width
                  onClick={handleResendOtp} // Click handler
                  // Disabled states:
                  // 1. During OTP resend loading
                  // 2. During OTP verification
                  // 3. When OTP not expired and timer running
                  // 4. When no resend attempts left
                  // 5. When already verified
                  disabled={
                    otpLoading ||
                    isVerifying ||
                    (!isOtpExpired && timeLeft > 0) ||
                    resendAttempts <= 0 ||
                    isVerified
                  }
                  // Dynamic icon: loading spinner or refresh icon
                  startIcon={
                    otpLoading ? <CircularProgress size={16} /> : <Refresh />
                  }
                  size="medium" // Medium button size
                  // Custom styling
                  sx={{
                    py: 0.75, // Vertical padding
                    textTransform: "none", // No uppercase transformation
                    fontWeight: 600, // Bold text
                    borderRadius: "8px", // Rounded corners
                    borderColor: "#1a237e", // Dark blue border
                    color: "#1a237e", // Dark blue text
                    fontSize: "13px", // Small font size

                    // Hover state
                    "&:hover": {
                      backgroundColor: "#f5f5f5", // Light gray background
                      borderColor: "#1a237e", // Same border color
                    },

                    // Disabled state
                    "&.Mui-disabled": {
                      borderColor: "#e0e0e0", // Light gray border
                      color: "#9e9e9e", // Light gray text
                    },
                  }}
                >
                  {/* Dynamic button text based on state */}
                  {otpLoading
                    ? "Sending..." // During API call
                    : resendAttempts <= 0
                      ? "No attempts left" // No attempts remaining
                      : !isOtpExpired && timeLeft > 0
                        ? `Resend in ${timeLeft}s` // Timer running
                        : `Resend Code (${resendAttempts} left)`}{" "}
                  {/* Ready to resend */}
                </Button>
              )}
            </Box>
          </Box>
        </form>
      </Box>
    </Box>
  );
};

// ============================================================================
// EXPORT
// ============================================================================

/**
 * @exports OtpVerification
 * @default
 * @description Default export of the OTP verification component
 */
export default OtpVerification;
