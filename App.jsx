import { Routes, Route } from "react-router-dom";

// ======================================================
// PUBLIC PAGES
// ======================================================

import Home from "./pages/Home/Home";
import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import About from "./pages/About/About";
import Learning from "./pages/Learning/Learning";
import Shop from "./pages/Shop/Shop";
import Community from "./pages/Community/Community";
import ParentProgress from "./pages/ParentProgress/ParentProgress";
import AdminChildren from "./pages/AdminChildren/AdminChildren";
import AdminChildProfile from "./pages/AdminChildProfile/AdminChildProfile";
import PublicDoctorProfile from "./pages/ProfessionalDetails/ProfessionalDetails";
import AdminVerification from "./pages/AdminVerification/AdminVerification";
import FloatingChatbot from "./components/FloatingChatbot/FloatingChatbot";
// ======================================================
// PROFESSIONAL DASHBOARDS / PAGES
// ======================================================

// -------------------------
// Therapist
// -------------------------

import TherapistDashboard from "./pages/TherapistDashboard/TherapistDashboard";
import MyTherapies from "./pages/TherapistDashboard/MyTherapies";
import TherapyRequests from "./pages/TherapistDashboard/TherapyRequests";
import Therapists from "./pages/Therapists/Therapists";

// -------------------------
// Doctor
// -------------------------

import DoctorDashboard from "./pages/DoctorDashboard/DoctorDashboard";
import Doctor from "./pages/Doctor/Doctor";

// -------------------------
// Caregiver
// -------------------------

import CaregiverDashboard from "./pages/CaregiverDashboard/CaregiverDashboard";

// -------------------------
// Healthcare
// -------------------------

import HealthcareDashboard from "./pages/HealthcareDashboard/HealthcareDashboard";

// ======================================================
// PARENT PROFESSIONAL PAGES
// ======================================================

import ParentTherapists from "./pages/ParentDashboard/ParentTherapists";
import ParentDoctors from "./pages/ParentDashboard/ParentDoctors";
import ProfessionalDetails from "./pages/ParentDashboard/ProfessionalDetails";
import BookAppointment from "./pages/ParentDashboard/BookAppointment";
import AIProfessionalRecommendations from "./pages/ParentDashboard/AIProfessionalRecommendations";
import ParentAppointments from "./pages/ParentDashboard/ParentAppointments";

// ======================================================
// PARENT DASHBOARD
// ======================================================

import ParentDashboard from "./pages/ParentDashboard/ParentDashboard";

// ======================================================
// CHILD PAGES
// ======================================================

import ChildProfile from "./pages/ChildProfile/ChildProfile";
import CreateChild from "./pages/ChildProfile/CreateChild";
import ParentRoute from "./components/ParentRoute/ParentRoute";

// ======================================================
// ADMIN PAGES
// ======================================================

// -------------------------
// Admin Dashboard
// -------------------------

import AdminDashboard from "./pages/Admin/AdminDashboard";

// -------------------------
// Admin User Management
// -------------------------

import AdminUserManagement from "./pages/AdminUserManagement/AdminUserManagement";

// -------------------------
// Admin Parent Management
// -------------------------

import AdminParents from "./pages/AdminParents/AdminParents";
import AdminParentDetails from "./pages/AdminParents/AdminParentDetails";
import AdminParentEdit from "./pages/AdminParents/AdminParentEdit";
import AdminParentActivity from "./pages/AdminParents/AdminParentActivity";

// -------------------------
// Admin AI Product Approval & Core Modules
// -------------------------

import AIProductApproval from "./pages/Admin/AIProductApproval";
import AdminUsers from "./pages/Admin/AdminUsers";
import AdminProfessionals from "./pages/Admin/AdminProfessionals";
import AdminProducts from "./pages/Admin/AdminProducts";
import AdminOrders from "./pages/Admin/AdminOrders";
import AdminAppointments from "./pages/Admin/AdminAppointments";
import AdminDonations from "./pages/Admin/AdminDonations";
import AdminReports from "./pages/Admin/AdminReports";
import AdminSubmodule from "./pages/Admin/AdminSubmodule";

