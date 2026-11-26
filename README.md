# Living Game

A small, single-player browser game. You play the traveler in the blue coat. Nell runs the bakery, Pip delivers the post, and Ash runs the barber chair. Their work takes them through the square from opening time to lunch and closing.

## Play

Use Node 22 or newer. From this directory, run `npm ci`, then `node server.mjs --vertex` to use the account and project selected in the Google Cloud CLI. The project needs the Vertex AI API enabled and your account needs permission to use its Gemini model. Open **http://127.0.0.1:4178/** and keep the same browser and address to continue your journal. For scripted dialogue, start with `node server.mjs`, or open `index.html` directly for offline play.

- Click or tap the square to walk around the well. Select a resident on the map or in **Meet the neighbors** to approach and talk. Keyboard controls are **WASD** or **arrow keys** to walk, **Shift** to run, and **E** to talk. **Escape** cancels a walk or closes a conversation.
- Start with six coins and an orchard apple. Ask Nell about her honey cake, leave, and return for the remembered offer. You can pay or barter. Pip wants the cake, and Ash wants Pip’s ferry map. Your satchel and the journal update together when a trade succeeds.
- Ask a resident about the job happening in front of you, or type a question of your own. When Ash is free at his chair, ask for a haircut and choose a trim or a short crop. Your traveler wears the new style across reloads. Each neighbor can notice the change when they next see you. **E**, **Escape**, or **Leave** returns you to the square.
- Come back to the same character. They recall a prior topic and recognize repeated questions. Select any pair in the journal to inspect their exchanges, including conversations between residents.
- Pausing stops movement and the encounter clock. With Gemini connected, neighbors can generate short chats as they meet for deliveries, appointments or lunch. **Settings** lets you turn these off or allow three more after the first three automatic chats. Residents continue with authored lines between AI chats. Typed player questions can keep using Gemini throughout the session. The game tracks purchases, prices and inventory.

## Gemini dialogue

The open-source Vercel AI SDK sends Gemini the current exchange, recent conversations with that resident and relevant game facts. To include a picture of the square, select **Settings → Include the game scene with each reply**. Only the game canvas is attached. Each generated turn uses the connected Google project or API key.

The Vertex launcher uses `gcloud auth login` and the active `gcloud config set project PROJECT_ID` configuration. Its defaults are `gemini-3.1-flash-lite` and the global endpoint. Use `GEMINI_MODEL` or `GOOGLE_CLOUD_LOCATION` to override them. To use a Google AI Studio key instead, launch without `--vertex` and enter the key and model ID under **Settings**.

## Use Living Brain

Open **Settings**, enter the Living Brain API key and choose **Connect Living Brain**. The server creates or reopens a brain called **Lantern Market**. With a personal key, Living Brain supplies the owning subject. The key stays in server memory until you disconnect or restart the server. To use a specific existing brain at startup, set `LIVING_BRAIN_API_KEY`, `LIVING_BRAIN_SUBJECT_ID` and `LIVING_BRAIN_BRAIN_ID` and add `--living-brain` to the launch command.

While connected, new exchanges queue in this browser’s journal. Each sends the town ID, participants, topic and spoken text to the demo brain. If Living Brain reports insufficient prepaid credit, sync pauses and the queue persists across reloads when browser storage is available. After adding credit, choose **Settings → Retry memory sync** in the same browser.

To try a return visit, tell Nell a made-up name for the person getting the cake, then swap your apple for it. Leave and come back or reload the game. Ask who the cake was for and what you gave her. You can also tell Nell why you picked a haircut and ask her about it on a later visit. Connection and sync information lives in **Settings**.

Each upload has a stable event ID and returns a source receipt. During recall the server searches compiled pages and retrieves original exchanges from Living Brain, including saved conversations that did not produce a page. It checks town and participants before supplying the original words to Gemini. The dialogue API retains source attribution for verification. The local journal supplies recent context when cloud memory is unavailable and keeps visit counts, appearance and inventory for this browser.

See the [Living Brain quickstart](https://docs.livingbrain.com/docs/quickstart) and [game-character guide](https://docs.livingbrain.com/docs/use-cases/game-characters).
