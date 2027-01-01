import { readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { changesTo, firstChannelOf, linked, liveChannel, newChannelBody, orderOf, planOf, postFor, retiredBody, ruleFor, stepsOf } from "../../../discord/community/index.ts";
import type { CommunityPlan, CommunityStep, FormatRule, LiveChannel, LivePost, LiveServer } from "../../../discord/community/index.ts";
import { confirmParts, passGate, rethrowFailure, runAction } from "../../../platformKit/action/index.ts";
import type { PlatformAnswer } from "../../../platformKit/session/index.ts";
import { JSON_FLAG, parseArgs, parserSpecOf, refuse, refuseError, refuseInput } from "../../runner/helpers/index.ts";
import type { Command, CommandInput, CommandResult } from "../../runner/types.ts";
import { watermarkReadingOf } from "../../../twitter/copy/watermark/index.ts";
import { forgetServerLists, serverCommandStart } from "../index.ts";
import type { DirectDiscord, DiscordAccount } from "../index.ts";

export const DISCORD_COMMUNITY_USAGE = [
  "Usage: log discord community --account <accountName> --plan <path> [--overGate] [--approvedBy <who>] [--live] [--json]",
  "Makes the owner's own Discord server match a plan file, on the direct-API engine (no browser): the server itself when the account owns none by that name, then its categories, channels, topics, forum guidelines and tags, slowmode, the format a post has to follow, which channels are hidden, have no threads or only the owner posts in, and each channel's pinned messages. The channels are put in the plan's order. Run it again after changing the plan and only the differences are done. A channel whose kind changed is put away hidden under its name with -old, since Discord can't change a channel's kind, and a new one takes its place. Only an empty channel listed under remove is ever deleted, and a server the account doesn't own is never touched. A dry run reads the server and lists each step; --live does them and needs --approvedBy (rule 8). Forum, announcement, stage and media channels go last, as Discord may want the server's Community setting for them, which the owner turns on in the app. The first refusal stops the run (rule 94); a captcha answers captchaRequired.",
  "The plan is YAML: server (its name), icon (an image path, set while the server has none), remove (empty channels to delete for good) and channels, each with name, kind (text, announcement, forum, media, voice, stage), category, topic, tags, hidden, readOnly, slowmode (seconds) and format (the lines a post has to have, like [title, description, link]; Discord's AutoMod blocks any other post and says why, except from the owner and people who manage the server; it reads replies in threads too, so such a channel is best with threads: false), threads (false stops people opening them) was (the name it has now, to rename it) and pinned (one message or a list: posted as the owner, pinned, and edited in place when its text changes; and #channel names become links).",
].join("\n");

export const DISCORD_COMMUNITY_INPUT: CommandInput = {
  forms: [
    {
      words: [],
      effect: "write",
      summary: "Make or customise the owner's own Discord server from a plan file; a dry run unless --live",
      positionals: [],
      flags: [
        { name: "account", kind: "string", required: true, description: "The DISCORD socialAccount's accountName (its handle)" },
        { name: "plan", kind: "string", required: true, description: "The plan file's path: YAML with server, icon and channels" },
        { name: "approvedBy", kind: "string", approval: true, description: "Who approved it: needed with --live (rule 8)" },
        { name: "overGate", kind: "boolean", description: "The owner said their own server's pinned messages can go out without the voice gate's read: needed when a live run posts or edits one; the AI artifact check still runs (rule 152)" },
        { name: "live", kind: "boolean", live: true, description: "Make the changes on Discord, only when the owner asked (rule 8); without it a dry run reads the server and changes nothing" },
        JSON_FLAG,
      ],
    },
  ],
};

const ICON_TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" };
const LABEL = "discord community";

interface Shape { owned: number; others: number; server: LiveServer | null }

function iconOf(plan: CommunityPlan, planPath: string): string | undefined {
  if (!plan.icon) return undefined;
  const type = ICON_TYPES[extname(plan.icon).toLowerCase()];
  if (!type) throw new Error(`the icon has to be a png, jpg, gif or webp file, not ${plan.icon}`);
  return `data:${type};base64,${readFileSync(resolve(dirname(planPath), plan.icon)).toString("base64")}`;
}

function specOf(step: CommunityStep, plan: CommunityPlan, server: LiveServer | null, icon: string | undefined): Record<string, unknown> {
  if (step.do === "makeServer") return { do: "makeServer", name: plan.server, body: firstChannelOf(plan) };
  if (!server) throw new Error("the server has to be made first");
  if (step.do === "setIcon") return { do: "setIcon", server: server.id, icon };
  if (step.do === "addCategory") return { do: "addChannel", server: server.id, body: { name: step.name, type: 4 } };
  if (step.do === "addChannel") return { do: "addChannel", server: server.id, body: newChannelBody(step.channel, plan, server) };
  if (step.do === "setFormat") return { do: "setFormat", server: server.id, rule: step.id ?? "", ...ruleFor(step.channel, server) };
  if (step.do === "writePost" || step.do === "editPost" || step.do === "pinPost") {
    const text = linked(step.text, server);
    return { do: step.do, channel: liveChannel(server, step.channel.name)?.id, message: postFor(step.channel, step.text, server)?.id, text };
  }
  if (step.do === "orderChannels") return { do: "orderChannels", server: server.id, order: orderOf(plan, server) };
  if (step.do === "renameChannel") return { do: "editChannel", channel: step.id, body: { name: step.name } };
  if (step.do === "removeChannel") return { do: "removeChannel", channel: step.id };
  const held = (step.id ? server.channels.find((c) => c.id === step.id) : "channel" in step ? liveChannel(server, step.channel.name) : undefined)!;
  if (step.do === "retireChannel") return { do: "editChannel", channel: step.id, body: retiredBody(held, step.name, server.id) };
  return { do: "editChannel", channel: held.id, body: changesTo(step.channel, held, server).body };
}

function keep(server: LiveServer | null, answer: PlatformAnswer, icon: boolean): LiveServer | null {
  const made = answer.server as LiveServer | undefined;
  if (made) return icon && server ? { ...server, hasIcon: true } : made;
  const post = answer.post as (LivePost & { channel: string }) | undefined;
  if (server && post) {
    const before = server.posts?.[post.channel] ?? [];
    const old = before.find((p) => p.id === post.id);
    const now = { id: post.id, text: post.text || old?.text || "", pinned: post.pinned || old?.pinned === true };
    return { ...server, posts: { ...server.posts, [post.channel]: [...before.filter((p) => p.id !== post.id), now] } };
  }
  const order = answer.order as { id: string; position: number }[] | undefined;
  if (server && order) return { ...server, channels: server.channels.map((c) => ({ ...c, position: order.find((o) => o.id === c.id)?.position ?? c.position })) };
  if (server && answer.removed) return { ...server, channels: server.channels.filter((c) => c.id !== answer.removed) };
  const rule = answer.rule as FormatRule | undefined;
  if (server && rule) return { ...server, rules: [...(server.rules ?? []).filter((r) => r.id !== rule.id), rule] };
  const channel = answer.channel as LiveChannel | undefined;
  return server && channel ? { ...server, channels: [...server.channels.filter((c) => c.id !== channel.id), channel] } : server;
}

export const discordCommunityCommand: Command = {
  usage: DISCORD_COMMUNITY_USAGE,
  platform: "discord",
  name: "community",
  effect: "write",
  input: DISCORD_COMMUNITY_INPUT,
  summary: "Make or customise the owner's own Discord server from a plan file; a dry run unless --live",
  args: "--account <a> --plan <path> [--overGate] [--approvedBy <who>] [--live] [--json]",
  async run(context, argv): Promise<CommandResult> {
    const parsed = parseArgs(argv, parserSpecOf(DISCORD_COMMUNITY_INPUT));
    if (!parsed.ok) return refuseInput(LABEL, parsed.error, DISCORD_COMMUNITY_USAGE);
    if (parsed.positionals.length) return refuseInput(LABEL, "takes no words, only flags", DISCORD_COMMUNITY_USAGE);
    const json = parsed.flags["json"] === true;
    const live = parsed.flags["live"] === true;
    const approvedBy = typeof parsed.flags["approvedBy"] === "string" ? parsed.flags["approvedBy"].trim() : "";
    if (live && !approvedBy) return refuse(LABEL, "notApproved", "--live needs --approvedBy <who> (rule 8)");
    try {
      const planPath = resolve(String(parsed.flags["plan"]));
      const read = planOf(Bun.YAML.parse(readFileSync(planPath, "utf8")));
      if (!read.ok) return refuse(LABEL, "inputInvalid", ["the plan can't be used:", ...read.problems.map((p) => `  ${p}`)].join("\n"));
      const plan = read.plan;
      const marked = plan.channels.flatMap((c) => c.pinned ?? []).find((t) => watermarkReadingOf(t).level === "artifacts");
      if (marked) return refuse(LABEL, "aiArtifacts", `a pinned message carries what AI chat interfaces leave in text: ${marked.split("\n")[0]}`);
      const icon = iconOf(plan, planPath);
      const start = await serverCommandStart(context, String(parsed.flags["account"]), LABEL);
      if ("refused" in start) return start.refused;
      const { account, direct }: { account: DiscordAccount; direct: DirectDiscord } = start;
      const name = account.accountName;
      const looked = direct(account, { action: "communityShape", name: plan.server, rules: plan.channels.some((c) => c.format), posts: Object.fromEntries(plan.channels.filter((c) => c.pinned).flatMap((c) => [c.name, ...(c.was ? [c.was] : [])].map((n) => [n, c.pinned!.length]))) } as never).answer;
      if (!looked.ok) return { code: 1, stdout: `log ${LABEL}: ${name}: reading ${plan.server}: ${looked.code}: ${looked.detail ?? ""}` };
      const shape = looked as unknown as Shape;
      if (shape.owned > 1) return refuse(LABEL, "chatAmbiguous", `${name} owns ${shape.owned} servers called ${plan.server}: rename one in the app first`);
      const { steps, problems } = stepsOf(plan, shape.server);
      const notes = [...problems, ...(shape.others ? [`${shape.others} server(s) with the same name belong to someone else and are never touched`] : [])];
      const answered = (code: number, done: number, last?: PlatformAnswer, server: LiveServer | null = shape.server): CommandResult => {
        if (json) return { code, stdout: JSON.stringify({ engine: "directApi", platform: "discord", account: name, ok: code === 0, dryRun: !live, server: server ? { id: server.id, name: server.name, channels: server.channels.map((c) => ({ id: c.id, name: c.name, type: c.type })) } : null, steps: steps.map((s, i) => ({ says: s.says, done: live && i < done })), notes, ...(last && !last.ok ? { code: last.code, detail: last.detail } : {}) }, null, 2) };
        const head = !steps.length ? `${plan.server} already matches the plan, nothing to do` : !live ? `dry run: ${name} would do ${steps.length} step(s) on ${plan.server}:` : code === 0 ? `${plan.server}: all ${done} step(s) done` : `${plan.server}: ${done} of ${steps.length} step(s) done, then ${last?.code ?? "it stopped"}: ${last?.detail ?? ""}`;
        return { code, stdout: [`log ${LABEL}: ${head}`, ...steps.map((s, i) => `  ${live ? (i < done ? "done" : "left") : i + 1}  ${s.says}`), ...notes.map((n) => `  note: ${n}`), ...(steps.length && !live ? ["Nothing was changed. --live --approvedBy <who> does it (rule 8)."] : [])].join("\n") };
      };
      if (!live || !steps.length) return answered(problems.length && !steps.length ? 1 : 0, 0);
      if (parsed.flags["overGate"] !== true && steps.some((s) => s.do === "writePost" || s.do === "editPost")) return refuse(LABEL, "voiceGateFailed", "this run posts or edits the owner's pinned messages without the voice gate's read: pass --overGate when the owner said their server's posts can go over it (rule 152)");
      context.err(`${name}: ${steps.length} step(s) on ${plan.server}, approved by ${approvedBy}`);
      let server = shape.server;
      const acted = await runAction<null, PlatformAnswer[]>({
        gate: passGate,
        act: async () => {
          const answers: PlatformAnswer[] = [];
          for (const [i, step] of steps.entries()) {
            const answer = direct(account, { action: "community", ...specOf(step, plan, server, icon), live: true, approvedBy, continuesSend: i > 0 } as never).answer;
            answers.push(answer);
            if (!answer.ok) break;
            server = keep(server, answer, step.do === "setIcon");
            if (step.do === "makeServer") forgetServerLists();
            context.err(`  ${i + 1}/${steps.length} ${step.says}`);
          }
          return answers;
        },
        confirm: (answers) => confirmParts({ sent: answers.filter((a) => a.ok).length, total: steps.length, last: answers[answers.length - 1] }),
      });
      rethrowFailure(acted);
      const answers = acted.answer ?? [];
      const done = answers.filter((a) => a.ok).length;
      return answered(done === steps.length ? 0 : 1, done, answers[answers.length - 1], server);
    } catch (error) {
      return refuseError(LABEL, error);
    }
  },
};
