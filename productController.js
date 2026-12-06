import Product from "../models/Product.js";
import Category from "../models/Category.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_API_KEY =
    process.env.GEMINI_API_KEY;

const GEMINI_MODEL =
    process.env.GEMINI_MODEL ||
    "gemini-3.6-flash";

const ai = GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: GEMINI_API_KEY,
    })
    : null;

/*
=========================================================
GET ALL PRODUCTS
GET /api/products
ADMIN
=========================================================
*/

export const getProducts = async (req, res) => {
    try {
        const products = await Product.find({})
            .populate("category", "name slug")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
        });
    } catch (error) {
        console.error("Get products error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
GET PUBLISHED PRODUCTS
GET /api/products/published

PARENT SHOP
=========================================================
*/

export const getPublishedProducts = async (
    req,
    res
) => {
    try {
        const {
            category,
            search,
            minPrice,
            maxPrice,
            featured,
        } = req.query;

        const filter = {
            isPublished: true,
            stock: { $gt: 0 },
        };

        /*
        Category filter
        */

        if (category) {
            const categoryDoc =
                await Category.findOne({
                    $or: [
                        { _id: category },
                        { slug: category },
                    ],
                    isActive: true,
                });

            if (categoryDoc) {
                filter.category =
                    categoryDoc._id;
            }
        }

        /*
        Search
        */

        if (search) {
            filter.$text = {
                $search: search,
            };
        }

        /*
        Price
        */

        if (
            minPrice !== undefined ||
            maxPrice !== undefined
        ) {
            filter.price = {};

            if (minPrice !== undefined) {
                filter.price.$gte =
                    Number(minPrice);
            }

            if (maxPrice !== undefined) {
                filter.price.$lte =
                    Number(maxPrice);
            }
        }

        /*
        Featured
        */

        if (featured === "true") {
            filter.isFeatured = true;
        }

        const products =
            await Product.find(filter)
                .populate(
                    "category",
                    "name slug"
                )
                .sort({
                    isFeatured: -1,
                    createdAt: -1,
                });

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
        });
    } catch (error) {
        console.error(
            "Get published products error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
GET SINGLE PUBLISHED PRODUCT
GET /api/products/:id
=========================================================
*/

export const getProductById = async (
    req,
    res
) => {
    try {
        const product =
            await Product.findOne({
                _id: req.params.id,
                isPublished: true,
            }).populate(
                "category",
                "name slug description"
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message:
                    "Product not found or not approved.",
            });
        }

        return res.status(200).json({
            success: true,
            product,
        });
    } catch (error) {
        console.error(
            "Get product error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
CREATE PRODUCT
POST /api/products

ADMIN
=========================================================
*/

export const createProduct = async (
    req,
    res
) => {
    try {
        const productData = {
            ...req.body,

            isPublished: false,

            source:
                req.body.source ||
                "admin",
        };

        const product =
            await Product.create(
                productData
            );

        const populatedProduct =
            await Product.findById(
                product._id
            ).populate(
                "category",
                "name slug"
            );

        return res.status(201).json({
            success: true,
            message:
                "Product created successfully. Waiting for admin approval.",
            product: populatedProduct,
        });
    } catch (error) {
        console.error(
            "Create product error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
APPROVE PRODUCT
PUT /api/products/:id/approve
=========================================================
*/

export const approveProduct = async (
    req,
    res
) => {
    try {
        const product =
            await Product.findByIdAndUpdate(
                req.params.id,
                {
                    isPublished: true,
                },
                {
                    new: true,
                    runValidators: true,
                }
            ).populate(
                "category",
                "name slug"
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Product approved successfully",
            product,
        });
    } catch (error) {
        console.error(
            "Approve product error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
UNPUBLISH PRODUCT
PUT /api/products/:id/unpublish
=========================================================
*/

export const unpublishProduct = async (
    req,
    res
) => {
    try {
        const product =
            await Product.findByIdAndUpdate(
                req.params.id,
                {
                    isPublished: false,
                },
                {
                    new: true,
                    runValidators: true,
                }
            ).populate(
                "category",
                "name slug"
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Product unpublished successfully",
            product,
        });
    } catch (error) {
        console.error(
            "Unpublish product error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
DELETE PRODUCT
DELETE /api/products/:id
=========================================================
*/

export const deleteProduct = async (
    req,
    res
) => {
    try {
        const product =
            await Product.findByIdAndDelete(
                req.params.id
            );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Product deleted successfully",
        });
    } catch (error) {
        console.error(
            "Delete product error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/*
=========================================================
AI PRODUCT RECOMMENDATION
POST /api/products/ai-recommend

GEMINI
=========================================================
*/

export const getAIProductRecommendations =
    async (req, res) => {
        try {
            const {
                concern,
                age,
                developmentArea,
            } = req.body;

            if (!GEMINI_API_KEY || !ai) {
                return res.status(503).json({
                    success: false,
                    message:
                        "Gemini API key is not configured.",
                });
            }

            const products =
                await Product.find({
                    isPublished: true,
                    stock: { $gt: 0 },
                })
                    .populate(
                        "category",
                        "name"
                    )
                    .limit(100)
                    .lean();

            if (!products.length) {
                return res.status(200).json({
                    success: true,
                    recommendations: [],
                    message:
                        "No approved products are currently available.",
                });
            }

            const productData =
                products.map(
                    (product) => ({
                        id:
                            product._id.toString(),

                        name:
                            product.name,

                        category:
                            product.category?.name ||
                            "",

                        description:
                            product.description ||
                            "",

                        age:
                            product.ageRecommendation ||
                            "",

                        diseaseTags:
                            product.diseaseTags ||
                            [],

                        benefits:
                            product.benefits ||
                            [],

                        price:
                            product.price,
                    })
                );

            const prompt = `
You are CareBridge AI's product recommendation assistant.

Recommend products ONLY from the supplied approved product list.

Child age:
${age || "Not provided"}

Development area:
${developmentArea || "Not provided"}

Parent concern:
${concern || "Not provided"}

Approved products:
${JSON.stringify(productData)}

Return JSON only:

{
  "recommendations": [
    {
      "productId": "exact product id",
      "reason": "short parent-friendly reason"
    }
  ]
}

Rules:
- Never invent products.
- Never invent product IDs.
- Recommend at most 5 products.
- Prefer products relevant to the development area.
- Do not diagnose any condition.
- This is educational product guidance only.
`;

            const response =
                await ai.models.generateContent({
                    model: GEMINI_MODEL,
                    contents: prompt,
                    config: {
                        responseMimeType:
                            "application/json",

                        responseSchema: {
                            type: "object",

                            properties: {
                                recommendations: {
                                    type: "array",

                                    items: {
                                        type:
                                            "object",

                                        properties: {
                                            productId: {
                                                type:
                                                    "string",
                                            },

                                            reason: {
                                                type:
                                                    "string",
                                            },
                                        },

                                        required: [
                                            "productId",
                                            "reason",
                                        ],
                                    },
                                },
                            },

                            required: [
                                "recommendations",
                            ],
                        },
                    },
                });

            let result;

            try {
                result =
                    JSON.parse(
                        response.text
                    );
            } catch {
                return res.status(502).json({
                    success: false,
                    message:
                        "Gemini returned invalid recommendation data.",
                });
            }

            const allowedIds =
                new Set(
                    products.map(
                        (p) =>
                            p._id.toString()
                    )
                );

            const recommendations =
                (
                    result.recommendations ||
                    []
                )
                    .filter(
                        (item) =>
                            allowedIds.has(
                                item.productId
                            )
                    )
                    .slice(0, 5)
                    .map((item) => {
                        const product =
                            products.find(
                                (p) =>
                                    p._id.toString() ===
                                    item.productId
                            );

                        return {
                            product,
                            reason:
                                item.reason,
                        };
                    });

            return res.status(200).json({
                success: true,
                recommendations,
            });
        } catch (error) {
            console.error(
                "AI PRODUCT RECOMMENDATION ERROR:",
                error
            );

            return res.status(502).json({
                success: false,
                message:
                    error?.message ||
                    "Gemini product recommendation failed.",
            });
        }
    };

export default {
    getProducts,
    getPublishedProducts,
    getProductById,
    createProduct,
    approveProduct,
    unpublishProduct,
    deleteProduct,
    getAIProductRecommendations,
};