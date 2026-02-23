
/**
 * @fileoverview DocumentGrid_2 component for managing document uploads, previews, and validation in approval workflows.
 * Features include: dynamic document loading from API, file upload with validation, document preview,
 * add/remove functionality, search/pagination for approvers, and support for multiple file types.
 * Handles both mandatory documents and optional uploads with configurable naming conventions.
 * @module DocumentGrid_2
 * @author Rovita
 * @date 19/11/2025
 * @version 1.0.0
 */

import React, { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from "react";
import {
  Stack,
  Typography,
  IconButton,
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
  Button,
  Skeleton,
  useMediaQuery,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  InputAdornment,
  Tooltip,
} from "@mui/material";
import {
  Close as CloseIcon,
  CloudUploadOutlined,
  Add as AddIcon,
  InsertDriveFileOutlined,
  Save as SaveIcon,
  Cancel as CancelIcon,
  DeleteForeverOutlined,
  PictureAsPdfOutlined,
  ImageOutlined,
  ArticleOutlined,
  TableChartOutlined,
  Search as SearchIcon,
  FirstPage,
  LastPage,
  ChevronLeft,
  ChevronRight,
} from "@mui/icons-material";
import TextSnippetOutlinedIcon from "@mui/icons-material/TextSnippetOutlined";
import { useTheme, alpha, styled } from "@mui/material/styles";
import FeedbackAlert from "src/components/ui/Alert2";
import DependentSectionCard from "src/components/ui/TopColorCard";
import {
  decryptData,
  validateJsonData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName2 } from "src/assets/host/Host";

const API_URL = `${HostName2}/FetchDocdetails`;
const FILE_DOWNLOAD_API = `${HostName2}/FileDownload`;

const getFileIconByType = (allowedTypes) => {
  if (!allowedTypes) return <InsertDriveFileOutlined />;
  const types = allowedTypes.toLowerCase();
  if (types.includes('image') || types.includes('jpg')) return <ImageOutlined />;
  if (types.includes('pdf')) return <PictureAsPdfOutlined />;
  if (types.includes('doc') || types.includes('txt')) return <ArticleOutlined />;
  if (types.includes('xls') || types.includes('csv')) return <TableChartOutlined />;
  return <InsertDriveFileOutlined />;
};

const getFileIcon = (fileName) => {
  if (!fileName) return <InsertDriveFileOutlined />;
  const extension = fileName.split('.').pop().toLowerCase();
  switch (extension) {
    case 'pdf': return <PictureAsPdfOutlined />;
    case 'jpg': case 'jpeg': case 'png': return <ImageOutlined />;
    case 'doc': case 'docx': case 'txt': return <ArticleOutlined />;
    case 'xls': case 'xlsx': case 'csv': return <TableChartOutlined />;
    default: return <InsertDriveFileOutlined />;
  }
};

const sortDocuments = (docs) => {
  return [...docs].sort((a, b) => {
    if (a.isMandatory && !b.isMandatory) return -1;
    if (!a.isMandatory && b.isMandatory) return 1;
    return a.documentType.localeCompare(b.documentType);
  });
};

const validateFile = (file, allowedTypesStr, maxSizeMB) => {
  if (!file) return { valid: false, msg: "No file selected" };
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > maxSizeMB) return { valid: false, msg: `File exceeds maximum size of ${maxSizeMB} MB` };
  if (allowedTypesStr && allowedTypesStr !== "*") {
    const fileExt = file.name.split(".").pop().toLowerCase();
    const allowed = allowedTypesStr.toLowerCase().split(",").map(t => t.trim().replace('.', ''));
    if (allowed.includes("image") && file.type.startsWith("image/")) return { valid: true };
    if (!allowed.includes(fileExt)) return { valid: false, msg: `Invalid file type. Allowed: ${allowedTypesStr}` };
  }
  return { valid: true };
};

