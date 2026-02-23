import { lazy } from "react";

/* ***Layouts**** */
export const FullLayout = lazy(() => import("../layouts/full/FullLayout"));
export const BlankLayout = lazy(() => import("../layouts/blank/BlankLayout"));

/* ****Pages***** */
export const Inbox = lazy(() => import("src/views/HR-100/HR-INB-001"));
export const OfficeOrder = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-004"),
);
export const EmployeeVisitForm = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-001"),
);
export const OfficeOrderSaveandHold = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-003"),
);
export const TaskSummary = lazy(
  () => import("src/views/HR-102/HR-TAS-001"),
);
export const ApprovalScreen = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-002"),
);
export const AdditionalDetails = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-098"),
);

export const Login = lazy(() => import("/src/views/authentication/Login"));
export const dashboard = lazy(() => import("/src/views/HR-101/HR-DAS-001"));

/* ****Form Elements & Tables***** */
//export const InboxTable = lazy(() => import('src/views/InboxTable'));
export const OfficeOrderTable = lazy(
  () => import("src/views/Menus/HR-001/HR-PCR-005"),
);
export const TaskCards = lazy(() => import("src/views/HR-102/HR-TAS-004"));
export const TaskDialog = lazy(
  () => import("src/views/HR-102/HR-TAS-003"),
);
export const EmployeeEFile = lazy(
  () => import("src/views/Menus/HR-010/HR-EFL-001.js"),
);
export const ModuleRights = lazy(
  () => import("src/views/Menus/HR-005/HR-EMR-001.js"),
);
export const Noc = lazy(() => import("src/views/Menus/HR-003/HR-NOC-001.js"));
export const StaffAdditionalDetails = lazy(
  () =>
    import("src/views/Menus/HR-002/HR-EPC-001.js"),
);
export const NocApprovalScreen = lazy(
  () => import("src/views/Menus/HR-003/HR-NOC-002.js"),
);
export const NocAdditionalDetails = lazy(
  () => import("src/views/Menus/HR-003/HR-NOC-098.js"),
);
// export const QuartersManagementSystem = lazy(() => import('src/views/Menus/QmsEu/QuartersManagementSystem'));
export const QmsMasterEu = lazy(
  () => import("src/views/Menus/HR-004/HR-EUQ-001"),
);
export const QmsMasterApproval = lazy(
  () => import("src/views/Menus/HR-004/HR-EUQ-002"),
);
export const QmsMasterAdditionalDetails = lazy(
  () => import("src/views/Menus/HR-004/HR-EUQ-098"),
);
export const QmsCriteriaMaster = lazy(
  () => import("src/views/Menus/HR-006/HR-CRM-001"),
);
export const QmsCriteriaApproval = lazy(
  () => import("src/views/Menus/HR-006/HR-CRM-002"),
);
export const QmsCriteriaAdditionalDetails = lazy(
  () => import("src/views/Menus/HR-006/HR-CRM-098"),
);
export const QmsMaster = lazy(
  () => import("../views/Menus/HR-007/HR-QME-001.js"),
);

export const QMSMasterEstateApproval = lazy(
  () => import("../views/Menus/HR-007/HR-QME-002.js"),
);

export const QMSMasterEstateAdditionalDetails = lazy(
  () =>
    import("../views/Menus/HR-007/HR-QME-098.js"),
);
