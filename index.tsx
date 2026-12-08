/*
 * AutoReplyAI - Nightcord plugin
 * Generates reply suggestions with Groq. It never sends messages automatically.
 */

import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@api/Notifications";
import { UserStore } from "@webpack/common";

const settings = definePluginSettings({
    enabled: {
        type: OptionType.STRING,
        description: "Active le plugin : true ou false",
        default: "false",
        restartNeeded: false
    },
    guildId: {
        type: OptionType.STRING,
        description: "ID de l'unique serveur à surveiller",
        default: "",
        restartNeeded: false
    },
    channelIds: {
        type: OptionType.STRING,
        description: "IDs des salons autorisés, séparés par des virgules",
        default: "",
        restartNeeded: false
    },
    triggerMode: {
        type: OptionType.STRING,
        description: "Mode : channels, replies ou both",
        default: "both",
        restartNeeded: false
    },
    groqApiKey: {
        type: OptionType.STRING,
        description: "Clé API Groq — ne la partage jamais",
        default: "",
        restartNeeded: false
    },
    model: {
        type: OptionType.STRING,
        description: "Identifiant du modèle Groq",
        default: "llama-3.3-70b-versatile",
        restartNeeded: false
    },
    systemPrompt: {
        type: OptionType.STRING,
        description: "Consignes de rédaction des réponses",
        default: "Rédige une proposition de réponse comme si tu étais moi. Utilise un français soutenu, fluide et naturel, avec un ton humain, posé et respectueux. Réponds directement, sans introduction inutile. N'invente aucune information personnelle, opinion, promesse ou expérience. Si le contexte manque, demande une précision. Retourne uniquement le texte de la réponse proposée.",
        restartNeeded: false
    }
});

const lastHandled = new Map<string, number>();
const COOLDOWN_MS = 12_000;

function parseIds(value: string): string[] {
    return value.split(",").map(id => id.trim()).filter(Boolean);
}

function mentionsUser(content: string, userId: string): boolean {
    return content.includes(`<@${userId}>`) || content.includes(`<@!${userId}>`);
}

function getReferencedAuthorId(message: any): string | undefined {
    return message?.referenced_message?.author?.id
        ?? message?.message_reference?.referenced_message?.author?.id;
}

async function generateSuggestion(message: any) {
    const apiKey = settings.store.groqApiKey?.trim();
    if (!apiKey) {
        showToast({
            title: "AutoReplyAI",
            content: "Ajoute ta clé API Groq dans les paramètres du plugin.",
            type: "warning"
        });
        return;
    }

    const author = message.author?.globalName ?? message.author?.username ?? "Utilisateur";
    const content = String(message.content ?? "").trim();
    if (!content) return;

    const model = settings.store.model?.trim() || "llama-3.3-70b-versatile";
    const systemPrompt = settings.store.systemPrompt?.trim()
        || "Rédige une réponse naturelle, pertinente et concise.";

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model,
                temperature: 0.7,
                max_tokens: 350,
                messages: [
                    { role: "system", content: systemPrompt },
                    {
                        role: "user",
                        content: `Message reçu de ${author} :\n${content}\n\nPropose une réponse adaptée. Retourne uniquement le texte de la réponse.`
                    }
                ]
            })
        });

        if (!response.ok) {
            const detail = await response.text();
            throw new Error(`Groq HTTP ${response.status}: ${detail.slice(0, 220)}`);
        }

        const data = await response.json();
        const suggestion = data.choices?.[0]?.message?.content?.trim();
        if (!suggestion) throw new Error("Groq n'a retourné aucune proposition.");

        // Manual review only: the plugin does not invoke Discord's message-send API.
        showToast({
            title: `Suggestion pour ${author}`,
            content: suggestion,
            type: "success"
        });
    } catch (error) {
        console.error("[AutoReplyAI]", error);
        showToast({
            title: "AutoReplyAI — erreur Groq",
            content: error instanceof Error ? error.message : "Impossible de contacter Groq.",
            type: "error"
        });
    }
}

export default definePlugin({
    name: "AutoReplyAI",
    description: "Prépare des suggestions de réponses avec Groq dans un serveur choisi.",
    authors: [{ name: "Biscuitfr", id: 0n }],
    enabledByDefault: false,
    settings,

    flux: {
        MESSAGE_CREATE(event: any) {
            if (settings.store.enabled?.toLowerCase() !== "true") return;

            const message = event?.message;
            if (!message?.author?.id || !message?.channel_id) return;

            const me = UserStore.getCurrentUser();
            if (!me?.id) return;

            if (String(message.author.id) === String(me.id)) return;
            if (message.author.bot) return;

            const selectedGuild = settings.store.guildId?.trim();
            if (!selectedGuild || String(message.guild_id ?? "") !== selectedGuild) return;

            const mode = (settings.store.triggerMode || "both").toLowerCase();
            const selectedChannels = parseIds(settings.store.channelIds || "");
            const isSelectedChannel = selectedChannels.includes(String(message.channel_id));
            const isMention = mentionsUser(String(message.content ?? ""), String(me.id));
            const isReplyToMe = String(getReferencedAuthorId(message) ?? "") === String(me.id);

            const channelMatch = (mode === "channels" || mode === "both") && isSelectedChannel;
            const replyMatch = (mode === "replies" || mode === "both") && (isMention || isReplyToMe);
            if (!channelMatch && !replyMatch) return;

            const messageId = String(message.id ?? "");
            const now = Date.now();
            if (messageId && lastHandled.has(messageId)) return;

            const authorId = String(message.author.id);
            const previous = lastHandled.get(authorId) ?? 0;
            if (now - previous < COOLDOWN_MS) return;

            if (messageId) lastHandled.set(messageId, now);
            lastHandled.set(authorId, now);
            void generateSuggestion(message);
        }
    },

    start() {
        console.info("[AutoReplyAI] Activé — les propositions nécessitent une validation manuelle.");
    },

    stop() {
        lastHandled.clear();
    }
});
