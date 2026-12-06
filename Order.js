import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },

        name: {
            type: String,
            required: true,
        },

        image: {
            type: String,
            default: "",
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        category: {
            type: String,
            default: "",
        },
    },
    {
        _id: false,
    }
);

const orderSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        orderNumber: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },

        items: {
            type: [orderItemSchema],
            required: true,
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        deliveryCharge: {
            type: Number,
            default: 0,
        },

        total: {
            type: Number,
            required: true,
            min: 0,
        },

        /*
        ==============================================
        PAYMENT
        ==============================================
        */

        paymentMethod: {
            type: String,
            enum: [
                "demo_upi",
                "demo_card",
                "demo_cod",
            ],
            default: "demo_upi",
        },

        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
            ],
            default: "pending",
        },

        paymentId: {
            type: String,
            default: "",
        },

        /*
        ==============================================
        DELIVERY
        ==============================================
        */

        deliveryAddress: {
            fullName: {
                type: String,
                default: "",
            },

            mobile: {
                type: String,
                default: "",
            },

            addressLine: {
                type: String,
                default: "",
            },

            city: {
                type: String,
                default: "",
            },

            state: {
                type: String,
                default: "",
            },

            pincode: {
                type: String,
                default: "",
            },
        },

        /*
        ==============================================
        ORDER STATUS
        ==============================================
        */

        status: {
            type: String,
            enum: [
                "placed",
                "confirmed",
                "packed",
                "shipped",
                "delivered",
                "cancelled",
            ],
            default: "placed",
        },

        /*
        ==============================================
        EMAIL / INVOICE
        ==============================================
        */

        invoiceNumber: {
            type: String,
            default: "",
        },

        emailSent: {
            type: Boolean,
            default: false,
        },

        emailSentAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const Order =
    mongoose.models.Order ||
    mongoose.model("Order", orderSchema);

export default Order;