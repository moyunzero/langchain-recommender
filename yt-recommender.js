import 'dotenv/config';
import ytSearch from 'yt-search';
import OpenAI from 'openai';
import chalk  from 'chalk';
import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { Embeddings } from "@langchain/core/embeddings";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory"; 
import { Document } from "@langchain/core/documents";

// Custom embeddings class that calls OpenRouter directly via the openai SDK
class OpenRouterEmbeddings extends Embeddings {
    constructor(config) {
        super({});
        this.client = new OpenAI({
            apiKey: config.apiKey,
            baseURL: "https://openrouter.ai/api/v1",
        });
        this.model = config.model;
    }

    async embedDocuments(texts) {
        const response = await this.client.embeddings.create({
            model: this.model,
            input: texts,
            encoding_format: "float",
        });
        return response.data.map(item => item.embedding);
    }

    async embedQuery(text) {
        const response = await this.client.embeddings.create({
            model: this.model,
            input: text,
            encoding_format: "float",
        });
        return response.data[0].embedding;
    }
}

const embeddings = new OpenRouterEmbeddings({
    apiKey: process.env.OPENROUTER_API_KEY_2,
    model: "nvidia/llama-nemotron-embed-vl-1b-v2:free",
});

const CHANNEL_NAME = 'LearnAwesome';
const queries = [
    'LearnAwesome',
    'LearnAwesome ChatGPT',
    'LearnAwesome JavaScript',
    'LearnAwesome React',
    'LearnAwesome Prompt Engineering',
    'LearnAwesome LangChain',
    'LearnAwesome AI',
];

const fetchChannelVideos = async()=>{
    const allVideos = [];
    for(const query of queries){
        const response = await ytSearch(query);
        const channelVideos = response.videos.filter(v=>v.author.name === CHANNEL_NAME);
        allVideos.push(...channelVideos);
    }
    const uniqueVideos = Array.from(
        new Map(allVideos.map(v=>[v.videoId,v])).values()
    )
    return uniqueVideos.map((v,index)=>({
        // chunk:`${v.title}\n${v.description}`,
        chunk: `${v.title || 'No Title'}\n${v.description || ''}`,
        metadata: {
            id:`${v.title}-${index}`,
            url: v.url,
            thumbnail: v.thumbnail
        }
    }))
}

(async()=>{
    const videos = await fetchChannelVideos();
    console.log("Fetched videos: ", videos.length);
    console.log("Sample video: ", videos.slice(0,3));
    // const videoChunks = videos.map(v=>v.chunk);
    const document = videos.map((v,index)=> new Document({
        pageContent: v.chunk,
        metadata: {
            url: v.metadata.url,
            thumbnail: v.metadata.thumbnail
        },
        id: `${v.metadata.id}`,
    }));
    
    const vectorStore = await MemoryVectorStore.fromDocuments(document, embeddings);

    const userGoal = '想要学习react';
    // const previewPromptDemo =   `
    //     建议最好的视频：我想要学习React，基于以下选择：
    //     1. React hook 课程
    //     2. React 教程
    //     3. React 路由教程
    //     4. React 实践
    //     请为我推荐最好的视频，并提供详细的解释。
    // `
    const retriever = vectorStore.asRetriever();
    const relevantChunks = await retriever.invoke(userGoal);
    console.log("relevantChunks",relevantChunks);

    // const videoChunks = videos.map(v=>v.chunk);
    const recommendationPrompt = new PromptTemplate({
        template: `
            建议最好的视频，目标：{goal}，\n基于以下选择：
            {chunks}\n
            请为我推荐最好的视频，并提供详细的解释。
        `,
        inputVariables: ["goal","chunks"],
    });

    const model = new ChatOpenAI({
        apiKey: process.env.OPENROUTER_API_KEY, 
        configuration: {
            baseURL: "https://openrouter.ai/api/v1",
        },
        model: "openai/gpt-oss-120b:free",
        temperature: 0.7,
    });

    const chain = recommendationPrompt.pipe(model);

    const finalOutput = await chain.invoke({
        goal: userGoal,
        chunks: relevantChunks.map(chunk=>chunk.pageContent).join("\n\n")
    });

    console.log("finalOutput",finalOutput.content);

    const recommendedText = finalOutput.content.trim();
    const matchingVideo = videos.find(video=> recommendedText.toLowerCase().includes(video.chunk.split('\n')[0].toLowerCase()));
    const videoUrl = matchingVideo? matchingVideo.metadata.url: 'URL NOT FOUND';
    const videoThumbnail = matchingVideo? matchingVideo.metadata.thumbnail: 'URL NOT FOUND';
    console.log(chalk.bold.blue ('==========Final Video=========='))
    console.log(chalk.bold.green('Title and Recommendation:'));
    console.log(chalk.whiteBright(recommendedText));
    console.log(chalk.bold.green("Watch here:"));
    console.log(chalk.underline.cyan(videoUrl)+"\n");
    console.log(chalk.bold.green("Thumbnail:"));
    console.log(chalk.underline.cyan(videoThumbnail)+"\n");
    console.log(chalk.bold.blue ('=============================='))
})();
