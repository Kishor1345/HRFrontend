import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

const API_URL = "https://wftest1.iitm.ac.in:3000/CountryMaster";

const CountrySelect = ({ value, onChange, required = false }) => {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(false);

  const jwtToken = Cookies.get("HRToken");
  const sessionId = Cookies.get("session_id");

  useEffect(() => {
    const fetchCountries = async () => {
      setLoading(true);

      try {
        const rawPayload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
        };

        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        const encryptedResp = await response.json();
        const encryptedData = encryptedResp?.Data;

        const decryptedValue = await decryptData(encryptedData);
        const parsed = typeof decryptedValue === "string"
          ? JSON.parse(decryptedValue)
          : decryptedValue;

        const formatted = parsed?.Data?.map((c) => ({
          label: `${c.countryname} (${c.countrycode})`,
          value: c.countryname,
          code: c.countrycode,
        }))
          .sort((a, b) => a.value.localeCompare(b.value));

        setCountries(formatted || []);

      } catch (error) {
        console.error("Error fetching countries:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCountries();
  }, [jwtToken, sessionId]);

  return (
    <Autocomplete
      options={countries}
      value={countries.find((opt) => opt.value === value) || null}
    //   onChange={(e, newValue) =>
    //     onChange({ target: { name: "country", value: newValue?.value || "" } })
    //   }

     onChange={(e, newValue) =>
// -  onChange({ target: { name: "country", value: newValue?.value || "" } })
  onChange({
    target: {
      name: "country",
      value: newValue?.value || "",
      countrycode: newValue?.code || "",   // 🔥 IMPORTANT
    },
  })
 }

    
      loading={loading}
      disableClearable
      sx={{
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",   // Outline color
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
          label="Country"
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
        />
      )}
      ListboxProps={{
        style: {
          maxHeight: "200px",  // 🔥 Fixed dropdown height
        },
      }}
    />
  );
};

export default CountrySelect;
