import { GoogleGenAI } from "@google/genai";
import { AuditReport } from "../types.ts";

export async function analyzeDatasetForFairness(csvData: string, mapping?: any): Promise<AuditReport> {
  // Use Gemini to act as our analysis engine for this SaaS prototype
  // This must be called from the frontend/client-side so the injected key is available
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const mappingInfo = mapping 
    ? `\nThe user has mapped the following schema:\nTarget: ${mapping.target}\nPrediction: ${mapping.prediction}\nSensitive Attributes: ${mapping.sensitiveAttrs.join(', ')}\nPlease structure your analysis focusing tightly on these columns.`
    : '';

  const prompt = `
  You are the backend engine for "FairSight AI", a premium Fairness Intelligence Platform.
  I am providing you with a sample CSV dataset and the model predictions (or just sample features of a dataset).
  I need you to perform a simulated AI fairness audit using principles similar to Fairlearn and AI Fairness 360.
  ${mappingInfo}
  
  Please analyze the dataset and return a comprehensive JSON report matching this TypeScript interface exactly:
  
  export interface AuditReport {
    overallScore: number; // 0 to 100
    riskLevel: 'Low' | 'Medium' | 'High';
    riskDescription: string;
    metrics: {
      score: number;
      disparateImpact: number;
      equalizedOdds: number;
      demographicParity: number;
    };
    featureBiases: {
      feature: string;
      importance: number; // 0 to 1
      biasContribution: number; // 0 to 1
    }[];
    recommendations: {
        id: string;
        title: string;
        description: string;
        type: 'reweighing' | 'threshold' | 'removal';
        estimatedImpact: {
          fairnessDelta: number; // e.g. +12
          accuracyDelta: number; // e.g. -2.5
        };
    }[];
    timeline: {
        version: string;
        date: string;
        fairnessScore: number;
        accuracy: number;
    }[];
  }

  For the timeline, generate sensible historical data showing improvement or degradation over 4-5 model versions leading up to today.
  Return ONLY the raw JSON object. Do not wrap in markdown tags like \`\`\`json.
  
  Dataset preview:
  ${csvData.substring(0, 5000)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    let text = response.text || "{}";
    
    // Strip markdown code blocks if the model wrapped the JSON
    if (text.startsWith("```")) {
      text = text.replace(/^```(json)?\n?/i, '').replace(/\n?```$/i, '');
    }

    return JSON.parse(text) as AuditReport;
  } catch (error) {
    console.error("Failed to analyze dataset", error);
    throw new Error("Fairness analysis failed: " + (error instanceof Error ? error.message : String(error)));
  }
}
