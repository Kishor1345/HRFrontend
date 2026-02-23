/**
 * @fileoverview Task API Utilities Module
 * @description
 * This module provides secure, encrypted API utilities for fetching task summaries, detailed task information,
 * and PDF documents in a task approval workflow. It handles authentication via cookies, encryption/decryption
 * of payloads and responses, error handling with user-friendly messages, and special logic for PDF responses
 * which may arrive as raw bytes, Base64, or JSON-wrapped data. Designed for integration with React components
 * managing employee task data.
 *
 * @author Rakshana
 * @version 2.1
 * @date 11-12-2025
 */

import Cookies from "js-cookie"; 
import { HostName } from "src/assets/host/Host"; 
import { decryptData as cryptoDecryptData, encryptPayloadForGo as cryptoEncryptPayloadForGo } from "src/components/Encryption/EncryptionKey";

/**
 * Placeholder utility to convert a Base64-encoded string to a Blob object.
 * This function is intended for PDF handling but requires implementation for full functionality.
 * 
 * @param {string} base64 - The Base64-encoded string to convert.
 * @param {string} [mimeType=''] - Optional MIME type for the Blob (defaults to empty string).
 * @returns {Blob} A new Blob object representing the decoded data.
 */
const base64ToBlob = (base64, mimeType = '') => { /* Placeholder for Base64 to Blob logic */ return new Blob(); }; 

/**
 * API endpoint for fetching task summaries.
 * @constant
 * @type {string}
 */
const TASK_SUMMARY_ENDPOINT = '/TaskSummary';

/**
 * API endpoint for fetching detailed task information.
 * @constant
 * @type {string}
 */
const TASK_DETAIL_ENDPOINT = '/OfficeOrder_Tasksummary';

/**
 * API endpoint for generating and fetching PDF documents.
 * @constant
 * @type {string}
 */
const PDF_ENDPOINT = '/OfficeOrder_Historypdf';

/**
 * Mapping of task status strings to API integer IDs.
 * Used to translate user-friendly status filters into backend-expected values.
 * 
 * @constant
 * @type {Object.<string, number|null>}
 * @property {number} Completed - ID for completed tasks (3)
 * @property {number} On Going - ID for ongoing tasks (4)
 * @property {number} Saved as Draft - ID for draft tasks (6)
 * @property {number} Deleted - ID for deleted tasks (1)
 * @property {number} Pending - ID for pending tasks (5)
 * @property {null} all - No filter applied
 */
export const STATUS_TO_API_ID = {
  'Completed': 3, 'On Going': 4, 'Saved as Draft': 6, 'Deleted': 1, 'Pending': 5, 'all': null
};

/**
 * Mapping of task priority strings to API integer IDs.
 * Used to translate user-friendly priority filters into backend-expected values.
 * 
 * @constant
 * @type {Object.<string, number|null>}
 * @property {number} normal - ID for normal priority (17)
 * @property {number} high - ID for high priority (18)
 * @property {number} critical - ID for critical priority (19)
 * @property {null} all - No filter applied
 */
export const PRIORITY_TO_API_ID = {
    'normal': 17, 'high': 18, 'critical': 19, 'all': null
};

/**
 * Static token used in API payloads for additional security validation.
 * This should be kept secret and synchronized with the backend.
 * 
 * @constant
 * @type {string}
 */
const API_STATIC_TOKEN = "HRFGVJISOVp1fncC";

/**
 * Retrieves authentication headers for API requests.
 * Checks for the presence of the HRToken cookie and constructs Bearer token headers.
 * Throws a user-friendly error if the token is missing, indicating session expiration.
 * 
 * @returns {Object} HTTP headers object with Content-Type and Authorization.
 * @throws {Error} If no authentication token is found in cookies.
 */
