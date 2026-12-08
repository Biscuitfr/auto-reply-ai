/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Nightcord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@api/Notifications";
import { React } from "@webpack/common";

const settings = definePluginSettings({
    customMessage: {
        type: OptionType.STRING,
        description: "The message to show in the toast",
        default: "Welcome to Nightcord plugin development.",
        restartNeeded: false
    }
});

export default definePlugin({
    name: "HelloNightcord",
    description: "My first Nightcord plugin with settings.",
    authors: [{ name: "Nightcord", id: 0n }],
    enabledByDefault: true,
    settings, // Attach settings to the plugin
    
    chatBarButton: {
        icon: () => (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
            </svg>
        ),
        tooltip: "Say Hello",
        action: () => {
            showToast({
                title: "Hello!",
                // Access the current value of the setting:
                content: settings.store.customMessage, 
                type: "success"
            });
        }
    },
});
