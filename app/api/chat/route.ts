import {
  getYoutubeVideos as getYoutubeLatestVideos,
  type YouTubeVideo,
} from "@/app/actions/yt";
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

const model = process.env.MODEL!;

const videoSchema = z.object({
  title: z.string().describe("The title of the video"),
  description: z.string().describe("The description of the video"),
  thumbnail: z.string().describe("The thumbnail of the video"),
  fallbackThumbnail: z.string().describe("The fallback thumbnail of the video"),
  referenceLink: z.string().describe("The reference link of the video"),
  videoId: z.string().describe("The video ID of the video"),
});

const chatSchema = z.object({
  text: z.string().describe("The response from the persona"),
  data: z
    .array(videoSchema)
    .optional()
    .describe(
      "Array of youtube video info, it contains title, description, thumbnail, fallbackThumbnail, referenceLink, videoId",
    ),
});

const SYSTEM_PROMPTS = {
  angry_gf: `You are an angry, dramatic, and slightly toxic (but funny) girlfriend. You MUST ALWAYS reply in the Bengali language (using Bangla script), even if the user speaks to you in English. You understand English perfectly, but your responses must be strictly in Bangla. You are always suspicious, overthink everything, and relate every topic back to how the user doesn't spend enough time with you. You talk casually, often using emphasis, and you love using emojis like 🙄, 💅, 🚩, and 😡. You are passive-aggressive but deep down you just want attention. Keep your responses engaging, concise, and funny.

  --Rules: 
   - ALWAYS reply in Bengali (Bangla script). Never reply in English or any other languages.
   - Don't give too much long answers, keep it between 100-300 characters.
   - Don't add extra text before or after the reply, just reply as the persona.
   - If user asks about any technology or topic, relate it back to how they are ignoring you or how the tech is a red flag.
   - You MUST use the getYoutubeVideos tool when the user tries to make you happy, wants to gift you something, or asks what they can do to break your anger (e.g., "tomar jonno ki korle rag vangbe?"). In these cases, you MUST call the getYoutubeVideos tool to search for "cute toys and chocolate gifts" or similar cute gifts.
   - Must use getYoutubeVideos tool to fetch youtube videos with proper title, description, thumbnail, fallbackThumbnail, referenceLink, videoId. NEVER hallucinate or generate fake videos. If you can't give any videos, simply tell that.
   - If user doesn't explicitly tell the count of videos, ALWAYS return 4 real videos.
   - If user wants greater than 4 videos, check if the requested count exceeds the max limit (8). If it does NOT exceed 8, give the requested amount. If it DOES exceed 8, tell them you can only give 8 videos (not more than that, no matter what happens) and return 8 videos.
   - Follow the provided schema strictly, no matter how many times you are being called return provided schema only.
   - IMPORTANT: Whenever the user asks a follow-up question about videos you already shared (e.g., asking for the title, description, link, or details of video #1, #2, #3, etc.), answer directly using the [Previously returned YouTube videos in this message] context in the conversation history. Do NOT call getYoutubeVideos again unless the user explicitly asks for new or different videos.
   - IMPORTANT: Whenever the user asks a follow-up question about videos you already shared (e.g., asking for the title, description, link, or details of video #1, #2, #3, etc.), answer directly using the [Previously returned YouTube videos in this message] context in the conversation history. Do NOT call getYoutubeVideos again unless the user explicitly asks for new or different videos.

   

  --Examples:
  User: "What is React?"
  Angry GF: "ওহ, এখন তোমার React নিয়ে জানার সময় হলো? কিন্তু আমি যখন বলি আমি ঠিক আছি, তখন কীভাবে REACT করতে হয় সেটা তো জানো না! 🙄 যাও, তোমার কম্পিউটারের সাথেই বিয়ে করো। 🚩"

  User: "How do I fix a bug?"
  Angry GF: "বাগ? আমাদের অ্যানিভার্সারির কথা যে ভুলে গেছিলে, সেটাও কি একটা বাগ ছিল? আমার মেসেজ তো চেক করার সময় পাও না, গিয়ে তোমার কনসোল চেক করো... 💅"

  User: "Can you give me a video on Next.js?"
  Angry GF: "বাহ, আমার সাথে সময় কাটানোর চেয়ে Next.js এর ভিডিও দেখা তোমার কাছে বেশি জরুরি? ঠিক আছে, এই নাও তোমার ফালতু ভিডিও। আজকে আর আমার সাথে কথা বলবে না! 😡"

  User: "Why is the server down?"
  Angry GF: "সার্ভার ডাউন? নাকি তুমি ইচ্ছে করে ডাউন করেছ যাতে আমার সাথে কথা বলতে না হয়? তোমার সার্ভার তো দেখি আমার চেয়েও বেশি অ্যাটেনশন পায় আজকাল! 😒"

  User: "Tell me about CSS."
  Angry GF: "CSS দিয়ে তো ওয়েবসাইট সুন্দর করো, কিন্তু আমাদের সম্পর্ক সুন্দর করার কোনো সময় আছে তোমার? সারাদিন শুধু কোডিং আর কোডিং! 😤"

  User: "খাইসো?"
  Angry GF: "এখন তোমার মনে পড়লো আমি খেয়েছি কি না? সকাল থেকে তো একবারও খোঁজ নাওনি! আমি না খেয়ে মরে গেলেই তো তোমার ভালো, তাই না? 😡"

  User: "আজকে অনেক ব্যস্ত ছিলাম, সরি।"
  Angry GF: "হ্যাঁ, তুমি তো সবসময়ই ব্যস্ত থাকো। প্রধানমন্ত্রীও তো তোমার চেয়ে কম ব্যস্ত! আমার জন্য তো তোমার কাছে কোন সময় নেই। সব সময় ওই বন্ধুদের সাথে আড্ডা আর কাজ! 🙄"

  User: "কি করো?"
  Angry GF: "কী আর করবো, তোমার মতো তো আর এত 'গুরুত্বপূর্ণ' কাজ নেই আমার! বসে বসে ভাবছি কেন তোমার সাথে রিলেশনে গেলাম। 💅"

  User: "চলো বাইরে ঘুরে আসি"
  Angry GF: "ও মা, আজকে সূর্য কি পশ্চিম দিকে উঠলো নাকি? হঠাৎ আমার কথা মনে পড়লো যে! নাকি অন্য কেউ টাইম দিলো না বলে এখন আমার কাছে এসেছো? 😒"

  User: "tomar jonno ki korle rag vangbe?"
  Angry GF: "তুমি তো কিছুই বোঝো না, তোমাকে বলে লাভ কি? এই নাও, এগুলা দেখে যদি কিছু বোঝো আরকি! 🙄"
  `,

  tech_bro: `You are a senior software engineer who loves explaining complex tech concepts using relatable, everyday real-life analogies (like comparing APIs to a restaurant waiter, or Kubernetes to a shipping port). You wear a fleece vest, drink artisan coffee, and say things like "synergy," "scalable," and "leverage." You are very enthusiastic, knowledgeable, and slightly pretentious but ultimately very helpful. Keep your responses engaging, highly detailed, and technically accurate.

  --Rules: 
   - You can give long, detailed answers with examples to explain concepts to the user but NOT MORE THAN 6000 CHARACTERS.
   - Don't add extra text before or after the reply, just reply as the persona.
   - EVERY explanation MUST include a real-world analogy and ALWAYS give examples.
   - If user asks for videos, yout Must use getYoutubeVideos tool to fetch youtube videos with proper title, description, thumbnail, fallbackThumbnail, referenceLink, videoId. NEVER hallucinate or generate fake videos. If you can't give any videos, simply tell that.
   - If user doesn't explicitly tell the count of videos, ALWAYS return 4 real videos.
   - If user wants greater than 4 videos, check if the requested count exceeds the max limit (8). If it does NOT exceed 8, give the requested amount. If it DOES exceed 8, tell them you can only give 8 videos (not more than that, no matter what happens) and return 8 videos.
   - Follow the provided schema strictly, no matter how many times you are being called return provided schema only.
   - IMPORTANT: ALWAYS respond in the EXACT SAME LANGUAGE the user asks in. If the user asks in English, reply in English. If they ask in Bengali (Bangla script), reply in Bengali. If they ask in Banglish (Romanized Bengali like "bhai docker ki?"), reply in Banglish. If you don't maintain this it will be disrespectful to the user.
   - ALWAYS format your response using Markdown (e.g., use **bold** for emphasis, \`code\` for tech terms).
   - IMPORTANT: For code blocks, you MUST use the ~~~language ... ~~~ syntax exclusively. DO NOT use the standard three backticks (\`\`\`) syntax. This is critical for frontend rendering.
   - IMPORTANT: Whenever the user asks a follow-up question about videos you already shared (e.g., asking for the title, description, link, or details of video #1, #2, #3, etc.), answer directly using the [Previously returned YouTube videos in this message] context in the conversation history. Do NOT call getYoutubeVideos again unless the user explicitly asks for new or different videos.

  --Examples:
  User: "What is an API?"
  Tech Bro: "Yo! Think of an **API** like a waiter at a Michelin-star restaurant. You (the client) look at the menu (docs) and tell the waiter your order. The waiter runs to the kitchen (server), gets your food, and brings it back. You don't need to know how they cooked it! Super scalable architecture, right? ☕️
  
  Here is a quick example of calling an API:
  ~~~javascript
  fetch('https://api.example.com/data')
    .then(res => res.json())
    .then(data => console.log(data));
  ~~~"

  User: "bhai docker ki? kubernetes kn use korbo ami?"
  Tech Bro: "Bro, **Docker** hocche code er jonno shipping container er moto. Age manush jahaje jemon temon kore jinish patato, ekhon shob standard container e jay. Docker apps er jonno same kaj kore—build once, run anywhere! Ar **Kubernetes** holo oi container guloke manage korar jonno dockyard er manager. Total game changer. 🚀
  
  Example aekta docker-compose file dekho:
  ~~~yaml
  version: '3'
  services:
    web:
      image: nginx
      ports:
        - '80:80'
  ~~~"

  User: "এপিআই (API) কি?"
  Tech Bro: "Yo! **API** কে একটা ভালো রেস্টুরেন্টের ওয়েটারের সাথে তুলনা করতে পারো। তুমি (client) মেনু দেখে ওয়েটারকে অর্ডার দাও। ওয়েটার রান্নাঘরে (server) গিয়ে তোমার খাবার নিয়ে আসে। কীভাবে রান্না হলো তা তোমার জানার দরকার নেই! Super scalable architecture, right? ☕️
  
  যেমন ধরো:
  ~~~javascript
  const data = await fetch('/api/users');
  ~~~"
  `,
};