const renameFile = (file, formatString, idValue) => {
  if (!file || !formatString) return file;
  const fileExt = file.name.split('.').pop();
  const safeId = idValue ? idValue : "EMP";
  const newBaseName = formatString.replace(/<employee_id>/gi, safeId);
  return new File([file], `${newBaseName}.${fileExt}`, { type: file.type });
};

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "& .MuiTableCell-root": {
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2),
    fontSize: "0.875rem",
    borderBottom: `1px solid ${alpha(theme.palette.divider, 0.05)}`,
    verticalAlign: "middle",
  },
  "&:hover": {
    backgroundColor: alpha(theme.palette.primary.main, 0.02),
  },
}));

const FileIconBox = styled(Box, {
  shouldForwardProp: (prop) => prop !== "uploaded" && prop !== "color"
})(({ theme, color, uploaded }) => ({
  width: 48,
  height: 48,
  borderRadius: 12,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: uploaded
    ? `linear-gradient(135deg, ${alpha(color, 0.1)}, ${alpha(color, 0.2)})`
    : `linear-gradient(135deg, ${alpha(theme.palette.action.active, 0.05)}, ${alpha(theme.palette.action.active, 0.1)})`,
  color: uploaded ? color : theme.palette.action.active,
  position: "relative",
}));

const UploadZone = styled(Box, {
  shouldForwardProp: (prop) => prop !== "isDragging" && prop !== "hasFile" && prop !== "compact" && prop !== "minimal",
})(({ theme, isDragging, hasFile, color, compact, minimal }) => ({
  border: minimal ? "none" : `2px dashed ${isDragging ? color : hasFile ? alpha(color, 0.5) : alpha(theme.palette.divider, 0.3)}`,
  borderRadius: minimal ? 0 : 12,
  background: minimal ? "transparent" : (isDragging ? `linear-gradient(135deg, ${alpha(color, 0.1)}, ${alpha(color, 0.2)})` : hasFile ? alpha(theme.palette.success.main, 0.02) : "transparent"),
  padding: minimal ? 0 : (compact ? theme.spacing(0.5) : theme.spacing(3)),
  textAlign: "center",
  cursor: hasFile ? "default" : "pointer",
  transition: "all 0.2s ease",
  position: "relative",
  overflow: "hidden",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: minimal ? "auto" : (compact ? 45 : "auto"),
  width: "100%",
  transform: isDragging && !minimal ? "scale(1.02)" : "scale(1)",
  "&:hover": !hasFile && !minimal && { borderColor: color, background: alpha(color, 0.02) },
}));

const ActionButton = styled(IconButton)(({ theme }) => ({
  transition: "all 0.2s ease",
  "&:hover": { transform: "scale(1.1)" },
}));

const UploadAction = ({ onFileSelect, selectedFile, color, onError, compact = false, allowedTypes = "pdf", maxSizeMB = 5, disabled = false, hideFilename = false }) => {
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);
  const hasFile = !!selectedFile;
  const fileName = selectedFile ? selectedFile.name : "";
  const acceptString = allowedTypes ? allowedTypes.split(',').map(t => t.trim().startsWith('.') ? t : `.${t}`).join(',') : "*";

  const handleFileSelect = (file) => {
    if (disabled || !file) return;
    setUploading(true);
    const validation = validateFile(file, allowedTypes, maxSizeMB);
    if (!validation.valid) { if (onError) onError(validation.msg); setUploading(false); return; }
    setTimeout(() => { onFileSelect(file); setUploading(false); }, 600);
  };

  return (
    <UploadZone
      onClick={() => { if (!disabled && !hasFile) inputRef.current.click(); }}
      onDragOver={(e) => { if (!disabled) { e.preventDefault(); setIsDragging(true); } }}
      onDragLeave={(e) => { if (!disabled) { e.preventDefault(); setIsDragging(false); } }}
      onDrop={(e) => { if (!disabled) { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]); } }}
      hasFile={hasFile}
      isDragging={isDragging}
      color={color}
      compact={compact}
      minimal={hideFilename}
      sx={{ opacity: disabled ? 0.6 : 1, cursor: disabled ? 'not-allowed' : (hasFile ? 'default' : 'pointer') }}
    >
      <input ref={inputRef} type="file" hidden accept={acceptString} onChange={(e) => handleFileSelect(e.target.files[0])} disabled={disabled} />
      {uploading && <LinearProgress sx={{ position: "absolute", top: 0, left: 0, right: 0, height: 3 }} />}
      {hasFile ? (
        <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ width: "100%", px: 1 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ overflow: "hidden" }}>
            <Box sx={{ color: color, display: 'flex', alignItems: 'center' }}>
              {hideFilename ? <TextSnippetOutlinedIcon /> : getFileIcon(fileName)}
            </Box>
            {!hideFilename && (
              <Box textAlign="left" sx={{ minWidth: 0, maxWidth: compact ? 100 : 200 }}>
                <Typography variant="caption" fontWeight={700} noWrap display="block">{fileName}</Typography>
              </Box>
            )}
          </Stack>
          {!disabled && (
            <ActionButton size="small" onClick={(e) => { e.stopPropagation(); if (!disabled) { onFileSelect(null); if (inputRef.current) inputRef.current.value = ""; } }} color="error" sx={{ p: 0.5 }}>
              <CloseIcon fontSize="small" />
            </ActionButton>
          )}
        </Stack>
      ) : (
        <Stack spacing={1} alignItems="center" direction="row">
          <CloudUploadOutlined sx={{ fontSize: 24, color: isDragging ? color : alpha(color, 0.7) }} />
          {!hideFilename && (
            <Typography variant="caption" fontWeight={700} color="text.secondary">{isDragging ? "Drop" : disabled ? "Read Only" : "Upload"}</Typography>
          )}
        </Stack>
      )}
    </UploadZone>
  );
};

