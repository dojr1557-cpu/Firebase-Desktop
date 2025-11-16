import { GoogleGenerativeAI as GoogleGenerativeAI_Internal, Part } from "@google/generative-ai";
import type { PipeRun, Structure, MaterialTakeoffResult, CostEstimate, LibraryMaterial, CurbDefinition } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("Gemini API key not found. Please set the API_KEY environment variable.");
}

const genAI = new GoogleGenerativeAI_Internal(API_KEY!);

const calculateVolumePerLF = (def: Partial<CurbDefinition>): number => {
    const d = def.dimensions;
    if (!d) return 0;
    const toFt = (val?: number) => (val || 0) / 12;
    let volumeInCF = 0;

    if (def.profileType === 'gutter' && d.gutterWidth && d.height && d.width && d.gutterHeight) {
        const curbWidth = toFt(d.width) - toFt(d.gutterWidth);
        const backArea = curbWidth * toFt(d.height);
        const gutterArea = toFt(d.gutterWidth) * toFt(d.gutterHeight);
        const slopeRise = d.gutterSlopeRatio ? toFt(d.gutterWidth) / d.gutterSlopeRatio : 0;
        const slopeArea = 0.5 * toFt(d.gutterWidth) * slopeRise;
        volumeInCF = backArea + gutterArea + slopeArea;
    } else if (d.topWidth && d.width && d.height) {
        const avgWidth = (toFt(d.width) + toFt(d.topWidth)) / 2;
        volumeInCF = avgWidth * toFt(d.height);
    } else if (d.width && d.height) {
        volumeInCF = toFt(d.width) * toFt(d.height);
    }
    
    return volumeInCF / 27;
};

export const processQueryWithGemini = async (query: string, pipeRuns: PipeRun[]): Promise<{ answer: string, data: any }> => {
    if (!API_KEY) throw new Error("API key is not configured.");
    
    const pipeDataSummary = JSON.stringify(pipeRuns.map(p => ({
        item: p.item,
        material: p.material,
        type: p.type,
        size: p.size,
        length: p.length,
        avg_depth: p.trench_depth_avg?.toFixed(2)
    })), null, 2);

    const prompt = `You are an AI assistant for a civil engineering takeoff tool. Given the following pipe run data and a user\'s question, provide a concise and helpful answer.\\n\\nPipe Data:\\n${pipeDataSummary}\\n\\nUser Question: \\"${query}\\"\\n\\nAnswer the question based *only* on the provided data.\\n`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    
    return {
        answer: text,
        data: {} // Placeholder for more structured data if needed
    };
};

export const generateScenarioWithGemini = async (query: string, pipeRuns: PipeRun[]): Promise<PipeRun[]> => {
    if (!API_KEY) throw new Error("API key is not configured.");

    const systemInstruction = `You are an expert civil engineering estimator AI. Your task is to modify a given set of pipe run data based on a user\'s request to create a "what-if" scenario.\n- You will be given the current project data as a JSON array of objects.\n- You will be given a user\'s request for a change.\n- Your response MUST be ONLY the complete, modified JSON array of pipe run objects.\n- Do NOT include any explanatory text, markdown formatting, or anything other than the JSON array.\n- For any pipe whose \'material\' or \'size\' you change, you MUST set its \'od\' (outer diameter) property to null so the application can recalculate it.\n- Preserve all other properties and pipes that are not affected by the user\'s request.\n- Ensure the output is a valid JSON array.`;
    
    const prompt = `\\nHere is the current pipe data:\\n${JSON.stringify(pipeRuns, null, 2)}\\n\\nHere is the user\'s scenario request:\\n\\"${query}\\"\\n\\nPlease generate the new, complete pipe data as a JSON array based on this request.\\n`;

    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-pro",
        systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
        generationConfig: {
            responseMimeType: "application/json",
        }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    try {
        const modifiedData = JSON.parse(text.trim());
        if (!Array.isArray(modifiedData)) {
            throw new Error("AI did not return a valid JSON array for the scenario.");
        }
        return modifiedData as PipeRun[];
    } catch (e) {
        console.error("Failed to parse Gemini scenario response:", text);
        throw new Error("The AI returned scenario data in an unexpected format. Please try rephrasing your request.");
    }
};