const ParentOrPublicLearning = () => {
    const userRaw = localStorage.getItem("ccb_user") || localStorage.getItem("user");
    const token = localStorage.getItem("ccb_token") || localStorage.getItem("token");
    let role = "";
    try {
        role = userRaw ? JSON.parse(userRaw)?.role : "";
    } catch {}
    if (token && role === "parent") {
        return <ParentDashboard />;
    }
    return <Learning />;
};

const ParentOrPublicCommunity = () => {
    const userRaw = localStorage.getItem("ccb_user") || localStorage.getItem("user");
    const token = localStorage.getItem("ccb_token") || localStorage.getItem("token");
    let role = "";
    try {
        role = userRaw ? JSON.parse(userRaw)?.role : "";
    } catch {}
    if (token && role === "parent") {
        return <ParentDashboard />;
    }
    return <Community />;
};

// ======================================================
// APP
// ======================================================

function App() {
    return (
        <>
        <Routes>

            {/* ==================================================
                PUBLIC ROUTES
            ================================================== */}

            {/* Home */}
            <Route
                path="/"
                element={<Home />}
            />

            {/* Login */}
            <Route
                path="/login"
                element={<Login />}
            />

            {/* Register */}
            <Route
                path="/register"
                element={<Register />}
            />

            {/* About */}
            <Route
                path="/about"
                element={<About />}
            />

            {/* Learning Center */}
            <Route
                path="/learning"
                element={<ParentOrPublicLearning />}
            />

            {/* Public Shop */}
            <Route
                path="/products"
                element={<Shop />}
            />

            {/* Community */}
            <Route
                path="/community"
                element={<ParentOrPublicCommunity />}
            />
<Route path="/Doctor" element={<Doctor />} />
<Route path="/doctors" element={<Doctor />} />
<Route path="/doctor" element={<Doctor />} />

            {/* ==================================================
                DOCTOR DASHBOARD
            ================================================== */}

            <Route
                path="/doctor-dashboard"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/verification"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/appointments"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/patients"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/children"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/schedule"
                element={<DoctorDashboard />}
            />

            <Route
                path="/doctor-dashboard/profile"
                element={<DoctorDashboard />}
            />


            {/* ==================================================
                PARENT PROFESSIONAL PAGES
            ================================================== */}

            {/* --------------------------------------------------
                Parent can view therapists
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/therapists"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent can view doctors
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/doctors"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent can view professional details
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/professional/:type/:id"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent can book an appointment
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/book-appointment/:type/:id"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                AI professional recommendations
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/ai-professionals"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent appointments
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/appointments"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />


            {/* ==================================================
                PARENT DASHBOARD
            ================================================== */}

            {/* --------------------------------------------------
                Main Parent Dashboard
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Profile
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/profile"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Progress
            -------------------------------------------------- */}

            <Route
                path="/progress"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />
            <Route
                path="/parent-dashboard/progress"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />
            <Route
                path="/parent-dashboard/learning"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />
            <Route
                path="/parent-dashboard/community"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />
            <Route
                path="/admin/children"
                element={<AdminChildren />}
            />

            <Route
                path="/admin/children/:id"
                element={<AdminChildProfile />}
            />

            {/* --------------------------------------------------
                AI Screening
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/ai-screening"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Shop
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/shop"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Cart
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/cart"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Checkout
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/checkout"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Orders
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/orders"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Parent Order Details
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/orders/:id"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                CareBridge AI Chatbot
            -------------------------------------------------- */}

            <Route
                path="/parent-dashboard/chatbot"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />


            {/* ==================================================
                APPOINTMENTS
            ================================================== */}

            <Route
                path="/appointments"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />


            {/* ==================================================
                THERAPIST ROUTES
            ================================================== */}

            {/* --------------------------------------------------
                Therapist Listing
            -------------------------------------------------- */}

            <Route
                path="/therapists"
                element={<Therapists />}
            />

            {/* --------------------------------------------------
                Therapist Dashboard
            -------------------------------------------------- */}

            <Route
                path="/therapist-dashboard"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/verification"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/appointments"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/requests"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/children"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/therapy-plans"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/sessions"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/progress"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/products"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/schedule"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/profile"
                element={<TherapistDashboard />}
            />

            <Route
                path="/therapist-dashboard/therapies"
                element={<MyTherapies />}
            />


            {/* ==================================================
                CAREGIVER DASHBOARD
            ================================================== */}

            <Route
                path="/caregiver-dashboard"
                element={<CaregiverDashboard />}
            />


            {/* ==================================================
                HEALTHCARE DASHBOARD
            ================================================== */}

            <Route
                path="/healthcare-dashboard"
                element={<HealthcareDashboard />}
            />


            {/* ==================================================
                CHILD ROUTES
            ================================================== */}

            {/* --------------------------------------------------
                View Child Profile
            -------------------------------------------------- */}

            <Route
                path="/children/:childId"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />

            {/* --------------------------------------------------
                Create New Child
            -------------------------------------------------- */}

            <Route
                path="/children/new"
                element={<ParentRoute><ParentDashboard /></ParentRoute>}
            />


            {/* ==================================================
                ADMIN DASHBOARD
            ================================================== */}

            {/* --------------------------------------------------
                Main Admin Dashboard
            -------------------------------------------------- */}

            <Route
                path="/admin-dashboard"
                element={<AdminDashboard />}
            />
            <Route
                path="/admin"
                element={<AdminDashboard />}
            />

            {/* --------------------------------------------------
                Verification & Professionals
            -------------------------------------------------- */}
            <Route
                path="/admin/verification"
                element={<AdminVerification />}
            />
            <Route
                path="/admin-dashboard/verification"
                element={<AdminVerification />}
            />
            <Route
                path="/admin/professionals"
                element={<AdminProfessionals />}
            />

            {/* ==================================================
                ADMIN USER MANAGEMENT
            ================================================== */}

            <Route
                path="/admin/users"
                element={<AdminUsers />}
            />

            {/* ==================================================
                ADMIN PARENT MANAGEMENT
            ================================================== */}

            <Route
                path="/admin/parents"
                element={<AdminParents />}
            />
            <Route
                path="/admin/parents/:id/edit"
                element={<AdminParentEdit />}
            />
            <Route
                path="/admin/parents/:id/activity"
                element={<AdminParentActivity />}
            />
            <Route
                path="/admin/parents/:id"
                element={<AdminParentDetails />}
            />

            {/* ==================================================
                ADMIN PRODUCTS & INVENTORY
            ================================================== */}

            <Route
                path="/admin/products"
                element={<AdminProducts />}
            />
            <Route
                path="/admin/inventory"
                element={<AdminProducts />}
            />

            {/* ==================================================
                ADMIN ORDERS & APPOINTMENTS
            ================================================== */}

            <Route
                path="/admin/orders"
                element={<AdminOrders />}
            />
            <Route
                path="/admin/appointments"
                element={<AdminAppointments />}
            />

            {/* ==================================================
                ADMIN DONATIONS & PHILANTHROPY
            ================================================== */}

            <Route
                path="/admin/donations"
                element={<AdminDonations />}
            />

            {/* ==================================================
                ADMIN REPORTS & ANALYTICS
            ================================================== */}

            <Route
                path="/admin/reports"
                element={<AdminReports />}
            />
            <Route
                path="/admin/analytics"
                element={<AdminReports />}
            />

            {/* ==================================================
                ADMIN AI PRODUCT APPROVAL
            ================================================== */}

            <Route
                path="/admin/ai-products"
                element={<AIProductApproval />}
            />

            {/* ==================================================
                ADMIN SECONDARY MODULES (Zero Broken Links)
            ================================================== */}

            <Route
                path="/admin/categories"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/payments"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/invoices"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/learning"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/community"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/ngos"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/used-marketplace"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/reviews"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/notifications"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/coupons"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/banners"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/support"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/audit-logs"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/admin-users"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/permissions"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/locations"
                element={<AdminSubmodule />}
            />
            <Route
                path="/admin/settings"
                element={<AdminSubmodule />}
            />


            {/* ==================================================
                END OF ROUTES
            ================================================== */}

        </Routes>
        <FloatingChatbot />
        </>
    );
}

export default App;