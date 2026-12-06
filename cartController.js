import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

/*
=====================================================
GET CART
GET /api/cart
=====================================================
*/

export const getCart = async (
    req,
    res
) => {
    try {
        const cart =
            await Cart.findOne({
                user: req.user._id,
            }).populate({
                path: "items.product",
                populate: {
                    path: "category",
                    select:
                        "name slug icon",
                },
            });

        if (!cart) {
            return res.status(200).json({
                success: true,
                cart: {
                    _id: null,
                    user: req.user._id,
                    items: [],
                },
            });
        }

        return res.status(200).json({
            success: true,
            cart,
        });
    } catch (error) {
        console.error(
            "Get cart error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to load cart.",
        });
    }
};

/*
=====================================================
ADD TO CART
POST /api/cart
=====================================================
*/

export const addToCart = async (
    req,
    res
) => {
    try {
        const {
            productId,
            quantity = 1,
        } = req.body;

        if (!productId) {
            return res.status(400).json({
                success: false,
                message:
                    "Product ID is required.",
            });
        }

        const product =
            await Product.findById(
                productId
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message:
                    "Product not found.",
            });
        }

        /*
        =============================================
        CHECK PRODUCT PUBLISHED
        =============================================
        */

        if (
            product.isPublished === false
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "This product is not available.",
            });
        }

        /*
        =============================================
        CHECK STOCK
        =============================================
        */

        if (
            product.stock !== undefined &&
            Number(product.stock) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "This product is out of stock.",
            });
        }

        /*
        =============================================
        FIND USER CART
        =============================================
        */

        let cart =
            await Cart.findOne({
                user: req.user._id,
            });

        /*
        =============================================
        CREATE CART
        =============================================
        */

        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: [
                    {
                        product:
                            productId,
                        quantity:
                            Number(
                                quantity
                            ),
                    },
                ],
            });

            await cart.save();

            await cart.populate({
                path: "items.product",
                populate: {
                    path: "category",
                    select:
                        "name slug icon",
                },
            });

            return res.status(201).json({
                success: true,
                message:
                    "Product added to cart.",
                cart,
            });
        }

        /*
        =============================================
        CHECK EXISTING PRODUCT
        =============================================
        */

        const existingItem =
            cart.items.find(
                (item) =>
                    item.product.toString() ===
                    productId.toString()
            );

        if (existingItem) {
            const newQuantity =
                existingItem.quantity +
                Number(quantity);

            /*
            =========================================
            CHECK STOCK AGAINST NEW QUANTITY
            =========================================
            */

            if (
                product.stock !== undefined &&
                newQuantity >
                    Number(product.stock)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        `Only ${product.stock} item(s) available in stock.`,
                });
            }

            existingItem.quantity =
                newQuantity;
        } else {
            /*
            =========================================
            NEW CART ITEM
            =========================================
            */

            if (
                product.stock !== undefined &&
                Number(quantity) >
                    Number(product.stock)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        `Only ${product.stock} item(s) available in stock.`,
                });
            }

            cart.items.push({
                product:
                    productId,
                quantity:
                    Number(quantity),
            });
        }

        await cart.save();

        await cart.populate({
            path: "items.product",
            populate: {
                path: "category",
                select:
                    "name slug icon",
            },
        });

        return res.status(200).json({
            success: true,
            message:
                "Product added to cart.",
            cart,
        });
    } catch (error) {
        console.error(
            "Add to cart error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to add product to cart.",
        });
    }
};

/*
=====================================================
UPDATE CART ITEM
PUT /api/cart/:productId
=====================================================
*/

export const updateCartItem = async (
    req,
    res
) => {
    try {
        const {
            productId,
        } = req.params;

        const {
            quantity,
        } = req.body;

        if (
            quantity === undefined ||
            Number(quantity) < 1
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Quantity must be at least 1.",
            });
        }

        const cart =
            await Cart.findOne({
                user: req.user._id,
            });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message:
                    "Cart not found.",
            });
        }

        const item =
            cart.items.find(
                (cartItem) =>
                    cartItem.product.toString() ===
                    productId.toString()
            );

        if (!item) {
            return res.status(404).json({
                success: false,
                message:
                    "Product not found in cart.",
            });
        }

        const product =
            await Product.findById(
                productId
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message:
                    "Product not found.",
            });
        }

        if (
            product.stock !== undefined &&
            Number(quantity) >
                Number(product.stock)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    `Only ${product.stock} item(s) available in stock.`,
            });
        }

        item.quantity =
            Number(quantity);

        await cart.save();

        await cart.populate({
            path: "items.product",
            populate: {
                path: "category",
                select:
                    "name slug icon",
            },
        });

        return res.status(200).json({
            success: true,
            message:
                "Cart updated.",
            cart,
        });
    } catch (error) {
        console.error(
            "Update cart error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to update cart.",
        });
    }
};

/*
=====================================================
REMOVE CART ITEM
DELETE /api/cart/:productId
=====================================================
*/

export const removeFromCart = async (
    req,
    res
) => {
    try {
        const {
            productId,
        } = req.params;

        const cart =
            await Cart.findOne({
                user: req.user._id,
            });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message:
                    "Cart not found.",
            });
        }

        cart.items =
            cart.items.filter(
                (item) =>
                    item.product.toString() !==
                    productId.toString()
            );

        await cart.save();

        await cart.populate({
            path: "items.product",
            populate: {
                path: "category",
                select:
                    "name slug icon",
            },
        });

        return res.status(200).json({
            success: true,
            message:
                "Product removed from cart.",
            cart,
        });
    } catch (error) {
        console.error(
            "Remove cart error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to remove product.",
        });
    }
};

/*
=====================================================
CLEAR CART
DELETE /api/cart
=====================================================
*/

export const clearCart = async (
    req,
    res
) => {
    try {
        const cart =
            await Cart.findOne({
                user: req.user._id,
            });

        if (!cart) {
            return res.status(200).json({
                success: true,
                message:
                    "Cart is already empty.",
            });
        }

        cart.items = [];

        await cart.save();

        return res.status(200).json({
            success: true,
            message:
                "Cart cleared.",
            cart,
        });
    } catch (error) {
        console.error(
            "Clear cart error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to clear cart.",
        });
    }
};