export const parseNaturalLanguagePipe = async (text: string): Promise<Partial<PipeRun> & { startStructureName?: string; endStructureName?: string; }> => {
    if (!API_KEY) throw new Error("API key is not configured.");

    const systemInstruction = `You are a parsing AI for a civil engineering app. Your task is to extract pipe run information from a user\'s natural language input.\n- You will be given a text string from the user.\n- Your response MUST be ONLY a single JSON object containing the extracted properties.\n- The properties to extract are: \'length\' (number), \'size\' (string, just the number), \'material\' (string, e.g., "RCP", "PVC"), \'startStructureName\' (string), and \'endStructureName\' (string).\n- Extract the structure names from phrases like "from MH-1 to CB-2".\n- Do not include any extra text or markdown formatting.`;

    const prompt = `\\nUser input: \\"${text}\\"\\n\\nParse the user input and return the corresponding JSON object.\\n`;
    
    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
        generationConfig: {
            responseMimeType: "application/json",
        }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const responseText = response.text();

    try {
        return JSON.parse(responseText.trim());
    } catch (e) {
        console.error("Failed to parse Gemini natural language response:", responseText);
        throw new Error("The AI could not understand the input. Please try a different phrasing.");
    }
};

export const parseNaturalLanguagePipeFromStructure = async (text: string, startStructureName: string): Promise<Partial<PipeRun> & { endStructureName?: string; }> => {
    if (!API_KEY) throw new Error("API key is not configured.");

    const systemInstruction = `You are a parsing AI for a civil engineering app. A user is editing a structure named \\"${startStructureName}\\" and wants to add a pipe connected to it. Your task is to extract pipe run information from their natural language input.\n- The starting structure is always \\"${startStructureName}\\"\n- Your response MUST be ONLY a single JSON object containing the extracted properties for the new pipe.\n- The properties to extract are: \'length\' (number), \'size\' (string, just the number), \'material\' (string, e.g., "RCP", "PVC"), and \'endStructureName\' (string).\n- Extract the end structure name from phrases like "to CB-2".\n- Do not include any extra text or markdown formatting.`;

    const prompt = `\\nUser input: \\"${text}\\"\\n\\nParse the user input and return the corresponding JSON object.\\n`;

    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
        generationConfig: {
            responseMimeType: "application/json",
        }
    });
    
    const result = await model.generateContent(prompt);
    const response = result.response;
    const responseText = response.text();

    try {
        return JSON.parse(responseText.trim());
    } catch (e) {
        console.error("Failed to parse Gemini natural language response:", responseText);
        throw new Error("The AI could not understand the input. Please try a different phrasing.");
    }
};


export const detectPipeRunAnomaly = async (pipe: PipeRun, allPipes: PipeRun[]): Promise<string | null> => {
    if (!API_KEY || allPipes.length < 2) return null;

    const contextPipes = allPipes.filter(p => p.item !== pipe.item && p.type === pipe.type);
    if (contextPipes.length < 1) return null;

    const prompt = `\\nYou are an AI assistant for a civil engineering takeoff application. Your job is to find potential data entry errors by detecting anomalies.\\n\\nI am editing a pipe run. Here is its data:\\n${JSON.stringify(pipe, null, 2)}\\n\\nHere is the data for all other pipe runs of the same service type (${pipe.type}) in this project for context:\\n${JSON.stringify(contextPipes, null, 2)}\\n\\nPlease analyze the pipe I\'m editing. Check for anomalies compared to the other pipes. For example:\\n- Is the trench depth significantly shallower or deeper than the average?\\n- Is the slope negative for a gravity system (like storm or sanitary sewer)?\\n- Is the pipe size or material unusual for this type of service?\\n\\nIf you find a plausible anomaly, describe it in a single, friendly sentence starting with "Suggestion:". If you find nothing unusual, return an empty response.\\n`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const response = result.response;
    const suggestion = response.text().trim();
    
    return suggestion.startsWith("Suggestion:") ? suggestion : null;
};

export const getCostSavingSuggestions = async (materials: MaterialTakeoffResult, costEstimate: CostEstimate): Promise<string> => {
    if (!API_KEY) throw new Error("API key is not configured.");

    const prompt = `\\nYou are an expert civil engineering estimator AI. You will be provided with a summary of a project\'s material takeoff and cost estimate. Your task is to provide actionable cost-saving suggestions.\\n\\nHere is the Material Takeoff Summary:\\n${JSON.stringify(materials, null, 2)}\\n\\nHere is the Cost Estimate Summary:\\n${JSON.stringify(costEstimate, null, 2)}\\n\\nBased on this data, please provide 2-3 specific, actionable cost-saving suggestions. For example, you could suggest alternative pipe materials that might be cheaper for certain depths, or ways to optimize backfill that could reduce costs. Present your suggestions as a bulleted list.\\n`;
    
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    const result = await model.generateContent(prompt);
    const response = result.response;

    return response.text().trim();
};


