const express = require("express");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

// POST /api/ai/generate-description
router.post("/generate-description", protect, async (req, res) => {
  try {
    const { title, category, condition, details } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        message: "Title is required to generate a description"
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "AI description generator is not configured on the server"
      });
    }

    const prompt = `Write a short, appealing product description (2-4 sentences) for a listing on a university student marketplace called CampusCart.
Item title: ${title}
Category: ${category || "not specified"}
Condition: ${condition || "not specified"}
${details ? `Extra details from the seller: ${details}` : ""}

Write only the description text, with no headings, labels, or quotation marks.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        }),
        signal: AbortSignal.timeout(15000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        message: "Failed to generate description",
        error: data.error?.message || "AI service error"
      });
    }

    const description = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!description) {
      return res.status(502).json({
        message: "AI service returned an empty description"
      });
    }

    res.status(200).json({ description });
  } catch (error) {
    res.status(500).json({
      message: "Failed to generate description",
      error: error.message
    });
  }
});

module.exports = router;
