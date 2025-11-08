import { GoogleGenAI, Modality } from "@google/genai";
import { AspectRatio } from '../types';

// --- Configuration ---

const layoutInstructions: Record<AspectRatio, string> = {
    '16:9': 'The main subject of the image must be positioned on the left side. The headline and subheadline text must be placed on the right side, seamlessly integrated into the environment.',
    '9:16': 'The main subject of the image must be in the upper half of the frame. The headline and subheadline text must be placed in the lower half of the frame, seamlessly integrated into the environment.',
    '1:1': 'The main subject of the image must be in the upper half of the frame. The headline and subheadline text must be placed in the lower half of the frame, seamlessly integrated into the environment.'
};

// --- Key Validation and Provider Detection ---

export type ApiProvider = 'gemini' | 'openai' | null;

const isGeminiKey = async (apiKey: string): Promise<boolean> => {
    try {
        const ai = new GoogleGenAI({ apiKey });
        await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: 'hello',
        });
        return true;
    } catch (error) {
        return false;
    }
};

const isOpenAIKey = async (apiKey: string): Promise<boolean> => {
    // O pacote 'openai' não está sendo resolvido no ambiente de build.
    // Retornamos false para desabilitar temporariamente o provedor OpenAI.
    return false;
};

export const testApiKey = async (apiKey: string): Promise<{ isValid: boolean, provider: ApiProvider }> => {
    if (!apiKey) return { isValid: false, provider: null };

    if (await isGeminiKey(apiKey)) {
        return { isValid: true, provider: 'gemini' };
    }
    
    // Tentativa de validação OpenAI desabilitada devido a erro de compilação persistente.
    // if (await isOpenAIKey(apiKey)) {
    //     return { isValid: true, provider: 'openai' };
    // }

    return { isValid: false, provider: null };
};

// --- Utility Functions ---

const dataUrlToGeminiPart = (dataUrl: string) => {
    const parts = dataUrl.split(',');
    const mimeType = parts[0].split(':')[1].split(';')[0];
    const base64Data = parts[1];
    return {
        inlineData: {
            mimeType,
            data: base64Data,
        },
    };
};

// --- Gemini Implementation (Existing Logic) ---

const generateThumbnailGemini = async (
    prompt: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    aspectRatio: AspectRatio,
    apiKey: string,
): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey });

    const fullPrompt = `
    **Primary Goal:** Generate a visually stunning, cinematic YouTube thumbnail. Aspect ratio: ${aspectRatio}.

    **Image Content Requirements:**
    1.  **Visuals:** Create the scene based on this description: "${prompt}".
    2.  **Text:** Render the following text directly onto the image:
        - Headline: "${headline}"
        - Subheadline: "${subheadline}"

    **Text Style & Placement:**
    -   **Style:** ${textStylePrompt}
    -   **Layout:** ${layoutInstructions[aspectRatio]}
    -   The text must be perfectly legible, integrated naturally into the scene (respecting light, perspective), and kept far from image edges.

    **--- CRITICAL RULES - NON-NEGOTIABLE ---**
    -   **ABSOLUTE ACCURACY:** The text rendered on the image MUST be an EXACT, character-for-character match to the provided headline and subheadline.
    -   **NO MODIFICATIONS:** Do NOT add, remove, or alter any character. Do NOT add accents or any other diacritical marks unless they are explicitly in the text provided above.
    -   **NO TRANSLATION:** Do NOT translate the text. Render it exactly as provided in its original language.
    -   **STRICTLY FORBIDDEN:** The final image must NEVER contain any text other than the exact headline and subheadline provided above.
    -   DO NOT render any part of these instructions.
    -   DO NOT add any extra words, watermarks, logos, image tags, or random characters.
    -   DO NOT render any of these characters unless they are explicitly part of the headline or subheadline: #, $, %, &, *, (, ).
    -   The image must be completely clean and contain ONLY the requested scene and text.
    `;

    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: fullPrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: aspectRatio,
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error("Nenhuma imagem foi gerada pelo Gemini.");
        }
    } catch (error) {
        console.error("Error generating image with Gemini:", error);
        throw new Error("Falha ao gerar a thumbnail usando Gemini. Verifique seu prompt e se a chave de API é válida.");
    }
};

