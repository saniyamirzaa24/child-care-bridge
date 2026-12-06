import Child from "../models/Child.js";
import Appointment from "../models/Appointment.js";
import Order from "../models/Order.js";
import Screening from "../models/Screening.js";
import Notification from "../models/Notification.js";

export const getDashboard = async (req, res) => {
    try {
        const userId = req.user._id;
        const isAdmin = req.user?.role === "admin";
        const parentFilter = isAdmin ? {} : { parent: userId };

        const childrenCount = await Child.countDocuments(parentFilter);

        const upcomingAppointments = await Appointment.countDocuments({
            ...parentFilter,
            status: {
                $in: ["pending", "confirmed"],
            },
            $or: [
                { appointmentDate: { $gte: new Date() } },
                { date: { $gte: new Date() } },
            ],
        });

        const completedAppointments = await Appointment.countDocuments({
            ...parentFilter,
            status: "completed",
        });

        const ordersCount = await Order.countDocuments(
            isAdmin ? {} : { userId: userId }
        );

        const screeningsCount = await Screening.countDocuments(parentFilter);

        let unreadNotifications = 0;
        try {
            unreadNotifications = await Notification.countDocuments({
                userId: userId,
                read: false,
            });
        } catch {
            unreadNotifications = 0;
        }

        res.json({
            success: true,
            data: {
                childrenCount,
                upcomingAppointments,
                completedAppointments,
                ordersCount,
                screeningsCount,
                unreadNotifications,
            },
        });
    } catch (error) {
        console.error("Dashboard stats error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics",
        });
    }
};