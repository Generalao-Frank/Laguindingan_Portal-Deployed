import { DashboardPage } from "../pages/admin/dashboard";
import { StudentPage } from "../pages/admin/students";
import { FacultyPage } from "../pages/admin/faculties";
import { EmployeePage } from "../pages/admin/employees";
import { SYPage, SYDetails } from "../pages/admin/schoolyear";
import { SettingsPage } from "../pages/admin/settings";
import { SubjectPage } from "../pages/admin/subjects";
import GradeApprovalPage from "../pages/admin/academic/GradeApprovalPage";
import { QuestionPage } from "../pages/admin/questions";
import { QuizListPage } from "../pages/admin/questions";
import {
    ClassroomDetails,
    ArchiveClassroomPage,
    ClassworkSubmission,
    GroupPage,
} from "../pages/faculty/classroom";
import { SingleQuizOnly } from "~/components";

import Pages404 from "../pages/ErrorPages/Pages404";
import GradeSheetPublicPage from "../pages/public/GradeSheetPublicPage";

import { LoginPage } from "../pages/auth";
import { MainPage } from "../pages/Main";
import { AttendancePage } from "../pages/admin/attendance";
import { DocumentViewer, DocumentViewerTest } from "../pages/admin/documents";
import UserListPage from "../pages/Users/UserList";
import { FacultyStudentsPage } from "../pages/faculty/students";

import ClassroomPage from "../pages/Classroom/ClassroomPage";
import SubjectsPage from "../pages/Subjects/SubjectsPage";
import {
    StudentDashboardPage,
    StudentTodosPage,
    StudentRecordsPage,
    StudentActivityPage,
    StudentActivitiesPage,
} from "../pages/student";

const authRoutes = [{ path: "/login", component: LoginPage }];

const adminRoutes = [
    { path: "/admin-dashboard", title: "Dashboard", component: DashboardPage },
    { path: "/admin-schoolyear", component: SYPage },
    { path: "/admin-schoolyear/:id", component: SYDetails },
    { path: "/admin-students", component: StudentPage },
    { path: "/admin-faculties", component: FacultyPage },
    { path: "/admin/employees", component: EmployeePage },
    { path: "/admin/attendance", component: AttendancePage },
    { path: "/admin-settings", component: SettingsPage },
    { path: "/admin-subjects", component: SubjectPage },
    { path: "/admin-grade-approval", component: GradeApprovalPage },
];

const facultyRoutes = [
    { path: "/classroom", component: ClassroomPage },
    { path: "/subjects", component: SubjectsPage },
    { path: "/classroom-details/:id", component: ClassroomDetails },
    { path: "/archive", component: ArchiveClassroomPage },
    {
        path: "/classroom-details/submission/:id",
        component: ClassworkSubmission,
    },
    { path: "/questions", component: QuestionPage },
    { path: "/quizzes", component: QuizListPage },
    { path: "/create-quiz", component: SingleQuizOnly },
    { path: "/document-viewer", component: DocumentViewer },
    { path: "/document-viewer-test", component: DocumentViewerTest },
    { path: "/groups", component: GroupPage },
    { path: "/users", component: UserListPage },
    { path: "/students", component: FacultyStudentsPage },
];

const studentRoutes = [
    { path: "/student-dashboard", component: StudentDashboardPage },
    { path: "/student-todos", component: StudentTodosPage },
     { path: "/student-activities", component: StudentActivitiesPage },
    { path: "/student-activities/:id", component: StudentActivityPage },
    { path: "/academic-records", component: StudentRecordsPage },
    { path: "/classroom", component: ClassroomPage },
    { path: "/classroom-details/:id", component: ClassroomDetails },
    { path: "/archive", component: ArchiveClassroomPage },
    {
        path: "/classroom-details/submission/:id",
        component: ClassworkSubmission,
    },
];

const noLayoutRoutes = [
    { path: "/error", component: Pages404 },
    { path: "/404", component: Pages404 },
    { path: "/", component: MainPage },
    { path: "/class-record/share/:token", component: GradeSheetPublicPage },
];

export {
    noLayoutRoutes,
    authRoutes,
    adminRoutes,
    facultyRoutes,
    studentRoutes,
};