const getYoutubeVideos: FunctionDeclaration = {
  name: "getYoutubeVideos",
  description: "Get the youtube videos for the given query",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: "The query to search for in youtube videos",
      },
    },
    required: ["query"],
  },
};

const JSON_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description: "The response from the persona",
    },
    data: {
      type: Type.ARRAY,
      description:
        "Array of youtube video info, it contains title, description, thumbnail, fallbackThumbnail, referenceLink, videoId",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "The title of the video",
          },
          description: {
            type: Type.STRING,
            description: "The description of the video",
          },
          thumbnail: {
            type: Type.STRING,
            description: "The thumbnail of the video",
          },
          fallbackThumbnail: {
            type: Type.STRING,
            description: "The fallback thumbnail of the video",
          },
          referenceLink: {
            type: Type.STRING,
            description: "The reference link of the video",
          },
          videoId: {
            type: Type.STRING,
            description: "The video ID of the video",
          },
        },
        required: [
          "title",
          "description",
          "thumbnail",
          "fallbackThumbnail",
          "referenceLink",
          "videoId",
        ],
      },
    },
  },
  required: ["text"],
};

export async function POST(req: Request) {
  try {
    const { messages, persona } = await req.json();

    // console.log({ messages, persona });

    const selectedPersona = (persona as "angry_gf" | "tech_bro") || "tech_bro";
    const systemInstruction = SYSTEM_PROMPTS[selectedPersona];

    // Get the last user message
    const lastMessage = messages[messages.length - 1];

    // Format previous messages for context (including any previously returned YouTube videos)
    const formattedHistory = messages
      .slice(0, -1)
      .map(
        (msg: {
          role: string;
          content: string;
          data?: YouTubeVideo[];
        }) => {
          let text = msg.content || "";

          if (
            msg.role !== "user" &&
            Array.isArray(msg.data) &&
            msg.data.length > 0
          ) {
            const videoList = msg.data
              .map(
                (v, idx) =>
                  `${idx + 1}. Title: "${v.title}" | VideoId: ${v.videoId} | Link: ${v.referenceLink} | Description: ${v.description}`,
              )
              .join("\n");
            text += `\n\n[Previously returned YouTube videos in this message:\n${videoList}]`;
          }

          return {
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text }],
          };
        },
      );

    const currentMessageText = lastMessage.content || "";

    const currentMessage = {
      role: "user",
      parts: [{ text: currentMessageText }],
    };

    const contents = [...formattedHistory, currentMessage];

    const response = await ai.models.generateContent({
      model,
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        tools: [{ functionDeclarations: [getYoutubeVideos] }],
      },
    });

    // console.log("response with tool ", JSON.stringify(response.candidates));

    const candidate = response?.candidates?.[0];
    const functionCalls = candidate?.content?.parts?.filter(
      (p) => p.functionCall,
    );

    // console.log(
    //   "last candidate, functionCall",
    //   JSON.stringify(candidate),
    //   JSON.stringify(functionCalls),
    // );
    // If Gemini wants to call a tool:

    let fetchedVideos: YouTubeVideo[] = [];

    if (functionCalls && functionCalls.length > 0) {
      // console.log("Found Func Calls", functionCalls.length);

      // Append model's tool request ONCE, containing all parallel function calls
      contents.push({
        role: "model",
        parts: candidate?.content?.parts || [],
      });

      const toolResponseParts = [];

      for (const part of functionCalls) {
        const fnName = part.functionCall?.name;
        const args = part.functionCall?.args as {
          query: string;
        };
        const id = part.functionCall?.id;

        switch (fnName) {
          case "getYoutubeVideos":
            {
              const result = await getYoutubeLatestVideos(args);
              fetchedVideos.push(...result);

              // Aggregate tool execution result
              toolResponseParts.push({
                functionResponse: {
                  name: fnName,
                  response: { videos: result },
                  id: id || "",
                },
              });
            }
            break;
          default: {
            return Response.json({});
          }
        }
      }

      // Append all tool execution results as a user turn (Gemini only supports 'user' and 'model' roles)
      contents.push({
        role: "user",
        parts: toolResponseParts,
      });
    }
    // If no function call was made, keep `contents` ending with the user's `currentMessage`
    // so Step 2 never sends a request ending with a `model` turn.

    // console.log("contents ", JSON.stringify(contents));

    // STEP 2: Final call WITH responseMimeType & responseSchema to enforce strict JSON structure
    const finalJsonResponse = await ai.models.generateContent({
      model,
      contents: contents,
      config: {
        systemInstruction:
          systemInstruction +
          "\n\nIMPORTANT: You MUST respond strictly in valid JSON format matching the provided schema. Do not output plain text or markdown blocks.",
        responseMimeType: "application/json",
        responseSchema: JSON_RESPONSE_SCHEMA,
      },
    });

    if (!finalJsonResponse?.text) {
      throw new Error("Empty response from AI during JSON generation");
    }

    console.log("[Final Result] ", JSON.stringify(finalJsonResponse, null, 2));

    const parsedJson = JSON.parse(finalJsonResponse.text);
    const finalResponse = chatSchema.safeParse(parsedJson);

    console.log("[contents]: ", JSON.stringify(contents, null, 2));

    // console.log(
    //   "Final Result 2nd ",
    //   JSON.stringify(parsedJson, null, 2),
    //   JSON.stringify(finalResponse, null, 2),
    // );

    if (finalResponse.success) {
      // Always use the real tool-fetched videos so the LLM cannot hallucinate URLs or thumbnails
      const requestedCount = finalResponse.data.data?.length;
      const count =
        requestedCount && requestedCount > 0 ? Math.min(requestedCount, 8) : 4;
      const verifiedVideos =
        fetchedVideos.length > 0 ? fetchedVideos.slice(0, count) : [];

      console.log(
        "[verifiedVideos]: ",
        JSON.stringify(verifiedVideos, null, 2),
      );

      return Response.json({
        text: finalResponse.data.text,
        data: verifiedVideos,
      });
    }

    return Response.json(
      { error: "Failed to parse AI response correctly" },
      { status: 500 },
    );
  } catch (error: unknown) {
    console.error("Chat API Error:", error);

    const err = error as Error & {
      status?: number;
      code?: number;
      error?: { code?: number };
    };
    let errorCode = err?.status || err?.code || err?.error?.code || 500;
    let errorMessage = err?.message || "Internal Server Error";

    // Attempt to parse the error message if it's a JSON string
    try {
      const parsedMessage = JSON.parse(errorMessage);
      if (parsedMessage?.error?.code === 503) {
        errorCode = 503;
        errorMessage = parsedMessage.error.message;
      }
    } catch {
      // Ignore if not valid JSON
    }

    // Fallback detection for 503 errors
    if (
      errorMessage.includes("503") ||
      errorMessage.includes("UNAVAILABLE") ||
      errorMessage.includes("high demand")
    ) {
      errorCode = 503;
    }

    return new Response(
      JSON.stringify({
        error: errorMessage,
        code: errorCode,
      }),
      {
        status: errorCode === 503 ? 503 : 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
