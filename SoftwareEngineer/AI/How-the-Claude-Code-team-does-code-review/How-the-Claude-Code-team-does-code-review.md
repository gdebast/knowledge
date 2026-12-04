from https://claude.dev/blog/solving-code-review-at-anthropic/

# How the Claude Code team does code review

## Rethinking the purpose of code review

Code review does two jobs:

1. Find and fix issues before they ship
2. Build shared context and codebase understanding across the team

The article speaks more about the first one. Claude team does not believe that human is a good way of achieving the first objective, so they let Claude review as it writes.

## The scarce resource: human time and attention

The cost of human intervention has two side: making the review and fixing bugs if the review is made poorly.

At Anthropic, the goals of any pull request are:

- to have at most one human in the loop
- to have no increase of incident or revert of the change.

They measure that the goal is achieved with:

- the number of human per PR
- the number of human comments
- how long the PR stays opened
- number of bug logged
- number of revert PRs

## The life of a change

### Before the PR: The work is verified before anyone else looks.

The implementation is done by Claude with another agent that review with a fresh context. It is important that the two agents can evaluate the code, either with figma design or with unit-test and builds. Some engineers decides to run skills, like simplifying the diff and one able to test end-to-end.

If the reviewer agent keeps on flagging the same thing, they fix it at the source:

- the CLAUDE.md : tells Claude what the project is: the stack, the conventions, the goals and the non-goals. Every review loads it, so in a large codebase we keep it short and point to other docs from there.
- the REVIEW.md, written by code owners, tells the reviewer what matters in their part of the code. We check separately whether the reviewer actually follows it. The good ones are short.

The ping-pong between agents can grow because it does not converge. There should be a max number of passes before the human steps in. They also asks to review only the changes, not surrounding code which could contain a bug, which was there before. This avoid the ping-pong of finding new bugs

### During the PR: AI review on every pull request

The Pull request is opened and the pipeline runs (test, linter, build, ...). Base on the intention of the PR, the agent answer the questions "does the change solve its problem, fit the system, or break something else?". Apparently, there is a skill for this called `/code-review`.

Remarks in the PR get verified by other agents before humans review them. Every of them has to be fixed or resolved with a reason.

### During the PR: Human approval, scaled by risk

A classifier agent assesses the number of human to introduce in the PR. It can be zero. They classify the risk of a PR into three category: low, medium, high. It depends on the thread. If it is an update to a comment, or a removal of a Feature Flag, the risk it low. On medium risk, only the human who made the prompt needs to approve.

### During the PR: merge queue

The pipeline is again run before the merge. It is sequential, so there is no parallel merge occurring. Any broken test is solved by an agent. This is a low risk.

### After Merge: Fast detection, fast rollback

There is a feature flag that can be turned off or on so a quick roll-back can occur before the revert.

If a problem occur, the root cause is investigated. Which layer should have caught it?

## Where humans stay in the loop

They keep some responsibilities:

- Deciding whether to build it
- Reviewing risky code
- Reviewing architecture that sets a pattern others will copy.
- Building the Claude infrastructure, correcting md files.

## When we change direction

As PR are cheap, deciding that a code should not land, is less felt like as an attack by the author.

## How you can adopt this process

Before the pull request:

- Give your agent checks it can run, listed in a short `CLAUDE.md`, plus hooks that run formatters and linters.
- Run `/code-review` skill, or a fresh-context subagent review.
- Add a `REVIEW.md`, and move repeated review comments into it.

On every pull request:

- Add an AI reviewer (Code Review for Claude Code, or the Claude Code GitHub Action) on one repo, tune `REVIEW.md` for a few weeks, then widen.
- Match review effort to risk

On Approval:

- write a risk classifier skill. At first, make it strict (classify to high more) and then, make it more loose.

After merge:

- Measure human time, with revert and incident rates as the guardrail.
