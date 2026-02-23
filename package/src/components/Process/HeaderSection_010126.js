

// /**
//  * @fileoverview Clean & Professional HeaderSection
//  * Simple, elegant design with subtle interactions
//  * @author Rakshana
//  * @module HeaderSection
//  * @since 6.0.0
//  */

// import React, { useState } from 'react';
// import PropTypes from 'prop-types';
// import { IconButton, Tooltip, Box, Typography } from '@mui/material';
// import {
//   HelpOutline as GuidelinesIcon,
//   VideoLibrary as VideoIcon,
//   Description as HelDocIcon,
//   AccountTree as FlowchartIcon,
//   AccountCircle as SendIcon,
// } from '@mui/icons-material';

// const HeaderSection = ({
//   title,
//   onGuidelinesClick,
//   onVideoClick,
//   onHelDocClick,
//   onFlowchartClick,
//   onEfileClick,
// }) => {
//   const [hoveredIcon, setHoveredIcon] = useState(null);
//   const [efileHovered, setEfileHovered] = useState(false);
//   const iconButtons = [
//     { 
//       id: 'guidelines', 
//       icon: GuidelinesIcon, // Using HelpOutline (Question Mark) for Guidelines as seen in the image's crops
//       label: 'Guidelines', 
//       onClick: onGuidelinesClick,
//       color: '#8b5cf6'
//     },
//     { 
//       id: 'video', 
//       icon: VideoIcon, 
//       label: 'Video Tutorial', 
//       onClick: onVideoClick,
//       color: '#ec4899'
//     },
//     { 
//       id: 'heldoc', 
//       icon: HelDocIcon, // Using Description (Paper/File) for Help Doc as seen in the image's crops
//       label: 'Help Doc', 
//       onClick: onHelDocClick,
//       color: '#06b6d4'
//     },
//     { 
//       id: 'flowchart', 
//       icon: FlowchartIcon, 
//       label: 'Process Flow', 
//       onClick: onFlowchartClick,
//       color: '#10b981'
//     },
//   ];

//   return (
//     <Box
//       sx={{
//         display: 'flex',
//         justifyContent: 'space-between',
//         alignItems: 'center',
//         padding: '24px 32px',
//         marginBottom: '32px',
//         borderRadius: '16px',
//         background: '#ffffff',
//         border: '1px solid #e2e8f0',
//         boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.05)',
//         transition: 'box-shadow 0.2s ease',
//         '&:hover': {
//           boxShadow: '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
//         }
//       }}
//     >
//       {/* Title Section */}
//       <Typography
//         variant="h5"
//         sx={{
//           margin: 0,
//           fontSize: '22px',
//           fontWeight: '700 !important',
//           color: '#0f172a',
//           letterSpacing: '-0.01em',
//         }}
//       >
//         {title}
//       </Typography>

//       {/* Actions Section */}
//       <Box
//         sx={{
//           display: 'flex',
//           alignItems: 'center',
//           gap: '8px',
//         }}
//       >
//         {/* Icon Buttons */}
//         {iconButtons.map((btn) => {
//           const isHovered = hoveredIcon === btn.id;
//           return (
//             <Tooltip
//               key={btn.id}
//               title={btn.label}
//               arrow
//               componentsProps={{
//                 tooltip: {
//                   sx: {
//                     backgroundColor: '#1a365d',
//                     fontSize: '12px',
//                     fontWeight: '500',
//                     padding: '7px 7px',
//                     borderRadius: '25px',
//                     boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
//                   },
//                 },
//                 arrow: {
//                   sx: {
//                     color: '#1a365d',
//                   },
//                 },
//               }}
//             >
//               <IconButton
//                 onClick={btn.onClick}
//                 size="medium"
//                 onMouseEnter={() => setHoveredIcon(btn.id)}
//                 onMouseLeave={() => setHoveredIcon(null)}
//                 sx={{
//                   color: isHovered ? btn.color : '#64748b',
//                   backgroundColor: isHovered ? `${btn.color}10` : '#f8fafc',
//                   border: `1.5px solid ${isHovered ? btn.color : '#e2e8f0'}`,
//                   borderRadius: '12px',
//                   padding: '7px',
//                   transition: 'all 0.2s ease',
//                   '&:hover': {
//                     backgroundColor: `${btn.color}10`,
//                     transform: 'translateY(-2px)',
//                   },
//                   '&:active': {
//                      transform: 'translateY(0)', // Added to match other buttons
//                   },
//                   '& .MuiSvgIcon-root': {
//                     fontSize: '20px',
//                   },
//                 }}
//               >
//                 <btn.icon />
//               </IconButton>
//             </Tooltip>
//           );
//         })}

