# AutoReplyAI

Plugin Nightcord qui génère des propositions de réponses avec l'API Groq.

## Fonctionnement

- Surveille un seul serveur Discord, défini par son ID.
- Peut réagir aux messages dans une liste de salons.
- Peut détecter les mentions de ton compte et les réponses à tes messages.
- Génère une proposition avec Groq.
- Affiche la proposition dans une notification Nightcord.
- **N'envoie aucun message automatiquement** : tu gardes la main sur chaque envoi.

L'automatisation d'un compte utilisateur Discord (self-bot) est interdite par Discord. Ce plugin se limite donc à préparer les réponses pour validation.

## Configuration

Dans les paramètres du plugin :

1. `enabled` : mets `true`.
2. `guildId` : ID du serveur à surveiller.
3. `channelIds` : IDs des salons séparés par des virgules.
4. `triggerMode` :
   - `channels` : messages dans les salons configurés ;
   - `replies` : mentions ou réponses à tes messages ;
   - `both` : les deux modes.
5. `groqApiKey` : ta clé API Groq.
6. `model` : modèle Groq, par défaut `llama-3.3-70b-versatile`.
7. `systemPrompt` : consignes de rédaction personnalisables.

## Installation / développement

Ce dépôt contient le fichier source du plugin. Pour l'utiliser, ajoute-le à un environnement de développement Nightcord selon le guide officiel, puis exécute la procédure de compilation et de génération des métadonnées exigée par la version de Nightcord utilisée.

Le fichier `package.json` de ce dépôt ne remplace pas les dépendances ni les scripts du dépôt Nightcord.

## Sécurité

- Ne publie jamais ta clé Groq.
- La clé est stockée dans les paramètres locaux du plugin et utilisée depuis le client.
- N'utilise pas ce plugin sur des serveurs où tu n'es pas autorisé à traiter les messages.
- Les messages privés et les autres serveurs sont ignorés.
