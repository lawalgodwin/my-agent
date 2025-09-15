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

export const getFileChangesInDirectoryTool = tool({
    description: "Get the code changes made in a given directory",
    inputSchema: fileChange,
    execute: getFileChangesInDirectory
})