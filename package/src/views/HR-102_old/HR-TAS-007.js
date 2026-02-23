/**
 * @fileoverview DocumentsTab Component
 * @description
 * Component for displaying a list of uploaded documents associated with a task or process.
 * Renders document cards in a responsive grid layout with hover effects, file metadata,
 * and download buttons. Uses mock data for demonstration; in production, data should be
 * fetched dynamically via API calls. Integrates with custom GlassCard for consistent styling.
 *
 * @author Rakshana
 * @version 2.1
 * @date 11-12-2025
 */

import React from 'react';
import { Box, Grid, CardContent, Typography, IconButton } from '@mui/material';
import { Description as DocumentIcon, Download as DownloadIcon } from '@mui/icons-material';

/**
 * Mock array of document objects for display in the DocumentsTab.
 * Each object represents an uploaded file with metadata like name, type, size, and upload date.
 * In a real application, this data would be replaced with API-fetched results.
 * 
 * @constant
 * @type {Array.<Object>}
 * @property {string} name - The filename of the document (e.g., 'ltc-application-form.pdf').
 * @property {string} type - The human-readable type of the document (e.g., 'PDF Document').
 * @property {string} size - The file size in human-readable format (e.g., '2.4 MB').
 * @property {string} uploaded - The upload date in DD-MM-YYYY format (e.g., '16-08-2025').
 */
const documents = [
  { name: 'ltc-application-form.pdf', type: 'PDF Document', size: '2.4 MB', uploaded: '16-08-2025' },
  { name: 'supporting-documents.xlsx', type: 'Excel Sheet', size: '1.2 MB', uploaded: '16-08-2025' }
];

/**
 * DocumentsTab component renders a responsive grid of document cards for viewing and downloading
 * task-related files. Each card includes an icon, file details, upload info, and a styled download button.
 * Supports hover animations for better user interaction. Designed for integration into tabbed interfaces
 * like task details views.
 * 
 * @component
 * @param {Object} props - The component props
 * @param {React.Component} props.GlassCard - Custom GlassCard component for the document wrappers (e.g., for glassmorphism effects)
 * @returns {JSX.Element} A padded box containing a grid of interactive document cards
 * @example
 * <DocumentsTab GlassCard={CustomGlassCard} />
 */
const DocumentsTab = ({ GlassCard }) => {
  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={2.5}>
        {documents.map((doc, index) => (
          <Grid item xs={12} sm={6} key={index}>
            <GlassCard sx={{ transition: 'all 0.3s', cursor: 'pointer', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' } }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 48, height: 48, borderRadius: 2, background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <DocumentIcon sx={{ color: 'white', fontSize: 24 }} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5, fontSize: '0.9rem' }}>{doc.name}</Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 0.25, fontSize: '0.75rem' }}>{doc.type} • {doc.size}</Typography>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>Uploaded {doc.uploaded}</Typography>
                  </Box>
                  <IconButton sx={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', width: 36, height: 36, '&:hover': { background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', } }}>
                    <DownloadIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Box>
              </CardContent>
            </GlassCard>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default DocumentsTab;