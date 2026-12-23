# Keep matches playable and experiments reproducible when the brain service fails

Keep the multiplayer game server authoritative for the match. If the brain service misses a short response deadline, use its last valid response or a deterministic default so a temporary simulation failure does not end the room. Record a seeded experiment log containing inputs, brain outputs, zombie decisions, and measured outcomes, while resetting learning memory between matches. This trades some implementation effort and storage for playable failure behavior and repeatable fixed-versus-adaptive comparisons.
