import crypto from "crypto";

import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

import {
    sendOrderInvoiceEmail,
} from "../services/emailService.js";

// ======================================================
// GENERATE ORDER NUMBER
// ======================================================

const generateOrderNumber =
    () => {
        const date =
            new Date()
                .toISOString()
                .slice(0, 10)
                .replace(/-/g, "");

        const random =
            crypto
                .randomBytes(3)
                .toString("hex")
                .toUpperCase();

        return `CB-${date}-${random}`;
    };

// ======================================================
// GET MY ORDERS
// GET /api/orders/my
// ======================================================

export const getMyOrders =
    async (req, res) => {
        try {
            const orders =
                await Order.find({
                    userId:
                        req.user._id,
                })
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            return res.status(200).json({
                success: true,
                count: orders.length,
                orders,
            });
        } catch (error) {
            console.error(
                "GET MY ORDERS ERROR:",
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    error.message,
            });
        }
    };

// ======================================================
// GET ORDER BY ID
// GET /api/orders/:id
// ======================================================

export const getOrderById =
    async (req, res) => {
        try {
            const order =
                await Order.findOne({
                    _id:
                        req.params.id,

                    userId:
                        req.user._id,
                });

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Order not found.",
                });
            }

            return res.status(200).json({
                success: true,
                order,
            });
        } catch (error) {
            console.error(
                "GET ORDER ERROR:",
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    error.message,
            });
        }
    };

// ======================================================
// CHECKOUT / FAKE PAYMENT
// POST /api/orders/checkout
// ======================================================

export const checkout =
    async (req, res) => {
        try {

            const {
                paymentMethod =
                    "demo_upi",

                deliveryAddress,
            } = req.body;

            // ==================================================
            // VALIDATE PAYMENT METHOD
            // ==================================================

            if (
                ![
                    "demo_upi",
                    "demo_card",
                    "demo_cod",
                ].includes(
                    paymentMethod
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid demo payment method.",
                });
            }

            // ==================================================
            // VALIDATE DELIVERY ADDRESS
            // ==================================================

            if (
                !deliveryAddress?.fullName ||
                !deliveryAddress?.mobile ||
                !deliveryAddress?.addressLine ||
                !deliveryAddress?.city ||
                !deliveryAddress?.state ||
                !deliveryAddress?.pincode
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Complete delivery address is required.",
                });
            }

            // ==================================================
            // GET CART
            // ==================================================

            const cart =
                await Cart.findOne({
                    user:
                        req.user._id,
                });

            if (
                !cart ||
                !cart.items ||
                cart.items.length === 0
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Your cart is empty.",
                });
            }

            // ==================================================
            // VALIDATE STOCK
            // ==================================================

            const orderItems = [];

            let subtotal = 0;

            for (
                const cartItem
                of cart.items
            ) {

                const product =
                    await Product.findOne({
                        _id:
                            cartItem.product,

                        isPublished:
                            true,
                    }).populate(
                        "category",
                        "name"
                    );

                if (!product) {
                    return res.status(400).json({
                        success: false,
                        message:
                            `${cartItem.name} is no longer available.`,
                    });
                }

                if (
                    product.stock <
                    cartItem.quantity
                ) {
                    return res.status(400).json({
                        success: false,
                        message:
                            `${product.name} has only ${product.stock} item(s) available.`,
                    });
                }

                const itemTotal =
                    product.price *
                    cartItem.quantity;

                subtotal += itemTotal;

                orderItems.push({
                    productId:
                        product._id,

                    name:
                        product.name,

                    image:
                        product.images?.[0] ||
                        "",

                    quantity:
                        cartItem.quantity,

                    price:
                        product.price,

                    category:
                        product.category?.name ||
                        "",
                });
            }

            // ==================================================
            // DELIVERY
            // ==================================================

            const deliveryCharge = 0;

            const total =
                subtotal +
                deliveryCharge;

            // ==================================================
            // CREATE ORDER
            // ==================================================

            const orderNumber =
                generateOrderNumber();

            const invoiceNumber =
                `INV-${orderNumber}`;

            const paymentId =
                `DEMO-PAY-${Date.now()}`;

            const order =
                await Order.create({
                    userId:
                        req.user._id,

                    orderNumber,

                    items:
                        orderItems,

                    subtotal,

                    deliveryCharge,

                    total,

                    paymentMethod,

                    paymentStatus:
                        "paid",

                    paymentId,

                    deliveryAddress,

                    status:
                        "placed",

                    invoiceNumber,

                    emailSent:
                        false,
                });

            // ==================================================
            // REDUCE STOCK
            // ==================================================

            for (
                const item
                of cart.items
            ) {

                await Product.findByIdAndUpdate(
                    item.product,
                    {
                        $inc: {
                            stock:
                                -item.quantity,
                        },
                    }
                );
            }

            // ==================================================
            // CLEAR CART
            // ==================================================

            cart.items = [];

            cart.subtotal = 0;

            cart.totalItems = 0;

            await cart.save();

            // ==================================================
            // GET USER
            // ==================================================

            const user =
                await User.findById(
                    req.user._id
                );

            // ==================================================
            // SEND INVOICE EMAIL
            // ==================================================

            let emailSent = false;

            if (!user) {

                console.warn(
                    "ORDER EMAIL: User not found."
                );

            } else if (!user.email) {

                console.warn(
                    "ORDER EMAIL: User has no email address."
                );

            } else {

                console.log(
                    "========================================"
                );

                console.log(
                    "ORDER EMAIL"
                );

                console.log(
                    `User ID: ${user._id}`
                );

                console.log(
                    `Parent Email: ${user.email}`
                );

                console.log(
                    `Order Number: ${order.orderNumber}`
                );

                console.log(
                    "========================================"
                );

                try {

                    emailSent =
                        await sendOrderInvoiceEmail({
                            to:
                                user.email,

                            customerName:
                                deliveryAddress.fullName,

                            order,
                        });

                    if (emailSent) {

                        order.emailSent =
                            true;

                        order.emailSentAt =
                            new Date();

                        await order.save();

                        console.log(
                            `Invoice email marked as sent for ${user.email}`
                        );
                    }

                } catch (emailError) {

                    console.error(
                        "ORDER EMAIL ERROR:",
                        emailError
                    );

                    console.error(
                        "EMAIL ERROR MESSAGE:",
                        emailError.message
                    );
                }
            }

            // ==================================================
            // RESPONSE
            // ==================================================

            return res.status(201).json({

                success: true,

                message:
                    "Payment successful. Order placed successfully.",

                paymentSuccessful:
                    true,

                emailSent,

                order,
            });

        } catch (error) {

            console.error(
                "CHECKOUT ERROR:",
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    error.message,
            });
        }
    };

// ======================================================
// ADMIN ORDER STATUS
// PUT /api/orders/:id/status
// ======================================================

export const updateOrderStatus =
    async (req, res) => {

        try {

            const {
                status,
            } = req.body;

            const allowed = [
                "placed",
                "confirmed",
                "packed",
                "shipped",
                "delivered",
                "cancelled",
            ];

            if (
                !allowed.includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid order status.",
                });
            }

            const order =
                await Order.findByIdAndUpdate(
                    req.params.id,
                    {
                        status,
                    },
                    {
                        new: true,
                    }
                );

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Order not found.",
                });
            }

            return res.status(200).json({
                success: true,
                message:
                    "Order status updated.",
                order,
            });

        } catch (error) {

            console.error(
                "UPDATE ORDER STATUS ERROR:",
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    error.message,
            });
        }
    };

export default {
    getMyOrders,
    getOrderById,
    checkout,
    updateOrderStatus,
};