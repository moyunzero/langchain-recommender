import 'dotenv/config';
import { ChatOpenAI } from "@langchain/openai";
// 必须引入，否则会报错
import { PromptTemplate } from "@langchain/core/prompts";

// 创建模型
const model = new ChatOpenAI({
    apiKey: process.env.OPENROUTER_API_KEY, 
    configuration: {
        baseURL: "https://openrouter.ai/api/v1",
    },
    model: "openai/gpt-oss-120b:free",
    timeout: 60000,
    maxRetries: 2,
});

// 创建提示词模板
const promptTemplate = new PromptTemplate({
    template: "解释一下{topic}，面向{audience}",
    inputVariables: ["topic","audience"],
});

// 创建链
const chain = promptTemplate.pipe(model);

const response = await chain.invoke({ topic: "大模型嵌入", audience: "IT从业者" });
console.log(response.text);

// 格式化提示词
// const formattedPrompt = await promptTemplate.format({ topic: "人工智能", audience: "小学生" });
// console.log(formattedPrompt);

// 调用模型
// const response = await model.invoke(formattedPrompt);
// console.log(response.text);

// 输出响应
// console.log(response.text);
