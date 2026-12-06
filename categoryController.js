import Category from "../models/Category.js";

/*
=========================================================
GET ALL CATEGORIES
GET /api/categories
=========================================================
*/

export const getCategories = async (req, res) => {
    try {
        const categories = await Category.find({
            isActive: true,
        }).sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: categories.length,
            data: categories,
        });
    } catch (error) {
        console.error("GET CATEGORIES ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
        });
    }
};

/*
=========================================================
GET CATEGORY BY ID
GET /api/categories/:id
=========================================================
*/

export const getCategoryById = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: category,
        });
    } catch (error) {
        console.error("GET CATEGORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch category",
        });
    }
};

/*
=========================================================
CREATE CATEGORY
POST /api/categories

ADMIN ONLY
=========================================================
*/

export const createCategory = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            icon,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Category name is required",
            });
        }

        const finalSlug =
            slug ||
            name
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "");

        const existingCategory = await Category.findOne({
            $or: [
                { name: name.trim() },
                { slug: finalSlug },
            ],
        });

        if (existingCategory) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }

        const category = await Category.create({
            name: name.trim(),
            slug: finalSlug,
            description: description || "",
            icon: icon || "",
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: category,
        });
    } catch (error) {
        console.error("CREATE CATEGORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create category",
        });
    }
};

/*
=========================================================
UPDATE CATEGORY
PUT /api/categories/:id

ADMIN ONLY
=========================================================
*/

export const updateCategory = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            icon,
            isActive,
        } = req.body;

        const category = await Category.findById(
            req.params.id
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        if (name !== undefined) {
            category.name = name.trim();
        }

        if (slug !== undefined) {
            category.slug = slug
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "");
        }

        if (description !== undefined) {
            category.description = description;
        }

        if (icon !== undefined) {
            category.icon = icon;
        }

        if (isActive !== undefined) {
            category.isActive = isActive;
        }

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: category,
        });
    } catch (error) {
        console.error("UPDATE CATEGORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update category",
        });
    }
};

export default {
    getCategories,
    getCategoryById,
    createCategory,
    updateCategory,
};