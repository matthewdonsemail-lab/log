# Changelog

Every release, newest first. release-please writes each new section from the commits; `bun run docs:releases` adds its `Models:` line from `src/models/manifest` and rebuilds the Releases table in the README.

## [0.6.0](https://github.com/matthewdonsemail-lab/log/compare/v0.5.0...v0.6.0) (2026-12-06)

Models: patronus-studio/wolf-defender-prompt-injection-small@2484cc9a13550aa4f2c29b577ff3ef331dc6ba07, Xenova/all-MiniLM-L6-v2@751bff37182d3f1213fa05d7196b954e230abad9, SamLowe/roberta-base-go_emotions-onnx@90ee0c1c4796d370e68968687b8ba51fc11224f4, onnx-community/LFM2.5-VL-450M-ONNX@24e63007ff1aaafbde27c89eb01a0513f4f61482, myuri@5.0.0, fastino/gliner2.5-small-v1@b5d42bf7dc7d01c40304ae4ed43c2f13c325a75b, ggml-org/Qwen3.5-0.8B-GGUF@1c0b5292de5ccd62235595d1557c0d70d46c3d9d, ggml-org/llama.cpp@b12909


### Features

* **browser:** Fiverr as a platform, and Camouwolf as a browser driver ([d5c10c3](https://github.com/matthewdonsemail-lab/log/commit/d5c10c3ffe4f4f1c8bea3e08a15179909aaec1c1))
* **console:** a Platforms row opens its page, and AI clients add Hermes and Grok ([4694d75](https://github.com/matthewdonsemail-lab/log/commit/4694d752f02b543486ca6360dd5d99aa2805eaa9))
* **console:** a Platforms screen that shows each platform's schema, in the web console, the terminal and hosted ([486ab59](https://github.com/matthewdonsemail-lab/log/commit/486ab59305b57ab1f38893b86ab4d19eb6ec61ab))
* **console:** AI clients use the home page's big Get log cards ([31b8258](https://github.com/matthewdonsemail-lab/log/commit/31b82588e4661e45ddcac6336f0336d7a3b85047))
* **console:** Connections shows which browsers are installed on this machine, and where ([cd63e2e](https://github.com/matthewdonsemail-lab/log/commit/cd63e2e4b646f0f971204b57240ec1f2c85159bd))
* **console:** each platform gets its own schema page ([bedcc34](https://github.com/matthewdonsemail-lab/log/commit/bedcc34e55581e39aad6e2e54e347b2c1d7e69ec))
* **console:** Events filters by status, who did it, platform and type, with one status colour set ([f61e268](https://github.com/matthewdonsemail-lab/log/commit/f61e268bb52110ce6ec36b8bd1c31bea671ca098))
* **console:** every browser in Extensions has a Manage button and the same modal ([392635d](https://github.com/matthewdonsemail-lab/log/commit/392635dcdb74edec88ed58f7dbf106773d56e250))
* **console:** governor on every connection, AI client cards, every platform listed ([bd9f881](https://github.com/matthewdonsemail-lab/log/commit/bd9f8812576b759004291908ecd1af7e3c8fea1d))
* **console:** TikTok, YouTube and Fiverr get their own animated preview in Connections ([67564d7](https://github.com/matthewdonsemail-lab/log/commit/67564d7ea60a511b02ed894116065611ab4d48cc))
* **console:** Usage draws failed calls as a red line and names each call in Logs ([e415ab9](https://github.com/matthewdonsemail-lab/log/commit/e415ab9db2c42bc653c3a7a5f615494c2d467f04))
* **discord:** a look through the away rooms for replies and open questions ([777d200](https://github.com/matthewdonsemail-lab/log/commit/777d20096b658b39d47c641451759ba2479660ca))
* **discord:** an away switch and the list of rooms it may answer in ([90db339](https://github.com/matthewdonsemail-lab/log/commit/90db339a43d0aaac5b2674a2708d29a69309f69d))
* **discord:** an away switch and the list of rooms it may answer in ([b420623](https://github.com/matthewdonsemail-lab/log/commit/b420623d453723fb916f3c3bcfc5d7f240fb0f61))
* **discord:** answer in a server channel as a Discord reply, not a tag ([a8596a7](https://github.com/matthewdonsemail-lab/log/commit/a8596a7e6f2c4d75369a371d1fe963c4f9b8064e))
* **discord:** answer in a server channel as a Discord reply, not a tag ([d1ee106](https://github.com/matthewdonsemail-lab/log/commit/d1ee106a10bccc1bbcdee3bba8c1f91590f1b815))
* **discord:** hold a server answer that is too long or already said ([20492bf](https://github.com/matthewdonsemail-lab/log/commit/20492bffc50163aacb0ece6de5610d48d3e5c775))
* **discord:** hold a server answer that is too long or already said ([21830db](https://github.com/matthewdonsemail-lab/log/commit/21830db0a13b31889829d04aec2bfb55bb2128cb))
* **discord:** join a call running in a DM or group chat, on a shared room module ([6b16e7c](https://github.com/matthewdonsemail-lab/log/commit/6b16e7cfd1c1daaa412c9fce89196c290878fbd0))
* **discord:** join a call running in a DM or group chat, on a shared room module ([0c082c4](https://github.com/matthewdonsemail-lab/log/commit/0c082c40f307ca0e1c724a1d5f44d7713f3a9bf3))
* **discord:** sit in a server's voice channel with the microphone off and save what is said ([a596a98](https://github.com/matthewdonsemail-lab/log/commit/a596a982dd0f57c0f4048c8bcfe7206f81724d6b))
* **discord:** sit in a server's voice channel with the microphone off and save what is said ([2f13675](https://github.com/matthewdonsemail-lab/log/commit/2f1367578826790a6b14770e5d4a7733c50ef557))
* **discord:** what is said in a voice room is turned into text as it lands ([eb79120](https://github.com/matthewdonsemail-lab/log/commit/eb791205fc206833d82f5c7313dabf9e9671deb3))
* **discord:** what is said in a voice room is turned into text as it lands ([9e15413](https://github.com/matthewdonsemail-lab/log/commit/9e154130736abae797625a19a5f2d1eeeca138b1))
* **events:** a By column says whether you, log or someone else did each event ([c654208](https://github.com/matthewdonsemail-lab/log/commit/c65420864774183636e9d8f5f2e2e9b3e4264231))
* **events:** every event type has a name and meaning, documented and checked ([5df7854](https://github.com/matthewdonsemail-lab/log/commit/5df7854327845aa1bced3198e58a5983fa710b04))
* **gates:** remove the waking-hours gate ([8604f78](https://github.com/matthewdonsemail-lab/log/commit/8604f789256f988ce6f889c5751de281fefa19b3))
* **gates:** remove the waking-hours gate ([76c2598](https://github.com/matthewdonsemail-lab/log/commit/76c25986c776bf1be0b9ce782bd7715d494f5e38))
* **genui:** people as GenUI blocks: one person, a list of people, and who to reach out to ([c5168e1](https://github.com/matthewdonsemail-lab/log/commit/c5168e12599bf044b575963b59280a09e0ed7d93))
* **genui:** people as GenUI blocks: one person, a list of people, and who to reach out to ([ec33015](https://github.com/matthewdonsemail-lab/log/commit/ec3301581f323bc30dc5e8e327c3102ca9e17091))
* **governor:** clear any account's browser launch budget ([6d47641](https://github.com/matthewdonsemail-lab/log/commit/6d47641806b92010930779689fc12418eb14b6a6))
* **governor:** the owner clears any account's browser launch budget with governorResetLaunches ([cbdea6a](https://github.com/matthewdonsemail-lab/log/commit/cbdea6ac0b47dfcdae3a72a6addc42ebb69379cd))
* **inbox:** replies arrive with the thread they answer, on X, Discord and Slack ([#359](https://github.com/matthewdonsemail-lab/log/issues/359)) ([#360](https://github.com/matthewdonsemail-lab/log/issues/360)) ([0ea8277](https://github.com/matthewdonsemail-lab/log/commit/0ea8277fda87e1f202735be95ae8ace44bd71363))
* **kb:** keep the knowledge base in log.db, searched locally ([#338](https://github.com/matthewdonsemail-lab/log/issues/338)) ([1f925b6](https://github.com/matthewdonsemail-lab/log/commit/1f925b6351eb57d2dc7d6d04ebb2c2f423a5a49b))
* **mcp:** GenUI blocks and the log overview as an MCP App in Claude ([16f5a06](https://github.com/matthewdonsemail-lab/log/commit/16f5a0633556c4528a6bfff6d733af0a5870766a))
* **mcp:** GenUI blocks and the log overview as an MCP App in Claude ([311e506](https://github.com/matthewdonsemail-lab/log/commit/311e506fceb7ae9c675c74d7fa32455276e157df))
* **newPlatform:** list the console pieces a new platform still needs, and fail the commit until they're there ([979ac18](https://github.com/matthewdonsemail-lab/log/commit/979ac184063e4021dc19366eed9ceea6c5503ebe))
* **newPlatform:** log new platform makes the console pieces itself ([e910ce0](https://github.com/matthewdonsemail-lab/log/commit/e910ce0c13c4624e55475865ddf130165212901c))
* **newPlatform:** step 1 searches GitHub for the platform's closest internal-API clients ([23464bd](https://github.com/matthewdonsemail-lab/log/commit/23464bd797b9577f539df1f1bd2d015a6bcb99e7))
* **people:** a hate list that keeps people out of the waiting and reach-out lists ([64c7cd5](https://github.com/matthewdonsemail-lab/log/commit/64c7cd538514ea9a31a8393bcbbb1ebf96caf4e3))
* **people:** a hate list that keeps people out of the waiting and reach-out lists ([d761f27](https://github.com/matthewdonsemail-lab/log/commit/d761f275e56366567beb30999d3bbc552d5c89d3))
* **people:** profile describer with configurable labels and one local LLM ([#383](https://github.com/matthewdonsemail-lab/log/issues/383)) ([ffc0316](https://github.com/matthewdonsemail-lab/log/commit/ffc031657d00c848e26e2f9f0a74d355b42340a2))
* **people:** profile describer with configurable labels, one local LLM, and bios kept from notifications ([23b6d07](https://github.com/matthewdonsemail-lab/log/commit/23b6d07f05f9a44a27d6330a1a03b5bba11a06d2)), closes [#383](https://github.com/matthewdonsemail-lab/log/issues/383)
* **people:** thread GenUI block, the chat from log.db then the proposed reply ([0ad61be](https://github.com/matthewdonsemail-lab/log/commit/0ad61be9adcbe5a61a52bcd4ac4c464fb342c705))
* **people:** thread GenUI block, the chat from log.db then the proposed reply ([cae6f02](https://github.com/matthewdonsemail-lab/log/commit/cae6f02a8473ac6957d01a1f26b1f18494271f5f))
* **router:** questions get a view, not a play ([#353](https://github.com/matthewdonsemail-lab/log/issues/353)) ([9d6b12c](https://github.com/matthewdonsemail-lab/log/commit/9d6b12c6f884171b6338a5babd561f4a6d52a50c))
* **rules:** show what you're talking about as GenUI, unasked (rule 179) ([9a59469](https://github.com/matthewdonsemail-lab/log/commit/9a594691e5f24fc7be9170f69cebecbfd82bac24))
* **rules:** show what you're talking about as GenUI, unasked (rule 179) ([0727052](https://github.com/matthewdonsemail-lab/log/commit/07270528cbbc21a2e84f34f03b03ce3ba92dabf8))
* **schema:** one schema.yaml per platform that log reads, written from treg's catalog ([059fab2](https://github.com/matthewdonsemail-lab/log/commit/059fab25daf5ee17ea1b462dad6c4e881a6120f0))
* **search:** keep the conversation search index in log.db ([075cc4f](https://github.com/matthewdonsemail-lab/log/commit/075cc4fcee1004b08d163ae46eff3c9c3a63dd6f))
* **search:** keep the conversation search index in log.db ([caf19f2](https://github.com/matthewdonsemail-lab/log/commit/caf19f22300f1445d57f15cdcc908527e3f44ec3))
* **setup:** log setup adds logView to Claude desktop's own config so the live browser card works ([aafe6fe](https://github.com/matthewdonsemail-lab/log/commit/aafe6fead2b5f6356d02576fc1d39c80f60a64d8))
* **video:** post a video on YouTube and Instagram, delete one on YouTube ([1867db1](https://github.com/matthewdonsemail-lab/log/commit/1867db10967a808239b96d739a8295381e131222))
* **video:** post a video on YouTube and Instagram, delete one on YouTube ([337616b](https://github.com/matthewdonsemail-lab/log/commit/337616b14efe516b31df7d5cdac40036495306a0))
* **worktrees:** remove each repo copy once its work is in main, safely and by itself ([26611e9](https://github.com/matthewdonsemail-lab/log/commit/26611e9286a720f5178ec4f644309fcc996e3036))


### Bug Fixes

* batch 1 small bugs ([#336](https://github.com/matthewdonsemail-lab/log/issues/336), [#306](https://github.com/matthewdonsemail-lab/log/issues/306)-[#311](https://github.com/matthewdonsemail-lab/log/issues/311), [#355](https://github.com/matthewdonsemail-lab/log/issues/355)) ([eced791](https://github.com/matthewdonsemail-lab/log/commit/eced791e48e9caa04cc2084b8b7125004b7a81ec))
* **blocks:** cards scroll without visible scrollbars or resize loops ([960eb78](https://github.com/matthewdonsemail-lab/log/commit/960eb78dacbfa5241dfa91ccf57ab351b38119a3))
* **browser:** a relay asked on another port gets its own server ([640b182](https://github.com/matthewdonsemail-lab/log/commit/640b182aa3c2cee1d3d17727f23237a3d1b49aa4))
* **browser:** a relay that found its port held takes over once the old one goes away ([a064f6f](https://github.com/matthewdonsemail-lab/log/commit/a064f6fb042b85ea3cedfb09c165cb705cb418a0))
* **browser:** the live browser card reconnects through the relay instead of stopping on a failed request ([9b73349](https://github.com/matthewdonsemail-lab/log/commit/9b7334923d71e59057ac71e20ee19025a6e9afeb))
* **browser:** the live browser card streams in the Claude desktop Code tab ([cadd28e](https://github.com/matthewdonsemail-lab/log/commit/cadd28ecfeea76e466f492afe6d3b6861cc00c30))
* **browser:** the live browser card streams, takes clicks and collapses through the relay when the host can't call tools ([3804bf7](https://github.com/matthewdonsemail-lab/log/commit/3804bf726ff0a453350ede29f626fa449ae62587))
* **browser:** the live card falls back to log's own tool calls when it can't reach the relay ([61aa527](https://github.com/matthewdonsemail-lab/log/commit/61aa527b4bed8c7046c68ec551182338c3dc2077))
* **browser:** the live card names the step it is on, and a call Claude never passes times out ([5ac1e64](https://github.com/matthewdonsemail-lab/log/commit/5ac1e64b5b78f057a06a46ace1dbccbe52cb3bff))
* **browser:** the live card reaches the relay at an https address when LOG_BROWSER_STREAM_URL names one ([1ebd88b](https://github.com/matthewdonsemail-lab/log/commit/1ebd88bb353e84a8d2958007e47924171fe07cb8))
* **browser:** the live card reads log's answer from its text when the host drops structuredContent ([4d5c223](https://github.com/matthewdonsemail-lab/log/commit/4d5c223846a83cfef2673cc59c3ffa399dc5a0b3))
* **browser:** the live card says the browser is still opening instead of can't reach log ([7e07880](https://github.com/matthewdonsemail-lab/log/commit/7e07880794e9b3e041f737922afdeff89c18c04b))
* **browser:** the live card says why it can't connect and the relay records every call it gets ([09911a5](https://github.com/matthewdonsemail-lab/log/commit/09911a5a5d3e6f367b49ef744303c37f1098fce0))
* **browser:** the relay's hit log lives under log's home, so LOG_HOME moves it ([d3e2164](https://github.com/matthewdonsemail-lab/log/commit/d3e21647cf39ed03f40eab7517ed02ada911ab20))
* **browser:** the sign-in card gets the relay control too, and a card with no way to stream says where the live view went ([789fd1a](https://github.com/matthewdonsemail-lab/log/commit/789fd1a6376a0c4ea6ea2d37a40f5225d647e173))
* **capture:** a new platform's docs get built on their own, and a busy database no longer kills the job ([cac5ccc](https://github.com/matthewdonsemail-lab/log/commit/cac5cccaed52acef632e4605f497ddc9e97ef09c))
* **console:** a verified browser check can be saved while the page keeps changing ([3ed16d1](https://github.com/matthewdonsemail-lab/log/commit/3ed16d1eccf6a29d420cbb6f7b7a90ce470fc64c))
* **console:** AI clients show the big cards only until one is picked ([c12bdc4](https://github.com/matthewdonsemail-lab/log/commit/c12bdc412ac878200fd42d6106e5e4c896deb39d))
* **console:** Events shows the platform as its logo and cuts long model lines ([50eca71](https://github.com/matthewdonsemail-lab/log/commit/50eca714ecb081068e62b446bc71de8e289b340c))
* **console:** Platforms no longer shows which treg version the public reads were copied from ([941ca9b](https://github.com/matthewdonsemail-lab/log/commit/941ca9b73f836b9ad85af50d83f431b3aab3510c))
* **console:** Platforms shows things you can read and cookies needed as pill rows that scroll and fade ([af9049a](https://github.com/matthewdonsemail-lab/log/commit/af9049a63b034b6382ad542d5c4ccf44a5c00ce3))
* **console:** Platforms, Events and AI clients match Connections and show what ran ([8861de0](https://github.com/matthewdonsemail-lab/log/commit/8861de0b526f50b4260f1c79e87053ecc2f6b020))
* **console:** the Platforms screen no longer names the providers treg uses ([b9b33d1](https://github.com/matthewdonsemail-lab/log/commit/b9b33d1ff069e327c3e5756724dd1ec3e9dab477))
* **discord:** a call's head-count follows people as they join and leave ([07e8357](https://github.com/matthewdonsemail-lab/log/commit/07e835773ff7ca4697f6d444d685d9b2bb6a994a))
* **discord:** a call's head-count follows people as they join and leave ([e0dace3](https://github.com/matthewdonsemail-lab/log/commit/e0dace3b3d3239e628ab178996c423986ff7e037))
* **discord:** forwarded messages, stickers and DMs found by display name ([1a50273](https://github.com/matthewdonsemail-lab/log/commit/1a5027336a34ceb525c010e9b01464680fb7fcc5))
* **discord:** gate a server channel reply against the channel as it is now ([4c06292](https://github.com/matthewdonsemail-lab/log/commit/4c062926e285dc94e33967bc0707a115d7475193))
* **discord:** gate a server channel reply against the channel as it is now ([c693e1b](https://github.com/matthewdonsemail-lab/log/commit/c693e1ba97dd448385ebfa4ab78f51b2371b8bf2))
* **discord:** review fixes for the away look and the channel line count ([219a5fd](https://github.com/matthewdonsemail-lab/log/commit/219a5fd9fe1a221c261ee80474dd185aceaeb1b4))
* **discord:** room status shows what arrives on the voice connection ([5354d96](https://github.com/matthewdonsemail-lab/log/commit/5354d961cd55bb3be9f294bff726ce8c7b27817a))
* **discord:** room status shows what arrives on the voice connection ([2366bbc](https://github.com/matthewdonsemail-lab/log/commit/2366bbce5f3165aaa25644b5cdf5a76949cdd517))
* **discord:** the repeat check leaves out what was said to someone else ([9f74b81](https://github.com/matthewdonsemail-lab/log/commit/9f74b8124e78dc61587aa70da409566f38045e78))
* **fiverr:** Fiverr's sign-in host and fixture, and Camouwolf in the console driver list ([41e954d](https://github.com/matthewdonsemail-lab/log/commit/41e954dffaa6ca13df15aa4aaf4c673dcf484ca1))
* **hooks:** install into the repo's own hooks with --force once that path is verified; plugin.js from bun 1.4.0 as CI builds it ([1f969b1](https://github.com/matthewdonsemail-lab/log/commit/1f969b1719241dd43e2dd4230b24d75d8859f35d))
* **hooks:** install lefthook into this checkout when a global core.hooksPath is set ([2200b9d](https://github.com/matthewdonsemail-lab/log/commit/2200b9d2c0d330f91c618c08b384bbab8e060ab1))
* **hooks:** install lefthook into this checkout when a global core.hooksPath is set ([43b023a](https://github.com/matthewdonsemail-lab/log/commit/43b023a165416a3e7f2c2e12eba0156afe7fa900))
* **hooks:** never let lefthook install into the global hooks directory ([c31142c](https://github.com/matthewdonsemail-lab/log/commit/c31142c8c849a77720b8a3cfb0fd59f322918994))
* **hooks:** page state and its Stop block reach only the session that drives the browser ([e92f9d7](https://github.com/matthewdonsemail-lab/log/commit/e92f9d714aa807a6649819fdd827a5153a12d950))
* **hooks:** page state and its Stop block reach only the session that drives the browser ([e6696c7](https://github.com/matthewdonsemail-lab/log/commit/e6696c7a2b8658fcb70803f82df7c1c8c48d17d6))
* **inbox:** a dropped connection is a network failure, not the platform refusing ([3f3103e](https://github.com/matthewdonsemail-lab/log/commit/3f3103e7280096b3fea3618803cc964e16457b38))
* **inbox:** a dropped connection is a network failure, not the platform refusing ([220d2d2](https://github.com/matthewdonsemail-lab/log/commit/220d2d2a4ab6f38eca00463a6524973391f688e3))
* **indexPass:** write the search rows into the database the pass reads ([e9f4e8d](https://github.com/matthewdonsemail-lab/log/commit/e9f4e8d3f179f98f6222a2ba7ea55b51a07751fe))
* **inspect:** a step whose action caused no traffic ends straight away ([496cb2f](https://github.com/matthewdonsemail-lab/log/commit/496cb2f28e815b96010085e6bd350f0c05f34864))
* **inspect:** give up on a missing control after 3 s, and click several refs in one step ([4cefc98](https://github.com/matthewdonsemail-lab/log/commit/4cefc98710346651942814f7c68abef96d33e596))
* **inspect:** give up on a missing control after 3 s, and click several refs in one step ([b1f78ad](https://github.com/matthewdonsemail-lab/log/commit/b1f78adb8c023e20d2bfdb79f49d5cca0a1e65c2))
* **inspect:** the idle mouse waits while a sign-in popup window is open ([d0fe2c3](https://github.com/matthewdonsemail-lab/log/commit/d0fe2c3af754602df4e86dcfc5f5020698875dbb))
* **jobs:** a job is lost when any newer process holds its process id ([9f296d5](https://github.com/matthewdonsemail-lab/log/commit/9f296d5df6f76141070edd12ada368f8624901b4))
* **jobs:** a job is lost when any newer process holds its process id ([a97173a](https://github.com/matthewdonsemail-lab/log/commit/a97173ac4ac326faaae85aa85d6238fb7c696018))
* **jobs:** a job whose process id was reused by this server counts as lost ([c74710f](https://github.com/matthewdonsemail-lab/log/commit/c74710fe6725b7041d084b584a76f0590a6d6af5))
* **jobs:** a job whose process id was reused by this server counts as lost ([761dab0](https://github.com/matthewdonsemail-lab/log/commit/761dab083571507a6e2d49cb4fcbde300ddc536a))
* **mcp:** app tools also name their view under the flat ui/resourceUri key ([612495b](https://github.com/matthewdonsemail-lab/log/commit/612495b59c85d9d8d8dbd5a7ef97153fb77a2f0e))
* **mcp:** the local MCP server starts the browser stream relay when it boots ([6cb4dbd](https://github.com/matthewdonsemail-lab/log/commit/6cb4dbd72c8fa235b2ea32eb99e278e7ee6e093b))
* **media:** a Discord read registers its images so media view opens them ([1477d20](https://github.com/matthewdonsemail-lab/log/commit/1477d20e85d22a7ea7824bdb02c1aed2aba700a3))
* **media:** a Discord read registers its images so media view opens them ([de364f7](https://github.com/matthewdonsemail-lab/log/commit/de364f782e6a181cee46818def735ba6bb3ad536))
* **people:** describe's person filter, the error catalog export and migration 34 in the upgrade tests ([f5f4e2b](https://github.com/matthewdonsemail-lab/log/commit/f5f4e2b89121eb69c0078b27e962617a25b0f04b)), closes [#383](https://github.com/matthewdonsemail-lab/log/issues/383)
* **people:** reword the describer's starting labels, 18.5% to 34.5% on the hand check ([7517d93](https://github.com/matthewdonsemail-lab/log/commit/7517d9304b3569bff59c232a467a40efc2e118ca)), closes [#383](https://github.com/matthewdonsemail-lab/log/issues/383)
* **relate:** the network map draws for real accounts, and a graph file being written falls back to the previous snapshot ([04ce084](https://github.com/matthewdonsemail-lab/log/commit/04ce084dd18b91f36da4da9ccfeea0721532f1cd))
* **relate:** the network map draws for real accounts, and reads survive a graph being replaced ([37eafad](https://github.com/matthewdonsemail-lab/log/commit/37eafaddf257a847ffdc05ff827cd8c52e9f31f3))
* **report:** views fit a narrow window instead of scrolling inside themselves ([cb28232](https://github.com/matthewdonsemail-lab/log/commit/cb2823256b9d759493904b4d419d58855a2477b2))
* **report:** views fit a narrow window instead of scrolling inside themselves ([b774147](https://github.com/matthewdonsemail-lab/log/commit/b774147ee0279583dd852e8d555d0d12131e4893))
* **router:** keep the play's page in the one-line skill description ([e8e4f7d](https://github.com/matthewdonsemail-lab/log/commit/e8e4f7d6a9343382a5d51c09f3d3e22e769f3d3c))
* **schema:** --thing works without a platform, across every platform that has it ([aa12a0d](https://github.com/matthewdonsemail-lab/log/commit/aa12a0d5184eefd9c7b777a7adacaf0f8d1033ed))
* **search:** write the conversation index atomically and heal a torn one ([0782c5e](https://github.com/matthewdonsemail-lab/log/commit/0782c5e66bb926642e4c5c34245dacea04072e3e))
* **search:** write the conversation index atomically, one writer at a time, and heal a torn one ([6c9b17e](https://github.com/matthewdonsemail-lab/log/commit/6c9b17eea11a3a55110e727cbd9bb11963f5e044)), closes [#361](https://github.com/matthewdonsemail-lab/log/issues/361)
* **setup:** Claude desktop runs this checkout's log server, never an installed copy ([d942c19](https://github.com/matthewdonsemail-lab/log/commit/d942c1918dcf683f645c25931f93fce42c480565))
* **setup:** logView always points at the main checkout, never a worktree ([542ef78](https://github.com/matthewdonsemail-lab/log/commit/542ef782f4a95bdb6498f675eb757f3f083f4a9e)), closes [#441](https://github.com/matthewdonsemail-lab/log/issues/441)
* **setup:** skip a Claude desktop folder its data moved out of ([082ac8b](https://github.com/matthewdonsemail-lab/log/commit/082ac8ba4d8d1851e5afa3093d1a86dd1dba6d6a))
* small bugs from the probe and the 11-26 leftovers ([#336](https://github.com/matthewdonsemail-lab/log/issues/336) [#306](https://github.com/matthewdonsemail-lab/log/issues/306) [#307](https://github.com/matthewdonsemail-lab/log/issues/307) [#308](https://github.com/matthewdonsemail-lab/log/issues/308) [#309](https://github.com/matthewdonsemail-lab/log/issues/309) [#310](https://github.com/matthewdonsemail-lab/log/issues/310) [#311](https://github.com/matthewdonsemail-lab/log/issues/311) [#355](https://github.com/matthewdonsemail-lab/log/issues/355)) ([8a0eedb](https://github.com/matthewdonsemail-lab/log/commit/8a0eedb8134112de30382c1a6367dcadf003ceb0))
* **tests:** CI's 20 s test timeout reaches every file, not just the first ([65f1aea](https://github.com/matthewdonsemail-lab/log/commit/65f1aeac044b48bcd4050306ce4a2f6438bd563b))
* **voice:** a server channel send reads the draft exactly as voice does ([7f18bd5](https://github.com/matthewdonsemail-lab/log/commit/7f18bd51fb8e93fa351b2feb0fdabbbe78e57e2b))
* **voice:** a server channel send reads the draft exactly as voice does ([b0b573c](https://github.com/matthewdonsemail-lab/log/commit/b0b573c048c19936ec91f31ac57132b4941d539c))
* **voice:** a server channel send reads the voice the way voice does ([c04b86f](https://github.com/matthewdonsemail-lab/log/commit/c04b86f859f9bd6357199ae0a46302f0718861a1))
* **voice:** a server channel send reads the voice the way voice does ([febafab](https://github.com/matthewdonsemail-lab/log/commit/febafab7e2569cebd24296405bcc1e7e1da2cf55))
* **voice:** steady the voice read, and a channel reply knows the owner has talked with them ([f99a4f5](https://github.com/matthewdonsemail-lab/log/commit/f99a4f57ff1d058fe1f5776af140efa6d6c3abae))
* **voice:** steady the voice read, and a channel reply knows the owner has talked with them ([f519945](https://github.com/matthewdonsemail-lab/log/commit/f519945601b85160839893452cfa5b49670922d5))
* **x:** a dm X refuses on the old route goes through X Chat, starting the chat when there is none ([18257aa](https://github.com/matthewdonsemail-lab/log/commit/18257aa58347ac5a37d23a312e2a2caa8ac7fc62))
* **x:** a dm X refuses on the old route goes through X Chat, starting the chat when there is none ([b26f0bc](https://github.com/matthewdonsemail-lab/log/commit/b26f0bc66ee18593b21991bfaa03736558ed3c3b))
* **xchat:** queue dms reach X Chat contacts instead of skipping them ([50bbf14](https://github.com/matthewdonsemail-lab/log/commit/50bbf14c25068395907d36c069c580d637e5c6c1))
* **xchat:** queue dms reach X Chat contacts instead of skipping them ([ec762f8](https://github.com/matthewdonsemail-lab/log/commit/ec762f8ea1c01fb6bed324633b34de47bc2e42c9))
* **xchat:** send a dm's video or picture through X Chat ([a90401f](https://github.com/matthewdonsemail-lab/log/commit/a90401fa9d515758d4e52ba667523df9ddd8711e))
* **xchat:** send a dm's video or picture through X Chat ([b4d01b4](https://github.com/matthewdonsemail-lab/log/commit/b4d01b4732a1cb39b551d49cdd7d133e80618325))


### Performance Improvements

* **console:** Verify returns once the step ran instead of waiting on the page and its reading ([261e2e8](https://github.com/matthewdonsemail-lab/log/commit/261e2e84bde9d244c78f774c9d96729280079d55))

## [0.5.0](https://github.com/matthewdonsemail-lab/log/compare/v0.4.0...v0.5.0) (2026-11-26)

Models: patronus-studio/wolf-defender-prompt-injection-small@2484cc9a13550aa4f2c29b577ff3ef331dc6ba07, Xenova/all-MiniLM-L6-v2@751bff37182d3f1213fa05d7196b954e230abad9, SamLowe/roberta-base-go_emotions-onnx@90ee0c1c4796d370e68968687b8ba51fc11224f4, onnx-community/LFM2.5-VL-450M-ONNX@24e63007ff1aaafbde27c89eb01a0513f4f61482, myuri@5.0.0, fastino/gliner2.5-small-v1@b5d42bf7dc7d01c40304ae4ed43c2f13c325a75b


### Features

* **genui:** the relationship state machine as a Hermes GenUI block, its states explaining each point ([#287](https://github.com/matthewdonsemail-lab/log/issues/287)) ([a1f347a](https://github.com/matthewdonsemail-lab/log/commit/a1f347a3249d67ba57092a17af9d1b222507a115))
* **governor:** count each account's requests by caller, and governor show prints the split ([8e91a2d](https://github.com/matthewdonsemail-lab/log/commit/8e91a2da49c6b1d302e801c340b1e170641a8d5b))
* **harness:** add an in-harness off switch for log hooks and tools ([#318](https://github.com/matthewdonsemail-lab/log/issues/318)) ([359646c](https://github.com/matthewdonsemail-lab/log/commit/359646c388f9784c84ce5c7b88547453db2094dd))
* **index:** one CPU pass per conversation that embeds, voices and screens it ([#299](https://github.com/matthewdonsemail-lab/log/issues/299)) ([88c740b](https://github.com/matthewdonsemail-lab/log/commit/88c740bb3658d6230b26a0ba8b5931e0a141a3c2))
* **index:** the owner status line shows what the index pass is doing ([#301](https://github.com/matthewdonsemail-lab/log/issues/301)) ([def0a0e](https://github.com/matthewdonsemail-lab/log/commit/def0a0eb9aa4fbed3800a45efa48b8b4695ce033))
* **network:** live rings from every stored event, and the Relate graph updated in place ([#272](https://github.com/matthewdonsemail-lab/log/issues/272)) ([16789ec](https://github.com/matthewdonsemail-lab/log/commit/16789ec39342bb2838b7bd5977bd2532139650aa))
* **network:** your network in log.db and the Relate graph, and a who-to-talk-to play ([#268](https://github.com/matthewdonsemail-lab/log/issues/268)) ([39ea853](https://github.com/matthewdonsemail-lab/log/commit/39ea853a63528e906f4a57eee1b4c5cab9ecfdbe))
* **people:** backfill who is automated from each platform's own answer ([#293](https://github.com/matthewdonsemail-lab/log/issues/293)) ([8d1dc2a](https://github.com/matthewdonsemail-lab/log/commit/8d1dc2a2b7832202fa3e5002859f6f86c7fb55f7))
* **people:** durable person facts with their source messages, two tiers, through the graph owner ([#285](https://github.com/matthewdonsemail-lab/log/issues/285)) ([55aaf94](https://github.com/matthewdonsemail-lab/log/commit/55aaf94c7306c1bb322f7dc283c3245dbe6e58e0))
* **relate:** relationship state machine block and relateMachine tool ([#267](https://github.com/matthewdonsemail-lab/log/issues/267)) ([aab1a48](https://github.com/matthewdonsemail-lab/log/commit/aab1a4896bd1a0ec597391ee1ef1ac85a2cd88b8))
* **relate:** the network map as a live GenUI card map, MCP App and tool ([#313](https://github.com/matthewdonsemail-lab/log/issues/313)) ([978247f](https://github.com/matthewdonsemail-lab/log/commit/978247feb54e0e41c79724fef077a473bd18f843))
* **relate:** the network state machine puts its people inside each state cell ([#292](https://github.com/matthewdonsemail-lab/log/issues/292)) ([234edbc](https://github.com/matthewdonsemail-lab/log/commit/234edbc86bb1b1e5a26e822419d5cbb426bf75dc))
* **relate:** the relationship machine has each platform's own states and moves, linked people as per-platform lanes, and a layout that fits ([#289](https://github.com/matthewdonsemail-lab/log/issues/289)) ([5fa170d](https://github.com/matthewdonsemail-lab/log/commit/5fa170d71d21654522518003dc7e1dd7d9a231d7))
* **relate:** the state machine in stately's measured look, a platform filter and one person across linked accounts ([#275](https://github.com/matthewdonsemail-lab/log/issues/275)) ([27df187](https://github.com/matthewdonsemail-lab/log/commit/27df1872a605571db8324b555b42af4926ddc423))
* **relate:** the state machine view in log's own font, Satoshi ([3a9d258](https://github.com/matthewdonsemail-lab/log/commit/3a9d258a0f40c161fa3280efb4ff3a75b20d7861))
* **setup:** one-pass, agent-driveable setup command ([7b9dd62](https://github.com/matthewdonsemail-lab/log/commit/7b9dd62b005be276522436ed0ade08874fb6dbec))
* **tui:** strengthen the clack setup wizard and drop AdsPower and Twenty from setup ([7982697](https://github.com/matthewdonsemail-lab/log/commit/79826975fed85e0dc4219210c786126d5f511fd3))


### Bug Fixes

* browser line only when one is open; affected tests on pre-push, isolated test runs ([da2e3e5](https://github.com/matthewdonsemail-lab/log/commit/da2e3e55f125443ff4563fb9b21661210736d5b8))
* browser line only when one is open; affected tests on pre-push, isolated test runs ([86c2eaa](https://github.com/matthewdonsemail-lab/log/commit/86c2eaae25ed6ed6cd8e4d77daa87db4c33d0205))
* fair cold-DM gating, closed-DM skips, server-channel lookup, plays that survive reloads; docs off Twenty ([f43a4b4](https://github.com/matthewdonsemail-lab/log/commit/f43a4b4427b66e5e4ea6355413538fe4774da3e6))
* governor resets hold across processes, and six other defects from the coupling review ([5218303](https://github.com/matthewdonsemail-lab/log/commit/5218303681b2ba52c74f84abb849b2d8f05c1d22))
* governor resets hold across processes, plus 8 more fixes from the coupling review ([5faa293](https://github.com/matthewdonsemail-lab/log/commit/5faa293d5087daf98044323d31becb5798e4627f))
* **hermesPlugin:** a spilled log result is known by its exit line, not only a leading browser line ([77a5480](https://github.com/matthewdonsemail-lab/log/commit/77a54805f04bcff90fb8d11b3e7019ad5eb0f5f6))
* **hermesPlugin:** know a saved log result by its exit line ([5ba7123](https://github.com/matthewdonsemail-lab/log/commit/5ba71232ea9fccf8014d644534e43d8f4495b29d))
* house style lets a capital open a line, cold dms drop the "saw t… ([ca2c58e](https://github.com/matthewdonsemail-lab/log/commit/ca2c58e919275d22cd54051b53dab2e5b80ac5b1))
* house style lets a capital open a line, cold dms drop the "saw this" template ([#321](https://github.com/matthewdonsemail-lab/log/issues/321)) ([0f9d922](https://github.com/matthewdonsemail-lab/log/commit/0f9d922b417eaa4945bd6a627e91d310140e3d4b))
* **mcp:** relateMachine answers with the result envelope its outputSchema lists, and platform:handle resolves on that platform ([#286](https://github.com/matthewdonsemail-lab/log/issues/286)) ([06e706b](https://github.com/matthewdonsemail-lab/log/commit/06e706b122e65b9a3a4b8472d5279aeebd597dfa))
* **opencode:** make log's MCP server start and expose tools in Code Mode ([705cc4a](https://github.com/matthewdonsemail-lab/log/commit/705cc4a1d2ca2b115517eaef96d43bdc4a344c02))
* **people:** a governor block stops the sweep instead of blaming every server ([#297](https://github.com/matthewdonsemail-lab/log/issues/297)) ([fa12dcd](https://github.com/matthewdonsemail-lab/log/commit/fa12dcdf4e8f15d9e74091448e926ea2c429e352))
* **people:** ask about new people each run, not the same twenty ([#298](https://github.com/matthewdonsemail-lab/log/issues/298)) ([6666596](https://github.com/matthewdonsemail-lab/log/commit/66665961bfdaa1a76883a6c711716f51da40de56))
* **people:** link accepts the X handles suggest builds from shared links, and writes say when LOG_DB points elsewhere ([8c58680](https://github.com/matthewdonsemail-lab/log/commit/8c586804f8d018c769e925af4a4b82e5d13defe8))
* **people:** link takes the X handles suggest finds in shared links; writes say when LOG_DB points elsewhere ([f4993a7](https://github.com/matthewdonsemail-lab/log/commit/f4993a73dbdc711ce18b14d3fb1a6c1ae156f2d8))
* **people:** read every server whose member list it can, and skip the rest ([#294](https://github.com/matthewdonsemail-lab/log/issues/294)) ([ea04ada](https://github.com/matthewdonsemail-lab/log/commit/ea04adab7bb422763848686592108f026176994c))
* **profiles:** save avatar bytes and draw them in the network map ([#314](https://github.com/matthewdonsemail-lab/log/issues/314)) ([2df7205](https://github.com/matthewdonsemail-lab/log/commit/2df72052453b2f585df0059d7d2c338707826304))
* **relate:** cap a network cell's people at 6 so the view always draws ([#322](https://github.com/matthewdonsemail-lab/log/issues/322)) ([621f8d7](https://github.com/matthewdonsemail-lab/log/commit/621f8d7d142ce117755a7f338aa0f0bc820adb01))
* **relate:** the state machine view in the stately editor's exact computed look ([#284](https://github.com/matthewdonsemail-lab/log/issues/284)) ([2450a32](https://github.com/matthewdonsemail-lab/log/commit/2450a3213afe31f397537441bf76650397ccc501))
* **release:** release-please bumps the Hermes plugin version ([3dc39b9](https://github.com/matthewdonsemail-lab/log/commit/3dc39b965bdc211f4ac3e3e77d90411173a78e57))
* **release:** release-please bumps the Hermes plugin version, so check:agentHooks stays green after a release ([9796fca](https://github.com/matthewdonsemail-lab/log/commit/9796fca65a91f42f019cad13a8a967afc85e2065))
* **storage:** a chat takes its kind and name from the channel catalog, with a repair migration ([c45f572](https://github.com/matthewdonsemail-lab/log/commit/c45f572c8030e879a66f5899442287c81cfe7f30))
* the queue never holds an item for its own send, and the fact screen says why it stopped ([#323](https://github.com/matthewdonsemail-lab/log/issues/323)) ([64681e8](https://github.com/matthewdonsemail-lab/log/commit/64681e84c608d10166aa6a157967e3e64ae68d8d))
* voice gate reads cold DMs fairly, queue skips closed DMs, chat lookup finds server channels ([9a82d2e](https://github.com/matthewdonsemail-lab/log/commit/9a82d2e6f18ca991f707a44431cbd550cf1f9c08))
* **voice:** find the chat by any X conversation id and read his own sent words as his ([#224](https://github.com/matthewdonsemail-lab/log/issues/224)) ([511643f](https://github.com/matthewdonsemail-lab/log/commit/511643f79c469a4558c2a8aba65cec67cf138f6f))
* **voice:** find the chat by any X conversation id and read his own sent words as his ([#224](https://github.com/matthewdonsemail-lab/log/issues/224)) ([2ea3316](https://github.com/matthewdonsemail-lab/log/commit/2ea3316dcf7e13753a2eda82cd412778f5a634b1))
* **x:** read profile pictures from conversations and engagement ([#315](https://github.com/matthewdonsemail-lab/log/issues/315)) ([8cb97a3](https://github.com/matthewdonsemail-lab/log/commit/8cb97a36936cf29681f302bdec3b1cf584b45ebb))


### Performance Improvements

* **hooks:** parallel, path-scoped, cached commit checks; devlog from the commit message; test:affected by import distance ([#290](https://github.com/matthewdonsemail-lab/log/issues/290)) ([17b6cf5](https://github.com/matthewdonsemail-lab/log/commit/17b6cf5e41f68d0dece12be53d38e2dc990c36ec))

## [0.4.0](https://github.com/matthewdonsemail-lab/log/compare/v0.3.0...v0.4.0) (2026-11-21)

Models: patronus-studio/wolf-defender-prompt-injection-small@2484cc9a13550aa4f2c29b577ff3ef331dc6ba07, Xenova/all-MiniLM-L6-v2@751bff37182d3f1213fa05d7196b954e230abad9, SamLowe/roberta-base-go_emotions-onnx@90ee0c1c4796d370e68968687b8ba51fc11224f4, onnx-community/LFM2.5-VL-450M-ONNX@24e63007ff1aaafbde27c89eb01a0513f4f61482, myuri@5.0.0


### Features

* **checks:** agentWording keeps risk words out of what agents read; rules reworded ([#255](https://github.com/matthewdonsemail-lab/log/issues/255)) ([df5fc23](https://github.com/matthewdonsemail-lab/log/commit/df5fc2305d8406b9dbda1dc6e1fc2e37103a12ca))
* **discord:** message someone new by user id, and send friend requests ([125909e](https://github.com/matthewdonsemail-lab/log/commit/125909e4d28a8802a69f3d1fa3151e379bcb1ab4))
* **discord:** message someone new by user id, friend requests, and Discord's real refusal ([ee68ae2](https://github.com/matthewdonsemail-lab/log/commit/ee68ae2d5cd239f99f91014ebe00ef69037d42bf))
* **storage:** recovery passphrase that reopens sealed secrets on a new machine ([#258](https://github.com/matthewdonsemail-lab/log/issues/258)) ([b8ec9f4](https://github.com/matthewdonsemail-lab/log/commit/b8ec9f43b6ee739d758695916b3959620483d25b))
* **storage:** seal account sessions, login secrets and provider keys in log.db ([#258](https://github.com/matthewdonsemail-lab/log/issues/258)) ([e064a82](https://github.com/matthewdonsemail-lab/log/commit/e064a8206f23aaddc8bd5478505f52c93cb2b836))


### Bug Fixes

* **discord:** keep Discord's answer when a send fails, and name closed DMs and captchas ([83dab1f](https://github.com/matthewdonsemail-lab/log/commit/83dab1ff4dc9ffad80eaeeec971e36e52ae72d25))
* **discord:** shorter friend and send text so the agnostic check passes without a raise ([c424a01](https://github.com/matthewdonsemail-lab/log/commit/c424a014149590b3ddf5d67fa812f7883a53f34e))
* **inbox:** label tools never wait on a worker when their engine is stubbed ([1df7e45](https://github.com/matthewdonsemail-lab/log/commit/1df7e45b9929f59a7e6f97469e05f31dff54e1cd))
* **inbox:** label tools never wait on a worker when their engine is stubbed ([1915b65](https://github.com/matthewdonsemail-lab/log/commit/1915b65031666c27d2787476dc458a3700004aa1))
* **storage:** Python opens a key Bun wrapped with a passphrase, and the other way ([#258](https://github.com/matthewdonsemail-lab/log/issues/258)) ([483ced9](https://github.com/matthewdonsemail-lab/log/commit/483ced910da1d22e5d1565b0fc2c035b35c8c717))

## [0.3.0](https://github.com/matthewdonsemail-lab/log/pull/212) (2026-11-20)

Models: patronus-studio/wolf-defender-prompt-injection-small@2484cc9a13550aa4f2c29b577ff3ef331dc6ba07, Xenova/all-MiniLM-L6-v2@751bff37182d3f1213fa05d7196b954e230abad9, SamLowe/roberta-base-go_emotions-onnx@90ee0c1c4796d370e68968687b8ba51fc11224f4, onnx-community/LFM2.5-VL-450M-ONNX@24e63007ff1aaafbde27c89eb01a0513f4f61482, myuri@5.0.0


### Features

* **browser:** one live browser view for console and chat, hidden window when streamed ([e075e4f](https://github.com/matthewdonsemail-lab/log/commit/e075e4fddc639419c82e5b2582cfebefe47a3ca2))
* **browsers:** Brave as a third driver, liveView on every driver, one way to pick the driver ([4c3cd56](https://github.com/matthewdonsemail-lab/log/commit/4c3cd56019b48689ad484b3312f88a89d1488504))
* **browser:** the owner drives the browser he opened, on any page; sessionsSignIn open no longer refused by its own job ([208e7ad](https://github.com/matthewdonsemail-lab/log/commit/208e7adb444936e9e153bc134ef943ca7873ae2d))
* **browserView:** the live browser streamed inside every chat, light and dark ([de7829d](https://github.com/matthewdonsemail-lab/log/commit/de7829d98699df9622c665de60d383336bdf1a97))
* **cards:** one card registry, the card gets the data and the model a summary, check:cards, every card drawn before merge, every card reachable from the owner's words ([12a9e55](https://github.com/matthewdonsemail-lab/log/commit/12a9e55fcb0adb35563f7bd1153907fedfeaac2e))
* **console:** the account's browser streamed live into the console ([be22ec4](https://github.com/matthewdonsemail-lab/log/commit/be22ec43b0b2be5550514f2897b62d7e589e35a6))
* **console:** the account's browser streamed live into the console by page screencast ([c386bc0](https://github.com/matthewdonsemail-lab/log/commit/c386bc092fa9481f4bac30c6a508b6280701e471))
* **hermes:** ::logapp, log's MCP App views drawn in Hermes Desktop by the vendored host card ([#210](https://github.com/matthewdonsemail-lab/log/issues/210)) ([841208d](https://github.com/matthewdonsemail-lab/log/commit/841208df4879c079cd23c031ca35c888a66b2ef4))
* **inbox:** log inbox outcomes, reply rates of log's sends vs the owner's, matched by person and stage ([#246](https://github.com/matthewdonsemail-lab/log/issues/246)) ([537e572](https://github.com/matthewdonsemail-lab/log/commit/537e5724a22cb574992e32e5ec87c613ffed167e))
* **inbox:** pipeline labels, who and where per chat on the CPU ([#236](https://github.com/matthewdonsemail-lab/log/issues/236)) ([#242](https://github.com/matthewdonsemail-lab/log/issues/242)) ([4213a94](https://github.com/matthewdonsemail-lab/log/commit/4213a94243a236134351e4fa503a13acd247c435))
* log update refreshes every harness; Hermes Desktop plugin copied ([3e59702](https://github.com/matthewdonsemail-lab/log/commit/3e5970291d5fb7828403d3ff59a9bcfec189cab7)), closes [#206](https://github.com/matthewdonsemail-lab/log/issues/206)
* **models:** each loader readies its pinned model first, moving the old cached copy instead of downloading ([7a9bdb8](https://github.com/matthewdonsemail-lab/log/commit/7a9bdb8fe2b340050d4f4bb51689d9573d95672e))
* one version for everything: pinned local models, pinned installs, shared after-install, README releases table ([57a18ee](https://github.com/matthewdonsemail-lab/log/commit/57a18ee96e3994e46d9a07ce47febb65a507018d))
* **release:** nightly track on every green merge to main, log update --track, LOG_TRACK installs ([3edd197](https://github.com/matthewdonsemail-lab/log/commit/3edd1974019ea3c23ef5301cfe8ca8234b2bba29))
* **release:** nightly track on every green merge to main, log update --track, LOG_TRACK installs ([#83](https://github.com/matthewdonsemail-lab/log/issues/83)) ([ec140a7](https://github.com/matthewdonsemail-lab/log/commit/ec140a7975acc98e3cde61e8c8b4c8ba1566158c))
* **signIn:** 'sign into discord' in any chat routes to the sign-in play and the live browser card ([732edec](https://github.com/matthewdonsemail-lab/log/commit/732edec8bd86d67ec35644f9648b33bb0e366b09))
* **storage:** the engines' own stores move into log.db (migration 23), and check:oneDatabase covers Python ([6ab4aef](https://github.com/matthewdonsemail-lab/log/commit/6ab4aefd0b587998bbd6268f89063a1d3bda153f))
* versions, update notices and log update (with resume) ([8a0cb05](https://github.com/matthewdonsemail-lab/log/commit/8a0cb058800704f4849308de873b16ece79bb3a7)), closes [#206](https://github.com/matthewdonsemail-lab/log/issues/206)
* **voice:** frontier-conventions detector trained on the owner replaces the Jina AI-phrase index ([#245](https://github.com/matthewdonsemail-lab/log/issues/245)) ([70cc010](https://github.com/matthewdonsemail-lab/log/commit/70cc010e34276201e6d6333e1f37ce3e96e08230))
* **voice:** grounding pack, one calibrated score, ranked options, bounded Jina ([#232](https://github.com/matthewdonsemail-lab/log/issues/232)) ([#238](https://github.com/matthewdonsemail-lab/log/issues/238)) ([0376510](https://github.com/matthewdonsemail-lab/log/commit/03765105a4d1c402e74e76031b3eec9c1ab01786))


### Bug Fixes

* **bench:** stop the plugin API's whole process tree after hostBench, so no uvicorn is left running ([c2a752d](https://github.com/matthewdonsemail-lab/log/commit/c2a752d2eb6ecb39e6755fbd5227a92ec4bd1fd0))
* **browser:** a direct (no-proxy) account opens in Camoufox: the gate passes no proxy instead of an empty server (Invalid URL) ([0079e77](https://github.com/matthewdonsemail-lab/log/commit/0079e77d6cdb296cd03f36e39390c3d7b396f872))
* **browser:** direct accounts open in Camoufox ([2d14f6e](https://github.com/matthewdonsemail-lab/log/commit/2d14f6e05b9ae80fae530c37397d669952690da5))
* **browserView:** no raw 'unknown' in the card, Close browser for an owner-driven session, no card scrollbar (page fills the width, wheel scrolls the page, coalesced), no fully rounded pills ([b09ed5c](https://github.com/matthewdonsemail-lab/log/commit/b09ed5c78949c22212a54b8eca85a1f9d6973093))
* **browserView:** the viewer listens again after Windows drops its socket, and the card shows a failure instead of spinning on "Connecting to browser…" ([7d57409](https://github.com/matthewdonsemail-lab/log/commit/7d57409c2fa5798aaeca5dbae598b17b0c69d4aa))
* **browserView:** viewer relistens after Windows drops its socket; card shows failures instead of spinning ([bb1e9e6](https://github.com/matthewdonsemail-lab/log/commit/bb1e9e622f311a2fb77f0d7dcfc275d4017956c9))
* **checks:** check:oneDatabase lists [#225](https://github.com/matthewdonsemail-lab/log/issues/225)/[#230](https://github.com/matthewdonsemail-lab/log/issues/230)'s file writes ([8e33ea6](https://github.com/matthewdonsemail-lab/log/commit/8e33ea6cb447c3608c756e3f2a495d047accc317))
* **checks:** list the Discord identity and media writes and the open bench in check:oneDatabase ([c9b3f51](https://github.com/matthewdonsemail-lab/log/commit/c9b3f51d5fa886b753d91c976e76d320c3b59026))
* **checks:** list the local speed benches in check:identityGate ([95ed951](https://github.com/matthewdonsemail-lab/log/commit/95ed951f64ab009d254bc465607966e2e3c0bd0f))
* **checks:** the speed benches run on 127.0.0.1 with no account, listed in check:identityGate ([7f1b68f](https://github.com/matthewdonsemail-lab/log/commit/7f1b68fd4747c72e8b2009d7d61f26abdb5251e9))
* **ci:** main green again (hidden spawn, harness test) ([1b2dcec](https://github.com/matthewdonsemail-lab/log/commit/1b2dcec17f85b984f12068ccdfd4d5e96b73fe1d))
* **ci:** the browser close spawn starts hidden; the harness test expects the desktop plugin's created flag ([d39599d](https://github.com/matthewdonsemail-lab/log/commit/d39599d2ebf6fb47deee81bca9945b4b71afaa77))
* **ci:** voice train opens its embedders only when it embeds; tests no longer assume the newest migration or a fast runner ([#250](https://github.com/matthewdonsemail-lab/log/issues/250)) ([2fb3a75](https://github.com/matthewdonsemail-lab/log/commit/2fb3a75b736ddea67f745aa2198115c2f6c978d4))
* **hooks:** no name pointers from typos, no play line on typo or log-building prompts, unchanged blocks once per session ([#248](https://github.com/matthewdonsemail-lab/log/issues/248)) ([03b74e2](https://github.com/matthewdonsemail-lab/log/commit/03b74e2b806b636f09cf23aa0c6b2ea21228076d))
* **identity:** close the gate bypasses of [#47](https://github.com/matthewdonsemail-lab/log/issues/47) (engine route, sockets, downloads, check:identityGate) ([aa2f7f9](https://github.com/matthewdonsemail-lab/log/commit/aa2f7f9a4df59057a4ca2bbc29c65e65564189bc))
* **identity:** close the gate bypasses of [#47](https://github.com/matthewdonsemail-lab/log/issues/47): every engine call, socket and browser goes out on the account's route ([30eb475](https://github.com/matthewdonsemail-lab/log/commit/30eb475e97b792e76b68fb1765e5bf9030b1809b))
* **inbox:** community is the top of the sales cycle and gets a where ([#244](https://github.com/matthewdonsemail-lab/log/issues/244)) ([8130c53](https://github.com/matthewdonsemail-lab/log/commit/8130c53ac19262f29a31967adaa66a4f0255082a))
* **inbox:** the teacher knows the owner and his own labels; unsure chats are re-asked; the head learns from every teacher label weighted by how sure it was ([#243](https://github.com/matthewdonsemail-lab/log/issues/243)) ([8bbc12b](https://github.com/matthewdonsemail-lab/log/commit/8bbc12bd63411deb050d3b212fd658f995df59b3))
* **site:** put back site/packages/ui, deleted by accident in [#231](https://github.com/matthewdonsemail-lab/log/issues/231), which every Vercel build since needs ([#251](https://github.com/matthewdonsemail-lab/log/issues/251)) ([9c599bd](https://github.com/matthewdonsemail-lab/log/commit/9c599bd7e7bc814d57972618aa37fd129312c0a1))
* **storage:** migration 22 creates the typing table on databases made before it ([472c37e](https://github.com/matthewdonsemail-lab/log/commit/472c37e4b80078be84b4a3a1f6804672dda4f982))
* **update:** the vendors step skips uv when nothing changed, and names the Python holding a locked file ([d219212](https://github.com/matthewdonsemail-lab/log/commit/d219212ec940872c1b9c425126b68b864b87ab2a))
* **watchers:** landed-to-pushed measured per platform; watcher reads get deadlines and read only changed chats ([#247](https://github.com/matthewdonsemail-lab/log/issues/247)) ([405ad64](https://github.com/matthewdonsemail-lab/log/commit/405ad648ab64b7d0ef7516ea1e69684862b5779d))

## [0.2.1](https://github.com/matthewdonsemail-lab/log/pull/179) (2026-11-20)

Models: not pinned (fetched by name at run time)

### Features

* The relate graph, the live inbox push (messages during tool calls, burst batching, late copies dropped), inbox labels and ignoring a server or chat
* The voice gate judges public replies as replies, and Discord voice notes catch up only their own chat
* The Hermes report views drawn in Hermes Desktop, with a text swap on chats that can't draw

## [0.2.0](https://github.com/matthewdonsemail-lab/log/pull/166) (2026-11-15)

Models: not pinned (fetched by name at run time)

### Features

* The one-command Hermes pack, the catalog review, the README rewrite and the catch-up machine
* Published to npm as @listeningkit/log 0.2.0
