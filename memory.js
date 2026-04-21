import 'dotenv/config';
import { OpenAIEmbeddings } from "@langchain/openai";
// 引入内存向量存储, 注意这里是 classic 版本的
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory"; 
import { Document } from "@langchain/core/documents";

// 创建嵌入模型
const embeddings = new OpenAIEmbeddings({
    apiKey: process.env.OPENROUTER_API_KEY,
    configuration: {
        baseURL: "https://openrouter.ai/api/v1",
    },
});
// 创建文本
const text = [
    "React tutorial for beginners",
    "Introduction to React Hooks",
    "React Router tutorial",
    "How to grow a Bilibili up",
];

// // 创建向量
// const vectors = await embeddings.embedDocuments(text);
// // 输出向量
// vectors.forEach((vector, index) => {
//     console.log(`${text[index]}->[${vector.slice(0,5).map(n=>n.toFixed(4)).join(",")} ...]`);
// });

// 创建文档
const documents = text.map(t => new Document({ pageContent: t }));
// 创建向量存储
const vectorStore = await MemoryVectorStore.fromDocuments(documents, embeddings);
// 输出向量存储
// console.log(vectorStore);

// 搜索向量
// const results = await vectorStore.similaritySearchWithScore("猫");
// results.forEach(([result,score], index) => {
//     console.log(`${index+1}. ${result.pageContent} with score ${score}`);
// });

// 搜索向量 (使用 retriever)
const retriever = vectorStore.asRetriever();
const docs = await retriever.invoke("bilibili");

docs.forEach((doc,i)=>{
    console.log(`Result #${i+1}:`, doc.pageContent);
})