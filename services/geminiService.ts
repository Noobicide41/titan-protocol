import { GoogleGenAI } from "@google/genai";

export const getTacticalAnalysis = async (wave: number, money: number, squadSize: number): Promise<string> => {
  if (!process.env.API_KEY) return "AI Offline: Missing API Key.";

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Context: The user is playing "Titan Protocol: Vanguard", a sci-fi tactical auto-battler.
        Current State: Wave ${wave}, Resources: ${money}, Squad Size: ${squadSize}.
        Task: Provide a short, 1-sentence tactical "glitch" style message or tip for the commander. 
        Style: Cyberpunk, military, urgent.
      `,
    });
    return response.text || "Connection Interrupted...";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Tactical Analysis Failed.";
  }
};