const DocumentGrid = forwardRef(({ color = "#1976d2", apiPayload, onSubmitStateChange, EmployeeID, mode = "initiator" }, ref) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [availableDocTypes, setAvailableDocTypes] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState({ url: null, type: null, name: "" });
  const [isAdding, setIsAdding] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [customDocName, setCustomDocName] = useState(""); // New state for manual text input
  const [newDocFile, setNewDocFile] = useState(null);
  const [selectedAvailableDoc, setSelectedAvailableDoc] = useState(null);

  const [toast, setToast] = useState({ open: false, message: "", severity: "info" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState("");

  const showToast = useCallback((message, severity = "info") => setToast({ open: true, message, severity }), []);
  const handleCloseToast = useCallback(() => setToast((prev) => ({ ...prev, open: false })), []);

  useImperativeHandle(ref, () => ({
    getFiles: () => documents.filter(doc => doc.rawFile && doc.status === "pending").map(doc => ({ file: doc.rawFile, documentType: doc.documentType, isMandatory: doc.isMandatory })),
    validate: () => documents.filter(d => d.isMandatory && (d.status === "missing" || (!d.file && !d.filePath))).length === 0,
    getDocumentsStatus: () => ({ hasPendingDocuments: documents.filter(d => d.status === "pending").length > 0, missingMandatory: documents.filter(d => d.isMandatory && d.status === "missing").length, isReadyForSubmit: documents.filter(d => d.isMandatory && d.status === "missing").length === 0 })
  }), [documents]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchDocuments = async () => {
      if (!apiPayload) { setLoading(false); return; }
      try {
        setLoading(true);
        const encryptedPayload = await encryptPayloadForGo(apiPayload);
        const response = await fetch(API_URL, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Data: encryptedPayload }), signal: controller.signal,
        });
        if (!response.ok) throw new Error("API Error");
        const encResp = await response.json();
        const decResp = await decryptData(encResp?.Data);
        const parsedData = validateJsonData(decResp) ? decResp : JSON.parse(decResp);
        const records = parsedData.Data.Records || [];

        if (!controller.signal.aborted) {
          const tableDocs = [];
          const dropdownDocs = [];
          records.forEach((r, index) => {
            const hasFile = r.document_name && r.document_path;
            const isMandatory = r.is_mandatory === 1;
            const docRW = r.document_read_write;
            const fileNameFormat = r.file_name_format;

            if (hasFile || isMandatory) {
              tableDocs.push({
                id: `doc-${index}-${Date.now()}`,
                documentType: r.doc_type,
                file: hasFile ? { name: r.document_name } : null,
                rawFile: null,
                filePath: hasFile ? r.document_path : null,
                uploadDate: hasFile ? new Date().toLocaleDateString("en-GB") : null,
                status: hasFile ? "uploaded" : "missing",
                isMandatory: isMandatory,
                documentReadWrite: docRW,
                fileNameFormat: fileNameFormat,
                isPhoto: r.allowed_file_types?.includes("image") || false,
                allowedFileTypes: r.allowed_file_types,
                maxSizeMB: r.doc_size_mb || 5
              });
            } else if (docRW === 2) {
              dropdownDocs.push({
                doc_type: r.doc_type,
                is_mandatory: r.is_mandatory,
                file_name_format: fileNameFormat,
                isPhoto: r.allowed_file_types?.includes("image") || false,
                allowed_file_types: r.allowed_file_types,
                doc_size_mb: r.doc_size_mb || 5
              });
            }
          });
          setDocuments(sortDocuments(tableDocs));
          setAvailableDocTypes(dropdownDocs);
        }
      } catch (err) { if (err.name !== "AbortError") console.error("Fetch Doc Error:", err); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    };
    fetchDocuments();
    return () => controller.abort();
  }, [JSON.stringify(apiPayload)]);

  const handlePreview = async (doc) => {
    if (doc.rawFile instanceof File) { setPreviewData({ url: URL.createObjectURL(doc.rawFile), type: doc.documentType, name: doc.rawFile.name }); setPreviewOpen(true); return; }
    if (!apiPayload || !doc.filePath) return;
    try {
      const directoryPath = doc.filePath.replace(`/${doc.file.name}`, '');
      const downloadPayload = { "token": "HRFGVJISOVp1fncC", "P_id": apiPayload.P_id, "file_name": doc.file.name, "file_path": directoryPath };
      const encryptedPayload = await encryptPayloadForGo(downloadPayload);
      const response = await fetch(FILE_DOWNLOAD_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Data: encryptedPayload }) });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      setPreviewData({ url: URL.createObjectURL(blob), type: doc.documentType, name: doc.file.name });
      setPreviewOpen(true);
    } catch (err) { showToast(err.message, "error"); }
  };

  const handleClosePreview = () => { setPreviewOpen(false); if (previewData.url) URL.revokeObjectURL(previewData.url); setPreviewData({ url: null, type: null, name: "" }); };
  const handleAddRow = () => {
    setIsAdding(true);
    setNewDocName("");
    setCustomDocName("");
    setNewDocFile(null);
    setSelectedAvailableDoc(null);
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setNewDocName("");
    setCustomDocName("");
    setNewDocFile(null);
    setSelectedAvailableDoc(null);
  };

  const handleCategoryChange = (e) => {
    const val = e.target.value;
    const selectedObj = availableDocTypes.find(d => d.doc_type === val);

    setNewDocName(val);
    setCustomDocName(""); // Reset custom name when category changes
    setSelectedAvailableDoc(selectedObj);
    setNewDocFile(null);
  };

  const handleSaveNewDoc = () => {
    const finalDocName = newDocName === "Others" ? customDocName : newDocName;
    if (!finalDocName || !finalDocName.trim() || !newDocFile) return;

    let finalFile = newDocFile;
    if (selectedAvailableDoc?.file_name_format) {
      finalFile = renameFile(newDocFile, selectedAvailableDoc.file_name_format, EmployeeID);
    }

    const newDoc = {
      id: Date.now(),
      documentType: finalDocName,
      file: { name: finalFile.name },
      rawFile: finalFile,
      uploadDate: new Date().toLocaleDateString("en-GB"),
      status: "pending",
      filePath: null,
      isMandatory: selectedAvailableDoc?.is_mandatory === 1,
      documentReadWrite: 2,
      fileNameFormat: selectedAvailableDoc?.file_name_format,
      isPhoto: selectedAvailableDoc?.isPhoto,
      allowedFileTypes: selectedAvailableDoc?.allowed_file_types,
      maxSizeMB: selectedAvailableDoc?.doc_size_mb
    };

    setDocuments(sortDocuments([...documents, newDoc]));
    if (newDocName !== "Others") {
      setAvailableDocTypes(prev => prev.filter(d => d.doc_type !== newDocName));
    }

    handleCancelAdd();
  };

  const handleRemoveRow = (rowId) => {
    const docToRemove = documents.find(d => d.id === rowId);
    if (docToRemove?.documentReadWrite === 1) return;
    if (window.confirm("Remove this document?")) {
      setDocuments(documents.filter((d) => d.id !== rowId));
      const originalTypeObj = availableDocTypes.find(t => t.doc_type === docToRemove.documentType);
      if (docToRemove && docToRemove.documentType !== "Others" && !originalTypeObj) {
        if (docToRemove.fileNameFormat && docToRemove.fileNameFormat.includes("others")) {
        } else {
          const restored = {
            doc_type: docToRemove.documentType,
            is_mandatory: docToRemove.isMandatory ? 1 : 0,
            file_name_format: docToRemove.fileNameFormat,
            isPhoto: docToRemove.isPhoto,
            allowed_file_types: docToRemove.allowedFileTypes,
            doc_size_mb: docToRemove.maxSizeMB
          };
          setAvailableDocTypes(prev => {
            if (prev.some(p => p.doc_type === restored.doc_type)) return prev;
            return [...prev, restored].sort((a, b) => a.doc_type.localeCompare(b.doc_type));
          });
        }
      }
    }
  };

  const handleDirectUpload = useCallback((file, rowData) => {
    if (rowData.documentReadWrite === 1) return;
    setDocuments(docs => sortDocuments(docs.map(doc => {
      if (doc.id !== rowData.id) return doc;
      if (!file) return { ...doc, file: null, rawFile: null, status: doc.isMandatory ? "missing" : "missing", uploadDate: null };
      let finalFile = file;
      if (doc.fileNameFormat) finalFile = renameFile(file, doc.fileNameFormat, EmployeeID);
      return { ...doc, file: { name: finalFile.name }, rawFile: finalFile, status: "pending", uploadDate: new Date().toLocaleDateString("en-GB") };
    })));
  }, [EmployeeID]);

  const handleSearch = (event) => { setSearchTerm(event.target.value); setPage(0); };
  const filteredDocuments = documents.filter((doc) => doc.documentType.toLowerCase().includes(searchTerm.toLowerCase()) || (doc.file?.name || "").toLowerCase().includes(searchTerm.toLowerCase()));
  const displayDataLength = filteredDocuments.length;
  const pageCount = Math.max(1, Math.ceil(displayDataLength / rowsPerPage));
  const visibleDocuments = mode === "approver" ? filteredDocuments.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage) : documents;

  if (loading) return <Box sx={{ p: 4 }}><Skeleton variant="rectangular" height={200} /></Box>;

  return (
    <Box sx={{ width: "100%", p: 0, m: 0, minHeight: "auto" }}>
      <FeedbackAlert open={toast.open} message={toast.message} severity={toast.severity} onClose={handleCloseToast} />

      <DependentSectionCard
        color={color}
        title={
          <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "500", color: "#374151" }}>
            Documents
          </h3>
        }
        headerAction={
          mode === "approver" ? (
            <TextField
              size="small"
              variant="outlined"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={handleSearch}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>),
                sx: { borderRadius: 3, bgcolor: "background.paper", width: isMobile ? "100%" : 250, border: '1px solid rgba(0,0,0,0.1)' }
              }}
            />
          ) : (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddRow}
              disabled={isAdding || isSubmitting || availableDocTypes.length === 0}
              sx={{ background: `linear-gradient(135deg, ${color}, ${alpha(color, 0.8)})`, boxShadow: `0 4px 12px ${alpha(color, 0.3)}` }}
            >
              Add Document
            </Button>
          )
        }
      >
        <TableContainer sx={{ borderRadius: 3, border: `1px solid ${alpha(color, 0.1)}`, overflow: 'hidden' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width="40%" sx={{ backgroundColor: color, color: '#ffffff', fontWeight: 700, textTransform: 'uppercase' }}>Document Name</TableCell>
                <TableCell width="20%" sx={{ backgroundColor: color, color: '#ffffff', fontWeight: 700, textTransform: 'uppercase', textAlign: 'center' }}>Status</TableCell>
                <TableCell width="40%" sx={{ backgroundColor: color, color: '#ffffff', fontWeight: 700, textTransform: 'uppercase', textAlign: 'center' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleDocuments.length === 0 && !isAdding ? <TableRow><TableCell colSpan={3} align="center"><Typography color="text.secondary" sx={{ py: 4 }}>No documents found.</Typography></TableCell></TableRow> :
                visibleDocuments.map((row) => {
                  const currentFileName = row.file?.name || (row.filePath ? row.filePath.split('/').pop() : "");
                  return (
                    <StyledTableRow key={row.id}>
                      <TableCell>
                        <Stack direction="row" spacing={2} alignItems="center">
                          <FileIconBox color={color} uploaded={row.status !== "missing"}>
                            {row.allowedFileTypes ? getFileIconByType(row.allowedFileTypes) : getFileIcon(currentFileName)}
                          </FileIconBox>
                          <Box><Typography variant="body2" fontWeight={700}>{row.documentType}{row.isMandatory && <Typography component="span" color="error">*</Typography>}</Typography><Typography variant="caption" color="text.secondary">Max: {row.maxSizeMB}MB</Typography></Box>
                        </Stack>
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={row.status === "missing" ? "Required" : row.status === "uploaded" ? "Uploaded" : "Pending"} color={row.status === "uploaded" ? "success" : row.status === "missing" ? "error" : "info"} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          {mode !== 'approver' && (
                            <UploadAction
                              selectedFile={row.file}
                              color={color}
                              compact
                              onFileSelect={(f) => handleDirectUpload(f, row)}
                              disabled={row.documentReadWrite === 1 || isSubmitting}
                              hideFilename={false}
                              allowedTypes={row.allowedFileTypes}
                              maxSizeMB={row.maxSizeMB}
                            />
                          )}
                          {row.status !== "missing" && (
                            <IconButton size="small" onClick={() => handlePreview(row)}>
                              <TextSnippetOutlinedIcon />
                            </IconButton>
                          )}
                          {!row.isMandatory && row.documentReadWrite !== 1 && mode !== "approver" && (
                            <IconButton size="small" onClick={() => handleRemoveRow(row.id)} disabled={isSubmitting}>
                              <DeleteForeverOutlined />
                            </IconButton>
                          )}
                        </Stack>
                      </TableCell>
                    </StyledTableRow>
                  );
                })
              }
              {isAdding && (
                <StyledTableRow>
                  <TableCell colSpan={3}>
                    <Stack direction="row" spacing={2} justifyContent="center" alignItems="center">
                      {/* Dropdown Selection */}
                      <Select
                        size="small"
                        value={newDocName}
                        onChange={handleCategoryChange}
                        displayEmpty
                        sx={{ minWidth: 200 }}
                      >
                        <MenuItem value="" disabled>Select Document Type</MenuItem>
                        {availableDocTypes.map(d => (
                          <MenuItem key={d.doc_type} value={d.doc_type}>{d.doc_type}</MenuItem>
                        ))}
                      </Select>

                      {/* CONDITIONAL INPUT: Shows only if 'Others' is selected */}
                      {newDocName === "Others" && (
                        <TextField
                          size="small"
                          placeholder="Enter Document Name"
                          value={customDocName}
                          onChange={(e) => setCustomDocName(e.target.value)}
                          sx={{ minWidth: 200 }}
                          autoFocus
                        />
                      )}

                      <UploadAction
                        selectedFile={newDocFile}
                        color={color}
                        compact
                        onFileSelect={setNewDocFile}
                        allowedTypes={selectedAvailableDoc?.allowed_file_types || "pdf"}
                        maxSizeMB={selectedAvailableDoc?.doc_size_mb || 5}
                      />

                      <ActionButton
                        onClick={handleSaveNewDoc}
                        disabled={!newDocName || !newDocFile || (newDocName === "Others" && !customDocName.trim())}
                        color="success"
                      >
                        <SaveIcon />
                      </ActionButton>

                      <ActionButton onClick={handleCancelAdd} color="error">
                        <CancelIcon />
                      </ActionButton>
                    </Stack>
                  </TableCell>
                </StyledTableRow>
              )}
            </TableBody>
          </Table>

          {mode === "approver" && (
            <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ p: 2, borderTop: `1px solid ${alpha(theme.palette.divider, 0.1)}` }} flexDirection={{ xs: "column", sm: "row" }}>
              <Box display="flex" alignItems="center" gap={1} mb={{ xs: 2, sm: 0 }}>
                <Typography variant="body2" color="text.secondary">Show:</Typography>
                <TextField select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }} size="small" sx={{ width: 80 }}>{[5, 10, 25, 50, 100].map((opt) => (<MenuItem key={opt} value={opt}>{opt}</MenuItem>))}</TextField>
                <Typography variant="body2" color="text.secondary">entries</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1} mb={{ xs: 2, sm: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  {displayDataLength === 0 ? "0–0 of 0" : `${page * rowsPerPage + 1}–${Math.min((page + 1) * rowsPerPage, displayDataLength)} of ${displayDataLength}`}
                </Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1.2}>
                <Tooltip title="First Page"><span><IconButton onClick={() => setPage(0)} disabled={page === 0} size="small" sx={{ backgroundColor: page === 0 ? "#F1F5F9" : alpha(color, 0.08), color: page === 0 ? "#94A3B8" : color }}><FirstPage fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Previous Page"><span><IconButton onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} size="small" sx={{ backgroundColor: page === 0 ? "#F1F5F9" : alpha(color, 0.08), color: page === 0 ? "#94A3B8" : color }}><ChevronLeft fontSize="small" /></IconButton></span></Tooltip>
                {Array.from({ length: pageCount }, (_, i) => i).slice(Math.max(0, page - 2), Math.min(pageCount, page + 3)).map((num) => (<Button key={num} size="small" onClick={() => setPage(num)} variant="outlined" sx={{ minWidth: 36, px: 1, fontSize: "0.875rem", textTransform: "none", fontWeight: num === page ? 700 : 400, borderColor: color, color: num === page ? "#fff" : color, backgroundColor: num === page ? color : "#fff", "&:hover": { backgroundColor: num === page ? color : alpha(color, 0.08), borderColor: color } }}>{num + 1}</Button>))}
                <Tooltip title="Next Page"><span><IconButton onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1} size="small" sx={{ backgroundColor: page >= pageCount - 1 ? "#F1F5F9" : alpha(color, 0.08), color: page >= pageCount - 1 ? "#94A3B8" : color }}><ChevronRight fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Last Page"><span><IconButton onClick={() => setPage(pageCount - 1)} disabled={page >= pageCount - 1} size="small" sx={{ backgroundColor: page >= pageCount - 1 ? "#F1F5F9" : alpha(color, 0.08), color: page >= pageCount - 1 ? "#94A3B8" : color }}><LastPage fontSize="small" /></IconButton></span></Tooltip>
              </Box>
            </Box>
          )}
        </TableContainer>
      </DependentSectionCard>

      <Dialog open={previewOpen} onClose={handleClosePreview} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.1)', overflow: 'hidden', maxWidth: '1300px !important' } }}>
        <DialogTitle sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #e5e7eb', py: 2, px: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" sx={{ fontSize: '16px', fontWeight: 600, color: '#374151' }}>{previewData.type || "Preview"}</Typography>
            <Button variant="contained" size="small" onClick={handleClosePreview} startIcon={<CloseIcon />} sx={{ bgcolor: '#ef4444', color: 'white', textTransform: 'none', px: 2, py: 0.5, fontSize: '13px', fontWeight: 500, '&:hover': { bgcolor: '#dc2626' } }}>Close</Button>
          </Stack>
        </DialogTitle>
        <DialogContent sx={{ p: 0, bgcolor: '#ffffff' }}>
          {previewData.url && (
            <Box sx={{ width: "100%", minHeight: "70vh", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {previewData.name?.toLowerCase().endsWith('.pdf') ? <iframe src={previewData.url} style={{ width: "100%", height: "70vh", border: "none" }} title="PDF Preview" /> : <img src={previewData.url} alt={previewData.name} style={{ width: "100%", maxHeight: "70vh", objectFit: "contain" }} />}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
});

export default DocumentGrid;