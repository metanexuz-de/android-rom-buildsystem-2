
import { GoogleGenAI } from "@google/genai";
import { BuildConfig } from "../types";

// Initialize GoogleGenAI strictly using process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateBuildLogStream = async (config: BuildConfig, onChunk: (text: string) => void) => {
  const prompt = `
    Simulate a detailed, realistic Android 10 build log for the Motorola Moto G5S Plus (Sanders - XT1805).
    The user is building a ROM named "${config.firmwareName}".
    Vendor Repo: ${config.vendor.url} (Branch: ${config.vendor.branch})
    Device Repo: ${config.device.url} (Branch: ${config.device.branch})
    Kernel Repo: ${config.kernel.url} (Branch: ${config.kernel.branch})
    Android Source: ${config.android.url} (Branch: ${config.android.branch})

    Include technical steps like:
    1. Initializing build environment (repo init, repo sync).
    2. Setting up build variables (lunch sanders-userdebug).
    3. Compiling kernel (Image.gz-dtb).
    4. Compiling hardware abstraction layers (HALs).
    5. Building system, vendor, and boot images.
    6. Signing the package.
    
    Make it look like a real Linux terminal output with timestamps and GCC/Clang messages. 
    Use a mix of standard output and warning messages.
    Keep it technical and slightly rapid. Stop after about 50 lines of unique log data.
  `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
      }
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        onChunk(chunk.text);
      }
    }
  } catch (error) {
    console.error("Error generating build logs:", error);
    onChunk("[ERROR] Failed to connect to build orchestrator. Check your network connectivity.");
  }
};

export const getTerminalResponse = async (command: string, history: string[]): Promise<string> => {
  const prompt = `
    You are an Ubuntu 20.04 LTS terminal inside an Android Build Server environment for 'sanders' (Motorola G5S Plus).
    User entered the command: "${command}"
    Previous context: ${history.slice(-5).join('\n')}
    
    Respond like a real bash terminal. 
    If it's 'ls', show directories like 'out/', 'kernel/', 'vendor/', 'device/', 'manifests/'.
    If it's 'top' or 'htop', show CPU usage and make processes.
    If it's 'make' or 'mka', mention that a build is either in progress or needs configuration.
    If the command is unknown, give the standard bash error.
    Keep the response concise and strictly text-based terminal output.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    // response.text is a property, not a method
    return response.text || "Command not found.";
  } catch (error) {
    return "Error executing command in remote environment.";
  }
};