//         {/* Divider */}
//         <Box
//           sx={{
//             width: '1px',
//             height: '32px',
//             backgroundColor: '#e2e8f0',
//             margin: '0 8px',
//           }}
//         />

//         {/* E-File Button */}
//         <Box
//           component="button"
//           onClick={onEfileClick}
//           onMouseEnter={() => setEfileHovered(true)}
//           onMouseLeave={() => setEfileHovered(false)}
//           sx={{
//             display: 'flex',
//             alignItems: 'center',
//             gap: '8px',
//             borderRadius: '12px',
//             padding: '10px 20px',
//             fontSize: '14px',
//             fontWeight: '600',
//             background: efileHovered
//               ? 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)'
//               : '#2563eb',
//             color: '#ffffff',
//             border: 'none',
//             boxShadow: '0 1px 3px rgba(37, 99, 235, 0.3)',
//             transition: 'all 0.2s ease',
//             cursor: 'pointer',
//             '&:hover': {
//               transform: 'translateY(-2px)',
//               boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
//             },
//             '&:active': {
//               transform: 'translateY(0)',
//             },
//           }}
//         >
//           <SendIcon sx={{ fontSize: '18px' }} />
//           E-File
//         </Box>
//       </Box>
//     </Box>
//   );
// };

// HeaderSection.propTypes = {
//   title: PropTypes.string.isRequired,
//   onGuidelinesClick: PropTypes.func,
//   onVideoClick: PropTypes.func,
//   onHelDocClick: PropTypes.func,
//   onFlowchartClick: PropTypes.func,
//   onEfileClick: PropTypes.func,
// };

// HeaderSection.defaultProps = {
//   title: 'Process Approval',
//   onGuidelinesClick: undefined,
//   onVideoClick: undefined,
//   onHelDocClick: undefined,
//   onFlowchartClick: undefined,
//   onEfileClick: undefined,
// };

// export default HeaderSection;















/**
 * @fileoverview Clean & Professional HeaderSection
 * Simple, elegant design with subtle interactions
 * @author Rakshana
 * @module HeaderSection
 * @since 6.0.0
 * @modifiedby Rovita
 * @modifiedon 30-12-2025
 */