export const getAuthHeaders = () => {
  const token = Cookies.get("HRToken");
  if (!token) {
    const error = new Error("No authentication token found");
    error.userMessage = "Your session has expired. Please log in again.";
    throw error;
  }
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}`, };
};

/**
 * Retrieves the current session ID from browser cookies.
 * 
 * @returns {string|null} The session ID string, or null if not found.
 */
export const getSessionId = () => Cookies.get('session_id');

/**
 * Retrieves the current employee ID from browser cookies.
 * 
 * @returns {string|null} The employee ID string, or null if not found.
 */
export const getEmployeeId = () => Cookies.get('EmpId');

/**
 * Generic utility function to execute an encrypted API call to the backend.
 * Handles payload encryption, request sending, response decryption, and parsing.
 * Includes special logic for PDF endpoints to manage raw bytes, Base64, or JSON-wrapped responses.
 * Provides comprehensive error handling with user-friendly messages and console logging for debugging.
 * 
 * @param {string} endpoint - The API endpoint path (e.g., TASK_SUMMARY_ENDPOINT).
 * @param {Object} rawPayload - The unencrypted payload object to send.
 * @returns {Promise<any>} The decrypted and parsed response data (array or object).
 * @throws {Error} If authentication fails, encryption/decryption errors occur, or the response is invalid.
 */
const executeEncryptedApiCall = async (endpoint, rawPayload) => {
    const sessionId = getSessionId();
    const fullPayload = { ...rawPayload, P_id: sessionId, token: API_STATIC_TOKEN };
    const headers = getAuthHeaders();
    
    if (!sessionId) {
         const error = new Error("Missing Session ID");
         error.userMessage = "Session ID not found in cookies. Cannot proceed.";
         throw error;
    }
    if (endpoint === PDF_ENDPOINT) {

        try {
            const encryptedPayload = await cryptoEncryptPayloadForGo(fullPayload);
            const response = await fetch(`${HostName}${endpoint}`, {
                method: 'POST',
                headers, 
                body: JSON.stringify({ Data: encryptedPayload }), 
            });

            if (!response.ok) {
                 const errorText = await response.text().catch(() => "Response body not readable.");
                 throw new Error(`PDF API request failed with status: ${response.status}. Server error preview: ${errorText.substring(0, 100)}`);
            }
            const clonedResponse = response.clone();
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.includes("application/pdf")) {
                return response;
            }
            const responseText = await clonedResponse.text();
            const cleanedText = responseText.replace(/^\uFEFF/, "").trim();
            
            if (!cleanedText) {
                throw new Error("PDF response is empty.");
            }
            if (cleanedText.startsWith('%PDF')) {
                 return response; 
            }
            const looksLikeBase64 = /^[A-Za-z0-9+/=]{50,}/.test(cleanedText) && !cleanedText.startsWith('{') && !cleanedText.startsWith('[');
            
            if (looksLikeBase64) {
                return cleanedText; // Return Base64 string
            }
            
            if (cleanedText.startsWith('{') || cleanedText.startsWith('[')) {
                try {
                    const parsedPdfResponse = JSON.parse(cleanedText);
                    
                    const pdfData = 
                        parsedPdfResponse.pdf_data || parsedPdfResponse.pdf_base64 ||
                        parsedPdfResponse.PDF || parsedPdfResponse.pdf ||
                        parsedPdfResponse.data || parsedPdfResponse.Data ||
                        (typeof parsedPdfResponse === 'string' ? parsedPdfResponse : null);
                    
                    if (pdfData) return pdfData;
                    
                    throw new Error("PDF data not found in expected response fields within JSON.");
                } catch (jsonError) {
                    if (/[A-Za-z0-9+/=]{100,}/.test(cleanedText)) return cleanedText;
                    throw new Error(`PDF response looks like JSON but failed to parse: ${jsonError.message}`);
                }
            }
            
            const base64Match = cleanedText.match(/[A-Za-z0-9+/=]{100,}/);
            if (base64Match) return base64Match[0];
            
            throw new Error(`Unable to extract PDF data. Response preview: ${cleanedText.substring(0, 200)}`);

        } catch (e) {
             const userMessage = e.userMessage || e.message || "PDF generation failed. Check server logs.";
             const wrappedError = new Error(userMessage);
             wrappedError.originalError = e;
             throw wrappedError;
        }
    }
    try {
        const encryptedPayload = await cryptoEncryptPayloadForGo(fullPayload);
        
        const response = await fetch(`${HostName}${endpoint}`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) {
            const errorText = await response.text().catch(() => "Response body not readable.");
            throw new Error(`API request failed with status: ${response.status}. Server error preview: ${errorText.substring(0, 100)}`);
        }

        const clonedResponse = response.clone();
        let encryptedResponse;
        let responseText;

        try {
            encryptedResponse = await response.json(); 
        } catch (e) {
            try {
                responseText = await clonedResponse.text();
            } catch (textError) {
                responseText = "Response body consumed or unreadable. (Clone failed)";
            }
            throw new Error(`Failed to parse server's encrypted wrapper as JSON. Preview: ${responseText.substring(0, 100)}`);
        }
        
        if (!encryptedResponse.Data) {
            throw new Error("Encrypted response data missing from server.");
        }
        let decryptedResponse;
        try {
            decryptedResponse = await cryptoDecryptData(encryptedResponse.Data);
        } catch (decryptError) {
            throw new Error(`Failed to decrypt response: ${decryptError.message}`);
        }
        const decryptedString = typeof decryptedResponse === 'string' 
            ? decryptedResponse 
            : String(decryptedResponse);
            
        const cleanedText = decryptedString.replace(/^\uFEFF/, "").trim();
        if (!cleanedText) {
            throw new Error("Response is empty after decryption.");
        }
        if (typeof decryptedResponse === 'object' && decryptedResponse !== null) {
            if (decryptedResponse.Data && Array.isArray(decryptedResponse.Data.Records)) {
                return decryptedResponse.Data.Records;
            }
            if (Array.isArray(decryptedResponse)) {
                return decryptedResponse;
            }
            if (decryptedResponse.Records && Array.isArray(decryptedResponse.Records)) {
                return decryptedResponse.Records;
            }
            return decryptedResponse;
        }
        try {
            const parsedResponse = JSON.parse(cleanedText);
            
            if (parsedResponse.Data && Array.isArray(parsedResponse.Data.Records)) {
                return parsedResponse.Data.Records;
            }
            if (Array.isArray(parsedResponse)) {
                return parsedResponse;
            }
            if (parsedResponse.Records && Array.isArray(parsedResponse.Records)) {
                return parsedResponse.Records;
            }
            
            return parsedResponse;

        } catch (jsonError) {
            throw new Error(`Failed to parse API response as JSON: ${jsonError.message}`);
        }

    } catch (e) {
        
        const userMessage = e.userMessage || e.message || "Secure communication failed. Please check session and API configuration.";
        const wrappedError = new Error(userMessage);
        wrappedError.originalError = e;
        throw wrappedError;
    }
};

