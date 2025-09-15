import { tool } from "ai"
import simpleGit from "simple-git"
import {z} from "zod"

const fileChange = z.object({
    rootDir: z.string().min(1, "rootDir is required"),
})

type FileChange = z.infer<typeof fileChange>


const excludedFiles = ["dist", "bun.lock"]

async function getFileChangesInDirectory({rootDir}: FileChange) {
    const git = simpleGit(rootDir)
    const summary = await git.diffSummary(rootDir)
    const diffs:{files: string[], diff: string}[] = []

    for (const file of summary.files) {
        if (excludedFiles.includes(file.file)) continue
        const diff = await git.diff([file.file])
        diffs.push({files: [file.file], diff})
    }
    return diffs
}

// generate commit message
async function generateCommitMessage({rootDir}: FileChange) {
    const changes = await getFileChangesInDirectory({rootDir})
    // Simple heuristic: use the first changed file and its diff as the commit message
    if (changes.length > 0) {
        return `Update ${changes[0]?.files.join(", ")}\n\n${changes[0]?.diff}`
    }
    return "No changes detected."
}

// Write the review to a markdown file
async function writeReviewToFile(review: string) {
    const fs = await import("fs/promises")
    const crypto = await import("crypto")
    const hash = crypto.createHash("md5").update(review).digest("hex")
    // created the reviews directory if not exist
    await fs.mkdir("./reviews", {recursive: true})
    const filePath = `./reviews/${hash}.md`
    await fs.writeFile(filePath, review)
    return `Review written to ${filePath}`
}


export const getFileChangesInDirectoryTool = tool({
    description: "Get the code changes made in a given directory.",
    inputSchema: fileChange,
    execute: getFileChangesInDirectory
})

// generate commit message tool
export const generateCommitMessageTool = tool({
    description: `
    Generate a concise commit message based on the changes made.
    Ensure the message is clear and follows conventional commit standards.`,
    inputSchema: fileChange,
    execute: generateCommitMessage
})

// generate and store the review in a markdown file
export const writeReviewToFileTool = tool({
    description: `
    Write and format the review in markdown to be stored in a markdown file stored in ./reviews directory.
    The filename should be the hash of the review content and be created if not exist.
    Run this tool only once at the end of the review. If no file changes are detected, write "No changes detected."
    Return the file path of the created review file.
    `,
    inputSchema: z.object({
        review: z.string().min(1, "review is required")
    }),
    execute: async ({review}: {review: string}) => {
        return await writeReviewToFile(review)
    }
})