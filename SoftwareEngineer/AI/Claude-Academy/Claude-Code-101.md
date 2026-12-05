from https://academy.claude.com/courses/claude-code-101

# What is Claude Code?

An AI Agent is software that can interact with its environment and perform actions to complete a defined goal. At its core, this works by having a large language model operating in a loop in real time. AI Agents can have access to tools, external services, or even other AI Agents to help reach their goals.

Claude code can:

- Read and understand your codebase
- Edit files across your project
- Run terminal commands
- Search the web

It is important to know the following concepts:

- **The context window.** This is kind of the quick access memory of Claude that avoids it to load the entire code base at every question.
- **Permissions.** Claude Code asks you permissions to run command or change your code
- **It can make mistakes.**

# How Claude Code works

## The Agentic Loop

Claude makes a loop from your prompt:

1. first you enter **your prompt**. At any moment you can steer the loop.
2. Claude **gathers the context** by interacting with the LLM. The LLM returns text or a tool call that Claude Code can execute.
3. It **takes action**, by for instance editing the text
4. It **verify the result** by checking if it answered your prompt. That's why having ways of letting Claude Code to know how to verify its work, is important. Tests are thus important. If the result does not match, the loop continues.
5. When the result matches the expectation of the prompt, the loop ends and Claude Code waits for the next prompt.

![agentic loop](./Claude-Code-101_001.webp)

## Context Window

The context window determines how much of the conversation, file content, command output, ... Claude Code can store. Once the limit reached, it can compact the context by summarizing it. Some command to know:

- You can view the context with `/context` command.
- You can clean the context with `/clear`. Useful to start a new task. If information should be maintain in all context, use `CLAUDE.md`
- You can compact the context with `/compact`

Tips for Saving Context Space:

- **Be specific.** A vague prompt might seem smaller, but it actually costs more context in the long run.
- **Manage your MCP servers.** By default, a connected MCP server loads only its tool names and instructions into context, and Claude loads a tool's full details when it needs that tool. Each server still takes some space, so if you have servers configured for things unrelated to the current project, consider turning them off.
- **Use subagents.** Subagents run in parallel with your main agent but have a completely separate context window. For tasks where you only need the answer — like "where are the authentication endpoints located?" — a subagent does the work and returns just a summary to your main agent, keeping your primary context clean.

## Tools

Claude Code can uses tools like file-reading tools, web-search tools. Claude Code uses semantic understanding to determine when to call a tool and how to use the output.

## Permissions

Claude has 4 level of permissions which can be changed in the IDE:

1. **Manual.** Any modifying commands require your approval. Read-only commands do not require your permissions
2. **Accept edits.** Files are edited without approval. Common command are executed.
3. **Plan** Claude reads files and runs shell commands to explore, without editing your source files, and compiles a plan of action before starting any work.
4. **Auto.** This includes a classifier in the loop which checks if actions are irreversible, destructive or aiming outside the environment. The Classifier can block action and Claude Code tries to work-around.

![Permission in IDE](./Claude-Code-101_002.png)

# Claude terminal

## Installing

In Powershell:

```
curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd
```

Restart cmd:

```
claude
```

## Shifting mode

use `shift+tab` to switching between the modes

# The explore → plan → code → commit workflow

## Explore and Plan

Use **plan mode** to produce a plan of what needs to be changed or built.

## Code

Once the plan is validated, use it to let Claude code it. When coding, it is important to **define success criteria**. This can be tests. Test can be written by Claude but it is important to review them.

**Quick tip:** If you find Claude keeps running into the same issues, ask it to save the solution to its CLAUDE.md file.

## Review and Commit

Before making a PR, we can make use of the skill `/code-review`.