/**
 * Fetches a list of task summaries based on status and priority filters.
 * Uses the employee's ID from cookies to personalize the results.
 * Returns an array of task records, ensuring consistent array format even for single results.
 * 
 * @param {string} statusFilter - The task status filter (e.g., 'Completed', 'all').
 * @param {string} priorityFilter - The task priority filter (e.g., 'normal', 'all').
 * @returns {Promise<Array>} An array of task summary objects.
 * @throws {Error} If the API call fails due to authentication, encryption, or server issues.
 */
export const fetchTaskSummary = async (statusFilter, priorityFilter) => {
    const apiStatusId = STATUS_TO_API_ID[statusFilter];
    const apiPriorityId = PRIORITY_TO_API_ID[priorityFilter];
    const rawRequestBody = { "employee_id": getEmployeeId(), "task_status_id": apiStatusId, "priority": apiPriorityId };
    const records = await executeEncryptedApiCall(TASK_SUMMARY_ENDPOINT, rawRequestBody);
    return Array.isArray(records) ? records : (records.task_id ? [records] : []);
};

/**
 * Fetches detailed information for a specific task within a process.
 * Returns the first result if multiple are returned, assuming single-task focus.
 * 
 * @param {string} process_id - The ID of the process containing the task.
 * @param {string} task_id - The ID of the task to fetch details for.
 * @returns {Promise<Object>} The task detail object.
 * @throws {Error} If the API call fails due to authentication, encryption, or server issues.
 */
export const fetchTaskDetails = async (process_id, task_id) => {
    const rawRequestBody = { "process_id": process_id, "task_id": task_id };
    const result = await executeEncryptedApiCall(TASK_DETAIL_ENDPOINT, rawRequestBody);
    return Array.isArray(result) && result.length > 0 ? result[0] : result;
};


/**
 * Fetches a PDF document for an office order and generates a downloadable Blob URL.
 * Handles various response formats (raw Response, Base64 string, or JSON-wrapped data).
 * Logs request/response details for debugging PDF generation issues.
 * 
 * @param {string} order_no - The office order number/history ID for the PDF.
 * @param {string} templatetype - The type of PDF template to generate.
 * @returns {Promise<string>} A Blob URL that can be used to display or download the PDF.
 * @throws {Error} If PDF data cannot be extracted, blob creation fails, or the API call errors.
 */
export const fetchPDFDocument = async (order_no, templatetype) => {
    const rawRequestBody = { templatetype, officeorderhistorypdf: order_no };
    
    try {
        const responseData = await executeEncryptedApiCall(PDF_ENDPOINT, rawRequestBody);
        
        let pdfBase64 = null;
        let pdfBlob = null;
        
        if (responseData instanceof Response) {
            pdfBlob = await responseData.blob(); 
        } else {
            pdfBase64 = 
                responseData?.pdf_data || responseData?.pdf_base64 ||
                responseData?.PDF || responseData?.pdf ||
                responseData; 

            if (!pdfBase64) {
                throw new Error("No Base64 PDF data found in API response.");
            }
            const cleanedBase64 = (pdfBase64.toString() || "").replace(/^data:application\/pdf;base64,/, "");
            pdfBlob = base64ToBlob(cleanedBase64, "application/pdf");
        }
        
        if (!pdfBlob) {
             throw new Error("Could not create PDF Blob from server response.");
        }
        
        return URL.createObjectURL(pdfBlob);
        
    } catch (error) {
        throw error;
    }
};