const addTextToImageGemini = async (
    baseImageSrc: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    apiKey: string,
    aspectRatio: AspectRatio,
): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey });

    const fullPrompt = `
    **Primary Goal:** Add professionally designed text to the provided image to create a stunning YouTube thumbnail.

    **Image Content:**
    - The user has provided the background image. You MUST NOT change, alter, distort, or replace the provided background image. Your only task is to add text on top of it.

    **Text to Add:**
    - Headline: "${headline}"
    - Subheadline: "${subheadline}"

    **Text Style & Placement:**
    -   **Style:** ${textStylePrompt}
    -   **Layout:** ${layoutInstructions[aspectRatio]}

    **--- CRITICAL RULES - NON-NEGOTIABLE ---**
    -   **ABSOLUTE ACCURACY:** The text rendered on the image MUST be an EXACT, character-for-character match to the provided headline and subheadline.
    -   **NO MODIFICATIONS:** Do NOT add, remove, or alter any character. Do NOT add accents or any other diacritical marks unless they are explicitly in the text provided above.
    -   **NO TRANSLATION:** Do NOT translate the text. Render it exactly as provided in its original language.
    -   **STRICTLY FORBIDDEN:** The final image must NEVER contain any text other than the exact headline and subheadline provided above.
    -   DO NOT render any part of these instructions.
    -   DO NOT add any extra words, watermarks, logos, image tags, or random characters.
    -   DO NOT render any of these characters unless they are explicitly part of the headline or subheadline: #, $, %, &, *, (, ).
    `;

    try {
        const imagePart = dataUrlToGeminiPart(baseImageSrc);
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    imagePart,
                    { text: fullPrompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const candidate = response.candidates?.[0];
        if (candidate && candidate.content && candidate.content.parts) {
            for (const part of candidate.content.parts) {
                if (part.inlineData) {
                    const base64ImageBytes = part.inlineData.data;
                    const mimeType = part.inlineData.mimeType;
                    return `data:${mimeType};base64,${base64ImageBytes}`;
                }
            }
        }
        throw new Error("Nenhuma imagem foi retornada pelo modelo de edição Gemini.");

    } catch (error) {
        console.error("Error adding text to image with Gemini:", error);
        throw new Error("Falha ao adicionar texto à imagem usando Gemini. Verifique seu prompt e se a chave de API é válida.");
    }
};


// --- OpenAI Implementation (Disabled) ---

const generateThumbnailOpenAI = async (
    prompt: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    aspectRatio: AspectRatio,
    apiKey: string,
): Promise<string> => {
    throw new Error("O provedor OpenAI está temporariamente indisponível devido a um erro de dependência no ambiente de build. Por favor, use o provedor Gemini.");
};

const addTextToImageOpenAI = async (
    baseImageSrc: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    apiKey: string,
    aspectRatio: AspectRatio,
): Promise<string> => {
    throw new Error("O provedor OpenAI está temporariamente indisponível.");
};


// --- Public API Routing ---

export const generateThumbnail = async (
    prompt: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    aspectRatio: AspectRatio,
    apiKey: string,
    provider: ApiProvider,
): Promise<string> => {
    if (!apiKey || !provider) {
      throw new Error("Chave de API ausente ou inválida. Por favor, configure sua chave de API paga nas configurações.");
    }
    
    if (provider === 'gemini') {
        return generateThumbnailGemini(prompt, headline, subheadline, textStylePrompt, aspectRatio, apiKey);
    } else if (provider === 'openai') {
        return generateThumbnailOpenAI(prompt, headline, subheadline, textStylePrompt, aspectRatio, apiKey);
    } else {
        throw new Error("Provedor de API não suportado para geração de thumbnails.");
    }
};

export const compositeImageWithLogo = (baseImageSrc: string, logoSrc: string): Promise<string> => {
    // A composição de logo é feita no cliente (Canvas API), então é independente do provedor de IA.
    return new Promise((resolve, reject) => {
        const baseImage = new Image();
        const logoImage = new Image();
        
        baseImage.crossOrigin = "anonymous";
        logoImage.crossOrigin = "anonymous";
        
        let loadedImages = 0;
        const onImageLoad = () => {
            loadedImages++;
            if (loadedImages === 2) {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error("Não foi possível obter o contexto do canvas"));
                    return;
                }

                canvas.width = baseImage.width;
                canvas.height = baseImage.height;

                ctx.drawImage(baseImage, 0, 0);

                const padding = canvas.width * 0.025; 
                const logoMaxWidth = canvas.width * 0.15;
                const logoMaxHeight = canvas.height * 0.15;

                let logoWidth = logoImage.width;
                let logoHeight = logoImage.height;
                
                const ratio = logoWidth / logoHeight;

                if (logoWidth > logoMaxWidth) {
                    logoWidth = logoMaxWidth;
                    logoHeight = logoWidth / ratio;
                }
                if (logoHeight > logoMaxHeight) {
                    logoHeight = logoMaxHeight;
                    logoWidth = logoHeight * ratio;
                }

                const x = canvas.width - logoWidth - padding;
                const y = canvas.height - logoHeight - padding;
                
                ctx.drawImage(logoImage, x, y, logoWidth, logoHeight);
                resolve(canvas.toDataURL('image/jpeg', 0.9));
            }
        };

        baseImage.onload = onImageLoad;
        logoImage.onload = onImageLoad;

        baseImage.onerror = () => reject(new Error("Falha ao carregar a imagem base."));
        logoImage.onerror = () => reject(new Error("Falha ao carregar a imagem do logo."));
        
        baseImage.src = baseImageSrc;
        logoImage.src = logoSrc;
    });
};

export const addTextToImage = async (
    baseImageSrc: string,
    headline: string,
    subheadline: string,
    textStylePrompt: string,
    apiKey: string,
    aspectRatio: AspectRatio,
    provider: ApiProvider,
): Promise<string> => {
    if (!apiKey || !provider) {
      throw new Error("Chave de API ausente ou inválida.");
    }
    
    if (provider === 'gemini') {
        return addTextToImageGemini(baseImageSrc, headline, subheadline, textStylePrompt, apiKey, aspectRatio);
    } else if (provider === 'openai') {
        return addTextToImageOpenAI(baseImageSrc, headline, subheadline, textStylePrompt, apiKey, aspectRatio);
    } else {
        throw new Error("Provedor de API não suportado para composição de texto.");
    }
};