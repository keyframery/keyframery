export const emojiChoices = [
  ["smile", "🙂"], ["grin", "😁"], ["laugh", "😂"], ["heart", "❤️"], ["thumbsup", "👍"],
  ["wave", "👋"], ["party", "🎉"], ["sparkles", "✨"], ["fire", "🔥"], ["check", "✅"],
  ["eyes", "👀"], ["rocket", "🚀"], ["thinking", "🤔"], ["clap", "👏"], ["memo", "📝"],
].map(([label, emoji]) => ({ id: `emoji:${label}`, label: `:${label}:`, emoji }))
