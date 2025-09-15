import {stepCountIs, streamText} from "ai"

import {google} from "@ai-sdk/google"
import {SYSTEM_PROMPT} from "./prompts"
import { generateCommitMessageTool, getFileChangesInDirectoryTool, writeReviewToFileTool } from "./tools"

const codeReviewAgent = async (prompt: string) => {
    const result = streamText({
        model: google("models/gemini-2.5-flash"),
        prompt,
        system: SYSTEM_PROMPT,
        tools: {
            getFileChangesInDirectoryTool: getFileChangesInDirectoryTool,
            generateCommitMessageTool: generateCommitMessageTool,
            writeReviewToFileTool: writeReviewToFileTool
        },
        stopWhen: stepCountIs(10)
    })

    for await (const chunk of result.textStream) {
        process.stdout.write(chunk)
    }
}

await codeReviewAgent(`
    Review the code changes in the current directory '.'.
    Make your review and suggestions file by file. 
    At the end, generate a concise commit message summarizing the changes made.
    Finally, write the review output on stdio to a markdown file and return the file path.`
)