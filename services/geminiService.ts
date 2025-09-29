
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";

// This is a mock implementation for demonstration purposes.
// In a real application, you would remove the mock and ensure process.env.API_KEY is set.
const MOCK_API = true; 

const mockGeminiResponse = (): Promise<GenerateContentResponse> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const randomCount = Math.floor(Math.random() * (350 - 50 + 1)) + 50;
            const confidence = Math.random() * (0.99 - 0.88) + 0.88;
            const responseText = JSON.stringify({ count: randomCount, confidence: parseFloat(confidence.toFixed(2)) });
            
            // This structure mimics the real GenerateContentResponse object
            const mockResponse = {
                text: responseText,
                // you can add other properties like candidates if needed for more complex mocks
            } as unknown as GenerateContentResponse;

            resolve(mockResponse);
        }, 2500); // Simulate network delay
    });
};


export const getHeadcountFromImage = async (base64Image: string, mimeType: string): Promise<{ count: number; confidence: number }> => {
    
    if (MOCK_API || !process.env.API_KEY) {
        const mockResponse = await mockGeminiResponse();
        try {
            return JSON.parse(mockResponse.text);
        } catch (e) {
            throw new Error("Failed to parse headcount from mock response.");
        }
    }

    // Actual implementation
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    const imagePart = {
        inlineData: { data: base64Image, mimeType },
    };
    
    const prompt = "Count the number of distinct human heads in this image. Provide the output in a strict JSON format with two keys: 'count' (an integer for the total number of people) and 'confidence' (a float from 0.0 to 1.0 indicating your certainty).";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, { text: prompt }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        count: { type: Type.INTEGER },
                        confidence: { type: Type.NUMBER }
                    },
                }
            }
        });

        const result = JSON.parse(response.text);
        return {
            count: result.count || 0,
            confidence: result.confidence || 0,
        };
    } catch (_error) {
        throw new Error("Failed to get headcount from Gemini API.");
    }
};
