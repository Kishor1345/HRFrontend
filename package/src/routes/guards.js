import Cookies from "js-cookie";
import { redirect } from "react-router-dom";
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";
/**
 * AUTHENTICATION GUARD
 * Checks login + OTP + session
 */
import { HostName } from "src/assets/host/Host";
export const requireAuth = () => {
  const isAuthenticated = Cookies.get("isAuthenticated") === "true";
  const sessionId = Cookies.get("session_id");
  const otpRequired = Cookies.get("otp_required") === "true";

  if (!isAuthenticated || !Cookies.get("HRToken")) {
    return redirectToLogin();
  }

  if (otpRequired && !sessionId) {
    return redirectToLogin();
  }

  if (isAuthenticated && sessionId && !otpRequired) {
    return null;
  }

  return redirectToLogin();
};

const redirectToLogin = () =>
  new Response("", {
    status: 302,
    headers: { Location: "/auth/login" },
  });

/**
 * AUTHORIZATION GUARD
 * Checks menu / route permissions
 */
export const requirePermission = async ({ request }) => {
  const url = new URL(request.url);
  const currentPath = url.pathname;
  const userName = Cookies.get("username");
  const roleName = Cookies.get("userRole");

  const payload = {
    token: "HRFGVJISOVp1fncC", // ← Use API_TOKEN constant
    username: userName,
    role_name: roleName,
    path: currentPath,
  };

  // Encrypt payload using the same encryption method as SendOTP
  const encryptedPayload = await encryptPayloadForGo(payload);
  // Prepare request body
  const requestBody = {
    Data: encryptedPayload,
  };

  // Prepare headers with JWT token for authorization
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${Cookies.get("HRToken")}`, // ← JWT token in header
  };

  // Call Menu Validation API
  const response = await fetch(`${HostName}/Menuvalidation`, {
    method: "POST",
    headers: headers,
    body: JSON.stringify(requestBody),
  });
  if (response.status === 401) {
    throw redirect("/auth/login");
  }
  const responseData = await response.json();
  const decryptedResponse = await decryptData(responseData.Data);
  const hasAccess = decryptedResponse.has_role;
  const reason = `Menu access denied: User ${userName} with role ${roleName} attempted to access unauthorized path ${currentPath}`;
  if (hasAccess === 0) {
    callSessionTimeout(reason);
    return new Response("", {
      status: 302,
      headers: { Location: "/auth/redirect" },
    });
  }


  return null;
}; 

const callSessionTimeout = async (reason) => {
  try {
    // Prepare payload
    const payload = {
      token: "HRFGVJISOVp1fncC",
      idletimeout: 1,
      reason: reason,
    };

    // Encrypt payload
    const encryptedPayload = await encryptPayloadForGo(payload);

    // Prepare request body
    const requestBody = {
      Data: encryptedPayload,
    };

    // Prepare headers with JWT token
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${Cookies.get("HRToken")}`,
    };

    // Call SessionTimeout API
    const response = await fetch(`${HostName}/SessionTimeout`, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      return false;
    }
  } catch (error) {
    console.error(error);
    return false;
  }
};

/**
 * COMBINED GUARD
 * Auth + Permission
 */
export const requireAuthAndPermission = async (args) => {
  const authResult = requireAuth();
  if (authResult) return authResult;

  return requirePermission(args);
};