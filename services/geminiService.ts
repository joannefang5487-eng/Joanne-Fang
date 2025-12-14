import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Meal, MacroNutrients } from "../types";

// Define the expected JSON schema for the AI response
const nutrientSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    foodName: { type: Type.STRING, description: "A short, descriptive name of the food identified." },
    description: { type: Type.STRING, description: "A brief 1-sentence description of the meal." },
    calories: { type: Type.INTEGER, description: "Estimated total calories." },
    protein: { type: Type.INTEGER, description: "Estimated protein in grams." },
    carbs: { type: Type.INTEGER, description: "Estimated carbohydrates in grams." },
    fats: { type: Type.INTEGER, description: "Estimated fats in grams." },
    fiber: { type: Type.INTEGER, description: "Estimated fiber in grams." },
  },
  required: ["foodName", "calories", "protein", "carbs", "fats", "fiber"],
};

export const analyzeFoodImage = async (base64Image: string): Promise<Partial<Meal>> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Remove data URL prefix if present for the API call
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg", // Assuming JPEG for simplicity, or detect from string
              data: base64Data,
            },
          },
          {
            text: "Analyze this food image. Identify the meal and estimate its nutritional content (Calories, Protein, Carbs, Fats, Fiber). Be as accurate as possible with the estimation based on standard portion sizes visible.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: nutrientSchema,
        systemInstruction: "You are an expert nutritionist AI. Your goal is to accurately estimate nutrition from food photos.",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);

    return {
      name: data.foodName,
      aiAnalysis: data.description,
      macros: {
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fats: data.fats,
        fiber: data.fiber || 0,
      },
    };
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
