import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

const API_URL = "https://wftest1.iitm.ac.in:3000/StateMaster";

const StateSelect = ({ value, onChange, required = false, countrycode = "" }) => {
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);

  const jwtToken = Cookies.get("HRToken");
  const sessionId = Cookies.get("session_id");

  useEffect(() => {
    if (!countrycode) {
      setStates([]);
      return;
    }

    const fetchStates = async () => {
      setLoading(true);

      try {
        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          countrycode,
        };

        console.log("StateMaster Request Payload:", payload);

        const encryptedPayload = await encryptPayloadForGo(payload);

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) {
          throw new Error(`State API error: ${response.status}`);
        }

        const encryptedResp = await response.json();
        const encryptedData = encryptedResp?.Data;

        if (!encryptedData) {
          throw new Error("No encrypted data in response");
        }

        const decryptedValue = await decryptData(encryptedData);
        const parsed =
          typeof decryptedValue === "string"
            ? JSON.parse(decryptedValue)
            : decryptedValue;

        console.log("StateMaster Parsed Response:", parsed);

        // IMPORTANT: The API returns "id" field, not "stateid"
        const formatted = (parsed?.Data || []).map((s) => ({
          label: s.statename,
          value: s.statename,
          id: s.id, // This is the correct field name from your API response
        }));

        console.log("Formatted States:", formatted);

        setStates(
          formatted.sort((a, b) => a.label.localeCompare(b.label))
        );

      } catch (error) {
        console.error("Error fetching state list:", error);
        setStates([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStates();
  }, [countrycode, jwtToken, sessionId]);

  const handleChange = (e, newValue) => {
    console.log("State Selected:", {
      label: newValue?.label,
      value: newValue?.value,
      id: newValue?.id,
      countrycode: countrycode
    });
    
    onChange({
      target: {
        name: "state",
        value: newValue?.value || "",
        stateid: newValue?.id || "", // Use the correct field name
      },
    });
  };

  return (
    <Autocomplete
      options={states}
      value={states.find((opt) => opt.value === value) || null}
      onChange={handleChange}
      loading={loading}
      disableClearable
      sx={{
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
          borderWidth: "2px",
        },
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="State"
          required={required}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress size={18} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          helperText={loading ? "Loading states..." : states.length === 0 ? `No states found for country code: ${countrycode}` : ""}
        />
      )}
      ListboxProps={{
        style: {
          maxHeight: "200px",
        },
      }}
    />
  );
};

export default StateSelect;