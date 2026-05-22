require('dotenv').config();
console.log("Checking API Key:", process.env.GEMINI_API_KEY ? "Key Loaded!" : "KEY IS MISSING!");
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static('public'));

// Initialize the Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/api/analyze', async (req, res) => {
    const { resume, jobDescription } = req.body;

    const prompt = `
    You are an expert ATS (Applicant Tracking System). Analyze this resume against the job description.
    Job Description: ${jobDescription || "General Software Engineering Role"}
    Resume Text: ${resume}

    Respond strictly with a JSON object in this exact format, with no markdown formatting or extra text:
    {
      "score": number (0-100),
      "decision": "SELECT" or "REJECT" (Select if score > 75),
      "strengths": ["string", "string"],
      "missingKeywords": ["string", "string"],
      "suggestions": "string (1 paragraph of actionable advice)"
    }
    `;

    try {
        // We use gemini-1.5-flash as it is the fastest and best for this type of task
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash",
            generationConfig: { responseMimeType: "application/json" } // Forces strict JSON output
        });

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        
        // Parse the JSON and send it to your beautiful frontend
        const jsonResult = JSON.parse(responseText);
        res.json(jsonResult);

    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ error: "Failed to analyze resume" });
    }
});

// Only listen locally. Vercel will handle routing in production.
if (process.env.NODE_ENV !== 'production') {
    app.listen(3000, () => console.log('Gemini Server running on port 3000'));
}

// Export the app for Vercel
module.exports = app;