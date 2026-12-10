// Validates req.body against the zod schema. Returns the first error message on failure.
// (In zod v4, errors live in err.issues; the old err.errors no longer exists)
export const validate = schema => async (req, res, next) => {
    try {
        req.body = await schema.parseAsync(req.body ?? {});
        next();
    } catch (err) {
        const message = err?.issues?.[0]?.message || "Invalid request data";
        return res
            .status(400)
            .json({ success: false, statusCode: 400, message, errors: [] });
    }
};