export const getSmartSnapPoint = async (imageDataUrl: string): Promise<{ x: number, y: number } | null> => {
    if (!API_KEY) {
        console.warn("Smart Snap disabled: API key not configured.");
        return null;
    }

    const imagePart: Part = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: imageDataUrl.split(',')[1],
      },
    };

    const systemInstruction = `You are an expert computer vision assistant for a construction takeoff tool. Your task is to find a single, most likely "snap point" in the provided image crop. A snap point can be a corner, an endpoint of a line, the center of a circle, or an intersection of lines.\n- You will be given a small image crop from a construction plan.\n- Your response MUST be ONLY a single JSON object with \'x\' and \'y\' coordinates of the snap point relative to the top-left of the image.\n- If no obvious snap point is found, return a JSON object with \'x\' and \'y\' set to null.\n- Prioritize points near the center of the image.`;
    
    const promptParts: Part[] = [
        imagePart,
        { text: "Find the most prominent snap point in this image. Respond with JSON." },
    ];

    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash", 
            systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
            generationConfig: {
                responseMimeType: "application/json",
            }
        });
        
        const result = await model.generateContent(promptParts);
        const response = result.response;
        const text = response.text().trim();

        const parsed = JSON.parse(text);
        if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
            return parsed;
        }
        return null;

    } catch (e) {
        console.error("Smart Snap API call failed:", e);
        return null;
    }
};

export const extractPipesFromDrawing = async (imageDataUrl: string): Promise<Partial<PipeRun>[]> => {
    if (!API_KEY) {
        throw new Error("AI analysis is disabled: API key is not configured.");
    }

    const imagePart: Part = {
      inlineData: {
        mimeType: 'image/png',
        data: imageDataUrl.split(',')[1],
      },
    };
    
    const systemInstruction = `You are an expert AI assistant for civil engineering takeoffs. Your task is to analyze snippets of construction drawings and extract utility pipe run data with high accuracy. You must only respond with the structured JSON data as requested.`;

    const textPart: Part = { 
        text: `Analyze the provided engineering plan drawing. Identify every utility pipe run shown. For each pipe run, extract the following details from the text labels on the drawing:\n1. \`length\`: The length of the pipe in feet.\n2. \`size\`: The nominal diameter of the pipe in inches (as a string, e.g., '12').\n3. \`material\`: The pipe material abbreviation (e.g., 'RCP', 'PVC', 'DIP').\n4. \`description\`: A brief description including start and end points if identifiable (e.g., 'From CB-1 to MH-2').\nReturn the findings as a JSON array of objects. If no pipes are found, return an empty array.`
    };

    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-pro", // Using a more powerful model for better accuracy
            systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
            generationConfig: {
                responseMimeType: "application/json",
            }
        });
        
        const result = await model.generateContent([imagePart, textPart]);
        const response = result.response;
        const text = response.text().trim();
        
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
            return parsed;
        }
        return [];

    } catch (e) {
        console.error("AI Drawing Extraction API call failed:", e);
        throw new Error("The AI failed to analyze the drawing. The selection may be unclear or contain no recognizable pipe data.");
    }
};

export const parseNaturalLanguageMaterial = async (
    text: string, 
    materialType: 'aggregate' | 'riprap' | 'curb'
): Promise<Partial<LibraryMaterial>> => {
    if (!API_KEY) throw new Error("API key is not configured.");

    let systemInstruction = `You are a parsing AI for a civil engineering app. Your task is to extract material information from a user\'s natural language input. Your response MUST be ONLY a single JSON object containing the extracted properties. Do not include any extra text or markdown formatting.`;
    
    if (materialType === 'aggregate' || materialType === 'riprap') {
        systemInstruction += `\\nThe properties to extract are: \'name\' (string) and \'unitWeight\' (number, in tons per cubic yard). For example, if the user enters "ODOT #304, 1.6 tons/cy", you should return { "name": "ODOT #304", "unitWeight": 1.6 }.`;
    } else { // materialType === 'curb'
        systemInstruction += `\\nThe properties to extract are: \'name\' (string) and \'dimensions\' (object with height, width, topWidth, gutterWidth, gutterHeight - all numbers in inches). For example, "ODOT Type 2 curb and gutter, 30in wide, 18in high, 24in gutter" should be parsed accordingly.`;
    }
    
    const prompt = `User input: \\"${text}\\"\\n\\nParse the user input and return the corresponding JSON object.`;

    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        systemInstruction: { role: "system", parts: [{ text: systemInstruction }] },
        generationConfig: {
            responseMimeType: "application/json",
        }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const responseText = response.text();

    try {
        const parsed = JSON.parse(responseText.trim());
        if (materialType === 'curb' && parsed.dimensions) {
            const tempCurbDef = { dimensions: parsed.dimensions, profileType: 'custom' } as Partial<CurbDefinition>;
            parsed.volumePerLF = calculateVolumePerLF(tempCurbDef);
        }
        return parsed;
    } catch (e) {
        console.error("Failed to parse Gemini NL " + materialType + " response:", responseText);
        throw new Error("The AI could not understand the input. Please try a different phrasing.");
    }
};