import React, { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { IconButton, Tooltip, Box, Typography } from '@mui/material';
import { HostName } from "src/assets/host/Host";
import {
  HelpOutline as GuidelinesIcon,
  VideoLibrary as VideoIcon,
  Description as HelDocIcon,
  AccountTree as FlowchartIcon,
  AccountCircle as SendIcon,
} from '@mui/icons-material';
import Cookies from 'js-cookie';

// Import actual encryption functions from your project
// Replace this with your actual import path
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// API Configuration
// const API_HOST = 'https://wftest1.iitm.ac.in:7007';
const HEADER_ENDPOINT = '/ProcessHeader';

const HeaderSection = ({
  processId,
   title: propTitle,
  onGuidelinesClick,
  onVideoClick,
  onHelDocClick,
  onFlowchartClick,
  onEfileClick,
}) => {
  const [hoveredIcon, setHoveredIcon] = useState(null);
  const [efileHovered, setEfileHovered] = useState(false);
  const [headerData, setHeaderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHeaderData = useCallback(async () => {
    const sessionId = Cookies.get("session_id"); // Get session_id from cookies
    
    if (!sessionId) {
      console.warn('Session ID missing from cookies');
      setError('Session ID is required');
      setLoading(false);
      return;
    }

    if (!processId) {
      console.warn('Process ID missing for fetching header data');
      setError('Process ID is required');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const jwtToken = Cookies.get('HRToken');
      if (!jwtToken) throw new Error('Authentication token missing.');

      // Match the exact payload structure from your example
      const payload = {
        P_id: sessionId,      // From cookies (session_id)
        id: processId,        // Passed as prop
        token: 'HRFGVJISOVp1fncC'
      };

      console.log('Header API Raw Payload:', payload); // Debug log

      const encryptedPayload = await encryptPayloadForGo(payload);
      console.log('Encrypted Payload:', encryptedPayload); // Debug log

      const response = await fetch(`${HostName}${HEADER_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      console.log('Response status:', response.status); // Debug log

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Header API error response:', errorText);
        throw new Error(`Header API error: ${response.status} - ${errorText}`);
      }

      const encryptedResponse = await response.json();
      console.log('Encrypted Response:', encryptedResponse); // Debug log
      
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;

      if (!encryptedData) {
        throw new Error('Encrypted Data missing in response.');
      }

      const decryptedObj = await decryptData(encryptedData);
      console.log('Decrypted Object:', decryptedObj); // Debug log
      
      let parsedResponse;

      try {
        parsedResponse = typeof decryptedObj === 'string'
          ? JSON.parse(decryptedObj)
          : decryptedObj;
      } catch (e) {
        console.error('Failed to parse header response:', e);
        throw new Error('Failed to parse header response');
      }

      console.log('Parsed Response:', parsedResponse); // Debug log

      // Check for API errors
      if (parsedResponse.Status !== 200) {
        throw new Error(parsedResponse.message || 'Failed to fetch header data');
      }

      const records = parsedResponse?.Data?.Records || [];
      
      if (records.length === 0) {
        throw new Error('No header data found');
      }

      setHeaderData(records[0]);
    } catch (err) {
      console.error('Fetch Header Data Error:', err);
      setError(err.message || 'Failed to load header data');
    } finally {
      setLoading(false);
    }
  }, [processId]);

  useEffect(() => {
    fetchHeaderData();
  }, [fetchHeaderData]);

  const iconButtons = [
    { 
      id: 'guidelines', 
      icon: GuidelinesIcon,
      label: 'Guidelines', 
      onClick: onGuidelinesClick,
      color: '#8b5cf6'
    },
    { 
      id: 'video', 
      icon: VideoIcon, 
      label: 'Video Tutorial', 
      onClick: onVideoClick,
      color: '#ec4899'
    },
    { 
      id: 'heldoc', 
      icon: HelDocIcon,
      label: 'Help Doc', 
      onClick: onHelDocClick,
      color: '#06b6d4'
    },
    { 
      id: 'flowchart', 
      icon: FlowchartIcon, 
      label: 'Process Flow', 
      onClick: onFlowchartClick,
      color: '#10b981'
    },
  ];

  // Generate title from API data
  const generateTitle = () => {

       if (propTitle) return propTitle;

    if (!headerData) return 'Loading...';
    
    const { process_code, process_name } = headerData;
    
    // Format: "Process Code - Process Name"
    // Example: "PCR - Permission cum Relief"
    return `${process_name}`;
  };

  
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '24px 32px',
        marginBottom: '32px',
        borderRadius: '16px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.05)',
        transition: 'box-shadow 0.2s ease',
        '&:hover': {
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
        },
        minHeight: '88px',
      }}
    >
      {/* Title Section */}
      <Box sx={{ flex: 1 }}>
        {loading ? (
          <Typography
            variant="h5"
            sx={{
              fontSize: '22px',
              fontWeight: '600',
              color: '#94a3b8',
              display: 'inline-block',
              background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.5s infinite',
              borderRadius: '4px',
              '@keyframes shimmer': {
                '0%': { backgroundPosition: '-200% 0' },
                '100%': { backgroundPosition: '200% 0' },
              },
            }}
          >
            Loading process details...
          </Typography>
        ) : error ? (
          <Typography
            variant="h5"
            sx={{
              fontSize: '22px',
              fontWeight: '700',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            Error: {error}
          </Typography>
        ) : (
          <Typography
            variant="h5"
            sx={{
              margin: 0,
              fontSize: '22px',
              fontWeight: '700 !important',
              color: '#0f172a',
              letterSpacing: '-0.01em',
            }}
          >
            {generateTitle()}
          </Typography>
        )}

      </Box>

      {/* Actions Section */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          opacity: loading ? 0.5 : 1,
          pointerEvents: loading ? 'none' : 'auto',
          transition: 'opacity 0.2s ease',
        }}
      >
        {/* Icon Buttons */}
        {iconButtons.map((btn) => {
          const isHovered = hoveredIcon === btn.id;
          return (
            <Tooltip
              key={btn.id}
              title={btn.label}
              arrow
              componentsProps={{
                tooltip: {
                  sx: {
                    backgroundColor: '#1a365d',
                    fontSize: '12px',
                    fontWeight: '500',
                    padding: '7px 7px',
                    borderRadius: '25px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  },
                },
                arrow: {
                  sx: {
                    color: '#1a365d',
                  },
                },
              }}
            >
              <IconButton
                onClick={btn.onClick}
                size="medium"
                onMouseEnter={() => setHoveredIcon(btn.id)}
                onMouseLeave={() => setHoveredIcon(null)}
                disabled={loading}
                sx={{
                  color: isHovered ? btn.color : '#64748b',
                  backgroundColor: isHovered ? `${btn.color}10` : '#f8fafc',
                  border: `1.5px solid ${isHovered ? btn.color : '#e2e8f0'}`,
                  borderRadius: '12px',
                  padding: '7px',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: `${btn.color}10`,
                    transform: 'translateY(-2px)',
                  },
                  '&:active': {
                    transform: 'translateY(0)',
                  },
                  '& .MuiSvgIcon-root': {
                    fontSize: '20px',
                  },
                  '&:disabled': {
                    opacity: 0.5,
                    cursor: 'not-allowed',
                  },
                }}
              >
                <btn.icon />
              </IconButton>
            </Tooltip>
          );
        })}

        {/* Divider */}
        <Box
          sx={{
            width: '1px',
            height: '32px',
            backgroundColor: '#e2e8f0',
            margin: '0 8px',
            opacity: loading ? 0.3 : 1,
          }}
        />

        {/* E-File Button */}
        <Box
          component="button"
          onClick={onEfileClick}
          onMouseEnter={() => setEfileHovered(true)}
          onMouseLeave={() => setEfileHovered(false)}
          disabled={loading}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            borderRadius: '12px',
            padding: '10px 20px',
            fontSize: '14px',
            fontWeight: '600',
            background: efileHovered && !loading
              ? 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)'
              : '#2563eb',
            color: '#ffffff',
            border: 'none',
            boxShadow: '0 1px 3px rgba(37, 99, 235, 0.3)',
            transition: 'all 0.2s ease',
            cursor: loading ? 'not-allowed' : 'pointer',
            '&:hover': !loading && {
              transform: 'translateY(-2px)',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
            },
            '&:active': {
              transform: 'translateY(0)',
            },
            '&:disabled': {
              opacity: 0.5,
            },
          }}
        >
          <SendIcon sx={{ fontSize: '18px' }} />
          E-File
        </Box>
      </Box>
    </Box>
  );
};

HeaderSection.propTypes = {
  processId: PropTypes.string.isRequired,
   title: PropTypes.string, 
  onGuidelinesClick: PropTypes.func,
  onVideoClick: PropTypes.func,
  onHelDocClick: PropTypes.func,
  onFlowchartClick: PropTypes.func,
  onEfileClick: PropTypes.func,
};

HeaderSection.defaultProps = {
  processId: undefined,
    title: undefined,
  onGuidelinesClick: undefined,
  onVideoClick: undefined,
  onHelDocClick: undefined,
  onFlowchartClick: undefined,
  onEfileClick: undefined,
};

export default HeaderSection;